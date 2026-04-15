const express = require('express');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { protect, optionalProtect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const uploadListingFiles = require('../middleware/uploadListingFiles');
const geocodeAddress = require('../utils/geocodeAddress');
const { createEmptyProximityResult, fetchNearbyPlaces } = require('../services/proximitySearch');
const {
    buildListingMediaPayload,
    destroyListingAssets,
    ensureListingMediaConfigured,
    uploadIncomingListingFile,
} = require('../services/listingMedia');
const { sendMail } = require('../utils/mailer');
const { normalizeEmail, isValidEmail } = require('../utils/email');

const router = express.Router();
const parseMaybeNumber = (value) => {
    if (value === undefined || value === null || value === '') return undefined;
    const num = Number(value);
    return Number.isFinite(num) ? num : undefined;
};

const parseCsvList = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) {
        return value
            .flatMap((item) => String(item).split(','))
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
};

const parseAmenities = (raw) => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch (error) {
            return raw.split(',').map((item) => item.trim()).filter(Boolean);
        }
    }
    return [];
};

const isValidPhone = (phone) => /^\d{10}$/.test(phone);
const MIN_PUBLIC_PRICE_LAKHS = 1;
const MIN_PUBLIC_AREA_SQFT = 300;

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeApprovalType = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) return '';
    if (normalized === 'dtcp' || normalized === 'dtcp approved') return 'DTCP Approved';
    if (normalized === 'cmda' || normalized === 'cmda approved') return 'CMDA Approved';
    return String(value).trim();
};

const isAllowedApprovalType = (value) =>
    value === 'DTCP Approved' || value === 'CMDA Approved';

const buildApprovalTypeMatchers = (values = []) =>
    values
        .map(normalizeApprovalType)
        .filter(Boolean)
        .flatMap((item) => {
            if (item === 'DTCP Approved') return [/^dtcp$/i, /^dtcp approved$/i];
            if (item === 'CMDA Approved') return [/^cmda$/i, /^cmda approved$/i];
            return [new RegExp(`^${escapeRegex(item)}$`, 'i')];
        });

const normalizeListingApprovalType = (listing) => {
    if (!listing) return listing;
    if (typeof listing.toObject === 'function') {
        const normalized = listing.toObject();
        normalized.approvalType = normalizeApprovalType(normalized.approvalType);
        return normalized;
    }
    return {
        ...listing,
        approvalType: normalizeApprovalType(listing.approvalType),
    };
};

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const isValidCoordinate = (value, min, max) => isFiniteNumber(value) && value >= min && value <= max;

const ACTIVE_LISTING_FILTER = { isDeleted: { $ne: true } };
const DELETED_LISTING_FILTER = { isDeleted: true };

const buildPublicListingFilter = (baseFilter = {}) => ({
    ...baseFilter,
    ...ACTIVE_LISTING_FILTER,
    status: 'approved',
    priceLakhs: { $gte: MIN_PUBLIC_PRICE_LAKHS },
    sizeSqft: { $gte: MIN_PUBLIC_AREA_SQFT },
    latitude: { $gte: -90, $lte: 90 },
    longitude: { $gte: -180, $lte: 180 },
});

const isPublicListingSafe = (listing) =>
    listing &&
    listing.isDeleted !== true &&
    listing.status === 'approved' &&
    isFiniteNumber(listing.priceLakhs) &&
    listing.priceLakhs >= MIN_PUBLIC_PRICE_LAKHS &&
    isFiniteNumber(listing.sizeSqft) &&
    listing.sizeSqft >= MIN_PUBLIC_AREA_SQFT &&
    isValidCoordinate(listing.latitude, -90, 90) &&
    isValidCoordinate(listing.longitude, -180, 180);

// GET /api/listings/stats - public stats for homepage
router.get('/stats', async (req, res) => {
    try {
        const [total, approved, pending, rejected, districts] = await Promise.all([
            Listing.countDocuments(ACTIVE_LISTING_FILTER),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'approved' }),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'pending' }),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'rejected' }),
            Listing.distinct('district', ACTIVE_LISTING_FILTER),
        ]);

        res.json({ total, approved, pending, rejected, districts: districts.length });
    } catch (error) {
        console.error('Listings stats error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/listings/my-listings - get user's own listings (protected)
router.get('/my-listings', protect, async (req, res) => {
    try {
        const listings = await Listing.find({ userId: req.user._id, ...ACTIVE_LISTING_FILTER })
            .populate('userId', 'name email phone')
            .sort({ createdAt: -1 });

        res.json(listings.map(normalizeListingApprovalType));
    } catch (error) {
        console.error('Fetch my listings error:', error);
        res.status(500).json({ message: 'Server error fetching listings' });
    }
});

// POST /api/listings - create a new sell listing
router.post(
    '/',
    optionalProtect,
    uploadListingFiles.fields([
        { name: 'coverPhoto', maxCount: 1 },
        { name: 'photos', maxCount: 10 },
        { name: 'approvalDocument', maxCount: 1 },
    ]),
    async (req, res) => {
        const uploadedAssets = [];

        try {
            const files = req.files || {};
            const coverPhoto = Array.isArray(files.coverPhoto) ? files.coverPhoto[0] : null;
            const galleryPhotos = Array.isArray(files.photos) ? files.photos : [];
            const approvalDocument = Array.isArray(files.approvalDocument) ? files.approvalDocument[0] : null;

            if (!coverPhoto) {
                return res.status(400).json({ message: 'A main cover photo is required' });
            }

            if (!approvalDocument) {
                return res.status(400).json({ message: 'Approved layout PDF is required' });
            }

            const {
                title,
                location,
                latitude,
                longitude,
                locality,
                postalCode,
                district,
                plotType,
                size,
                sizeSqft,
                sizeCent,
                price,
                priceLakhs,
                isNegotiable,
                facing,
                approvalType,
                approval,
                ownershipType,
                roadWidthFt,
                possessionStatus,
                landmark,
                amenities,
                description,
                sellerName,
                sellerPhone,
                sellerEmail,
            } = req.body;

            const normalizedSellerEmail = normalizeEmail(sellerEmail);
            const normalizedSellerPhone = String(sellerPhone || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
            if (!normalizedSellerEmail || !isValidEmail(normalizedSellerEmail)) {
                return res.status(400).json({ message: 'Seller email is required and must be a valid email address' });
            }
            if (!normalizedSellerPhone || !isValidPhone(normalizedSellerPhone)) {
                return res.status(400).json({ message: 'Seller phone must be a valid 10-digit number' });
            }

            const normalizedSizeSqft = Number(sizeSqft);
            const normalizedPriceLakhs = Number(priceLakhs);
            const normalizedApprovalType = normalizeApprovalType(approval || approvalType);
            if (!isAllowedApprovalType(normalizedApprovalType)) {
                return res.status(400).json({ message: 'Approval type is required and must be DTCP Approved or CMDA Approved' });
            }
            const duplicate = await Listing.findOne({
                ...ACTIVE_LISTING_FILTER,
                district,
                sizeSqft: normalizedSizeSqft,
                priceLakhs: normalizedPriceLakhs,
                facing,
                approvalType: { $in: buildApprovalTypeMatchers([normalizedApprovalType]) },
            });
            if (duplicate) {
                return res.status(409).json({ message: 'Duplicate plot listing detected.' });
            }

            let resolvedLatitude = parseMaybeNumber(latitude);
            let resolvedLongitude = parseMaybeNumber(longitude);
            if (resolvedLatitude === undefined || resolvedLongitude === undefined) {
                const geocoded = await geocodeAddress({
                    location,
                    locality,
                    district,
                    landmark,
                    postalCode,
                });
                if (geocoded) {
                    resolvedLatitude = geocoded.latitude;
                    resolvedLongitude = geocoded.longitude;
                }
            }

            if (resolvedLatitude === undefined || resolvedLongitude === undefined) {
                return res.status(400).json({
                    message: 'We could not confirm this plot location from the district and area provided. Please enter the exact latitude and longitude.',
                });
            }

            ensureListingMediaConfigured();

            const listingMediaId = `listing-${req.user?._id || normalizedSellerPhone}-${Date.now()}`;
            uploadedAssets.push(
                await uploadIncomingListingFile(coverPhoto, {
                    field: 'coverPhoto',
                    listingId: listingMediaId,
                    order: 0,
                })
            );

            for (const [index, photo] of galleryPhotos.entries()) {
                uploadedAssets.push(
                    await uploadIncomingListingFile(photo, {
                        field: 'galleryPhoto',
                        listingId: listingMediaId,
                        order: index + 1,
                    })
                );
            }

            uploadedAssets.push(
                await uploadIncomingListingFile(approvalDocument, {
                    field: 'approvalDocument',
                    listingId: listingMediaId,
                    order: 0,
                })
            );

            const listingMedia = buildListingMediaPayload(uploadedAssets);
            const listing = await Listing.create({
                title,
                location,
                latitude: resolvedLatitude,
                longitude: resolvedLongitude,
                ...listingMedia,
                locality,
                postalCode,
                district,
                plotType,
                size,
                sizeSqft: Number(sizeSqft),
                sizeCent: parseMaybeNumber(sizeCent),
                price,
                priceLakhs: Number(priceLakhs),
                isNegotiable: isNegotiable === true || isNegotiable === 'true',
                facing,
                approvalType: normalizedApprovalType,
                approval: normalizedApprovalType,
                ownershipType,
                roadWidthFt: parseMaybeNumber(roadWidthFt),
                possessionStatus,
                landmark,
                amenities: parseAmenities(amenities),
                description,
                sellerName,
                sellerPhone: normalizedSellerPhone,
                sellerEmail: normalizedSellerEmail,
                userId: req.user?._id,
                status: 'pending',
            });

            res.status(201).json({
                message: 'Listing submitted successfully and is awaiting admin approval.',
                listing,
            });
        } catch (error) {
            await destroyListingAssets(uploadedAssets);
            console.error('Create listing error:', error);
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((e) => e.message);
                return res.status(400).json({ message: messages.join(', ') });
            }
            if (error.message && (error.message.includes('Only JPG') || error.message.includes('PDF'))) {
                return res.status(400).json({ message: error.message });
            }
            if (error.statusCode) {
                return res.status(error.statusCode).json({ message: error.message });
            }
            if (error.message && (error.message.includes('Cloud upload') || error.message.includes('cloud storage'))) {
                return res.status(500).json({ message: error.message });
            }
            if (error.code === 11000) {
                return res.status(409).json({ message: 'This plot already exists in the system.' });
            }
            res.status(500).json({ message: 'Server error creating listing' });
        }
    }
);

// GET /api/listings - list all listings with pagination
router.get('/', async (req, res) => {
    try {
        const {
            status,
            district,
            q,
            page,
            limit,
            plotType,
            minPrice,
            maxPrice,
            minArea,
            maxArea,
            approvalType,
            approval,
            facing,
            possessionStatus,
            locality,
            sort,
            north,
            south,
            east,
            west,
        } = req.query;
        const filter = buildPublicListingFilter();

        if (status && status !== 'approved') {
            return res.status(403).json({ message: 'Only approved listings are available in public feed' });
        }
        if (district) filter.district = { $regex: district, $options: 'i' };
        if (q) {
            const regex = { $regex: q, $options: 'i' };
            filter.$or = [{ title: regex }, { locality: regex }, { district: regex }, { location: regex }];
        }

        if (plotType) {
            filter.plotType = { $in: parseCsvList(plotType) };
        }

        const parsedMinPrice = parseMaybeNumber(minPrice);
        const parsedMaxPrice = parseMaybeNumber(maxPrice);
        if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
            filter.priceLakhs = {
                ...filter.priceLakhs,
                ...(parsedMinPrice !== undefined ? { $gte: parsedMinPrice } : {}),
                ...(parsedMaxPrice !== undefined ? { $lte: parsedMaxPrice } : {}),
            };
        }

        const parsedMinArea = parseMaybeNumber(minArea);
        const parsedMaxArea = parseMaybeNumber(maxArea);
        if (parsedMinArea !== undefined || parsedMaxArea !== undefined) {
            filter.sizeSqft = {
                ...filter.sizeSqft,
                ...(parsedMinArea !== undefined ? { $gte: parsedMinArea } : {}),
                ...(parsedMaxArea !== undefined ? { $lte: parsedMaxArea } : {}),
            };
        }

        const approvalTypes = parseCsvList(approvalType || approval);
        if (approvalTypes.length > 0) {
            filter.approvalType = { $in: buildApprovalTypeMatchers(approvalTypes) };
        }

        const facings = parseCsvList(facing);
        if (facings.length > 0) {
            filter.facing = { $in: facings.map((item) => new RegExp(`^${item}$`, 'i')) };
        }

        const possessionStatuses = parseCsvList(possessionStatus);
        if (possessionStatuses.length > 0) {
            filter.possessionStatus = { $in: possessionStatuses };
        }

        const localities = parseCsvList(locality);
        if (localities.length > 0) {
            filter.locality = { $in: localities.map((item) => new RegExp(`^${item}$`, 'i')) };
        }

        const parsedNorth = parseMaybeNumber(north);
        const parsedSouth = parseMaybeNumber(south);
        const parsedEast = parseMaybeNumber(east);
        const parsedWest = parseMaybeNumber(west);
        if (
            parsedNorth !== undefined &&
            parsedSouth !== undefined &&
            parsedEast !== undefined &&
            parsedWest !== undefined
        ) {
            filter.latitude = {
                ...filter.latitude,
                $gte: Math.min(parsedSouth, parsedNorth),
                $lte: Math.max(parsedSouth, parsedNorth),
            };
            filter.longitude = {
                ...filter.longitude,
                $gte: Math.min(parsedWest, parsedEast),
                $lte: Math.max(parsedWest, parsedEast),
            };
        }

        let sortOption = { createdAt: -1 };
        if (sort === 'price_low') sortOption = { priceLakhs: 1, createdAt: -1 };
        if (sort === 'price_high') sortOption = { priceLakhs: -1, createdAt: -1 };
        if (sort === 'size_low') sortOption = { sizeSqft: 1, createdAt: -1 };
        if (sort === 'size_high') sortOption = { sizeSqft: -1, createdAt: -1 };

        const result = await paginate(Listing, filter, {
            page,
            limit,
            sort: sortOption,
            populate: { path: 'userId', select: 'name email phone' },
        });

        result.data = Array.isArray(result.data) ? result.data.map(normalizeListingApprovalType) : [];
        res.json(result);
    } catch (error) {
        console.error('Fetch listings error:', error);
        res.status(500).json({ message: 'Server error fetching listings' });
    }
});

// GET /api/listings/:id/proximity - nearby places around a plot
router.get('/:id/proximity', async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id).select('title latitude longitude locality district location status priceLakhs sizeSqft');

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (!isPublicListingSafe(listing)) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (typeof listing.latitude !== 'number' || typeof listing.longitude !== 'number') {
            return res.status(400).json({ message: 'This listing does not have map coordinates for proximity analysis' });
        }

        const radiusKm = Math.max(1, Math.min(25, Number(req.query.radiusKm) || 5));
        let proximity;
        try {
            proximity = await fetchNearbyPlaces({
                latitude: listing.latitude,
                longitude: listing.longitude,
                radiusKm,
            });
        } catch (error) {
            console.error('Listing proximity upstream error:', error);
            proximity = createEmptyProximityResult(radiusKm, 'Nearby places are temporarily unavailable. Please try again shortly.');
        }

        res.json({
            listing: {
                _id: listing._id,
                title: listing.title,
                location: listing.location,
                locality: listing.locality,
                district: listing.district,
                latitude: listing.latitude,
                longitude: listing.longitude,
            },
            ...proximity,
        });
    } catch (error) {
        console.error('Listing proximity error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error fetching proximity analysis' });
    }
});

// GET /api/listings/:id - get single listing
router.get('/:id', async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id).populate('userId', 'name email phone');

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (!isPublicListingSafe(listing)) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        await Listing.findByIdAndUpdate(listing._id, { $inc: { views: 1 } });
        listing.views = (listing.views || 0) + 1;

        res.json(normalizeListingApprovalType(listing));
    } catch (error) {
        console.error('Fetch listing error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error fetching listing' });
    }
});

// PUT /api/listings/:id/mark-sold - mark a listing as sold (owner/admin)
router.put('/:id/mark-sold', protect, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (listing.userId?.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this listing' });
        }

        listing.lifecycleStatus = 'sold';
        listing.soldAt = new Date();
        await listing.save();

        res.json({ message: 'Listing marked as sold', listing: normalizeListingApprovalType(listing) });
    } catch (error) {
        console.error('Mark listing sold error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error updating listing' });
    }
});

// PUT /api/listings/:id - update listing (owner/admin)
router.put('/:id', protect, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this listing' });
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'sellerEmail')) {
            const normalizedSellerEmail = normalizeEmail(req.body.sellerEmail);
            if (!normalizedSellerEmail || !isValidEmail(normalizedSellerEmail)) {
                return res.status(400).json({ message: 'Seller email is required and must be a valid email address' });
            }

            const sellerUser = await User.findOne({ email: normalizedSellerEmail }).select('_id email');
            if (!sellerUser) {
                return res.status(400).json({ message: 'Seller email does not exist. Please use your registered email address.' });
            }

            if (req.user.role !== 'admin' && sellerUser.email !== req.user.email) {
                return res.status(403).json({ message: 'Seller email must match your logged-in account email' });
            }

            req.body.sellerEmail = normalizedSellerEmail;
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'sellerPhone')) {
            const normalizedSellerPhone = String(req.body.sellerPhone || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
            if (!normalizedSellerPhone || !isValidPhone(normalizedSellerPhone)) {
                return res.status(400).json({ message: 'Seller phone must be a valid 10-digit number' });
            }
            req.body.sellerPhone = normalizedSellerPhone;
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'approvalType')) {
            req.body.approvalType = normalizeApprovalType(req.body.approvalType);
        }
        if (Object.prototype.hasOwnProperty.call(req.body, 'approval')) {
            req.body.approvalType = normalizeApprovalType(req.body.approval);
            delete req.body.approval;
        }
        if (
            Object.prototype.hasOwnProperty.call(req.body, 'approvalType') &&
            !isAllowedApprovalType(req.body.approvalType)
        ) {
            return res.status(400).json({ message: 'Approval type must be DTCP Approved or CMDA Approved' });
        }

        const mergedLocation = {
            location: Object.prototype.hasOwnProperty.call(req.body, 'location') ? req.body.location : listing.location,
            locality: Object.prototype.hasOwnProperty.call(req.body, 'locality') ? req.body.locality : listing.locality,
            district: Object.prototype.hasOwnProperty.call(req.body, 'district') ? req.body.district : listing.district,
            landmark: Object.prototype.hasOwnProperty.call(req.body, 'landmark') ? req.body.landmark : listing.landmark,
            postalCode: Object.prototype.hasOwnProperty.call(req.body, 'postalCode') ? req.body.postalCode : listing.postalCode,
        };

        const providedLatitude = Object.prototype.hasOwnProperty.call(req.body, 'latitude')
            ? parseMaybeNumber(req.body.latitude)
            : listing.latitude;
        const providedLongitude = Object.prototype.hasOwnProperty.call(req.body, 'longitude')
            ? parseMaybeNumber(req.body.longitude)
            : listing.longitude;

        if (providedLatitude === undefined || providedLongitude === undefined) {
            const geocoded = await geocodeAddress(mergedLocation);
            if (geocoded) {
                req.body.latitude = geocoded.latitude;
                req.body.longitude = geocoded.longitude;
            } else {
                return res.status(400).json({
                    message: 'We could not confirm this plot location from the district and area provided. Please enter the exact latitude and longitude.',
                });
            }
        } else {
            req.body.latitude = providedLatitude;
            req.body.longitude = providedLongitude;
        }

        const updatedListing = await Listing.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        }).populate('userId', 'name email phone');

        res.json(normalizeListingApprovalType(updatedListing));
    } catch (error) {
        console.error('Update listing error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((e) => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error updating listing' });
    }
});

// PUT /api/listings/:id/status - update listing status (admin only)
router.put('/:id/status', protect, admin, async (req, res) => {
    try {
        const { status, reviewNote } = req.body;

        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be pending, approved, or rejected' });
        }

        const listing = await Listing.findByIdAndUpdate(
            req.params.id,
            {
                status,
                reviewNote: reviewNote || '',
                reviewedBy: req.user._id,
                reviewedAt: new Date(),
            },
            { new: true, runValidators: true }
        ).populate('userId', 'name email phone');

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (status === 'approved' && listing.sellerEmail) {
            try {
                await sendMail({
                    to: listing.sellerEmail,
                    subject: 'Your plot listing was approved',
                    html: `
                        <p>Hello ${listing.sellerName || 'Seller'},</p>
                        <p>Your plot listing has been approved by the admin team and is now ready to be shown on PlotsFinder.</p>
                        <p><strong>Listing title:</strong> ${listing.title}</p>
                        <p><strong>Location:</strong> ${listing.locality}, ${listing.district}</p>
                    `,
                });
            } catch (mailError) {
                console.error('Listing approval mail failed:', mailError.message);
            }
        }

        res.json(listing);
    } catch (error) {
        console.error('Update listing status error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error updating listing status' });
    }
});

// DELETE /api/listings/:id - delete listing (owner/admin)
router.delete('/:id', protect, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this listing' });
        }

        if (listing.isDeleted === true) {
            return res.json({ message: 'Listing already deleted' });
        }

        listing.isDeleted = true;
        listing.deletedAt = new Date();
        listing.deletedBy = req.user._id;
        await listing.save();

        res.json({ message: 'Listing deleted successfully' });
    } catch (error) {
        console.error('Delete listing error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error deleting listing' });
    }
});

module.exports = router;
