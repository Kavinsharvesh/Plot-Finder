const express = require('express');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const uploadListingFiles = require('../middleware/uploadListingFiles');
const { sendMail } = require('../utils/mailer');

const router = express.Router();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'bommu2711raj@gmail.com').toLowerCase();
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const parseMaybeNumber = (value) => {
    if (value === undefined || value === null || value === '') return undefined;
    const num = Number(value);
    return Number.isFinite(num) ? num : undefined;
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

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

// GET /api/listings/stats - public stats for homepage
router.get('/stats', async (req, res) => {
    try {
        const [total, approved, pending, rejected, districts] = await Promise.all([
            Listing.countDocuments(),
            Listing.countDocuments({ status: 'approved' }),
            Listing.countDocuments({ status: 'pending' }),
            Listing.countDocuments({ status: 'rejected' }),
            Listing.distinct('district'),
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
        const listings = await Listing.find({ userId: req.user._id })
            .populate('userId', 'name email phone')
            .sort({ createdAt: -1 });

        res.json(listings);
    } catch (error) {
        console.error('Fetch my listings error:', error);
        res.status(500).json({ message: 'Server error fetching listings' });
    }
});

// POST /api/listings - create a new sell listing
router.post(
    '/',
    protect,
    uploadListingFiles.fields([
        { name: 'photos', maxCount: 10 },
        { name: 'approvalDocument', maxCount: 1 },
    ]),
    async (req, res) => {
        try {
            if (!req.user || !['seller', 'admin'].includes(req.user.role)) {
                return res.status(403).json({ message: 'Only approved sellers can add listings' });
            }
            const files = req.files || {};
            const photos = Array.isArray(files.photos)
                ? files.photos.map((file) => `/uploads/listings/${file.filename}`)
                : [];
            const approvalDocument = Array.isArray(files.approvalDocument) ? files.approvalDocument[0] : null;

            if (!photos.length) {
                return res.status(400).json({ message: 'At least one plot photo is required' });
            }

            if (!approvalDocument) {
                return res.status(400).json({ message: 'Approved layout PDF is required' });
            }

            const {
                title,
                location,
                latitude,
                longitude,
                imageUrl,
                locality,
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
            if (!normalizedSellerEmail || !EMAIL_REGEX.test(normalizedSellerEmail)) {
                return res.status(400).json({ message: 'Seller email is required and must be valid' });
            }

            const sellerUser = await User.findOne({ email: normalizedSellerEmail }).select('_id email');
            if (!sellerUser) {
                return res.status(400).json({ message: 'Seller email does not exist. Please use your registered email address.' });
            }

            if (sellerUser.email !== req.user.email) {
                return res.status(403).json({ message: 'Seller email must match your logged-in account email' });
            }

            const normalizedSizeSqft = Number(sizeSqft);
            const normalizedPriceLakhs = Number(priceLakhs);
            const duplicate = await Listing.findOne({
                district,
                sizeSqft: normalizedSizeSqft,
                priceLakhs: normalizedPriceLakhs,
                facing,
                approvalType,
            });
            if (duplicate) {
                return res.status(409).json({ message: 'Duplicate plot listing detected.' });
            }

            const listing = await Listing.create({
                title,
                location,
                latitude: parseMaybeNumber(latitude),
                longitude: parseMaybeNumber(longitude),
                imageUrl,
                photos,
                images: photos,
                approvalDocumentUrl: `/uploads/listings/${approvalDocument.filename}`,
                locality,
                district,
                plotType,
                size,
                sizeSqft: Number(sizeSqft),
                sizeCent: parseMaybeNumber(sizeCent),
                price,
                priceLakhs: Number(priceLakhs),
                isNegotiable: isNegotiable === true || isNegotiable === 'true',
                facing,
                approvalType,
                ownershipType,
                roadWidthFt: parseMaybeNumber(roadWidthFt),
                possessionStatus,
                landmark,
                amenities: parseAmenities(amenities),
                description,
                sellerName,
                sellerPhone,
                sellerEmail: normalizedSellerEmail,
                userId: req.user._id,
            });

            const adminReviewPath = `/admin/review?listingId=${listing._id}`;
            const loginRedirect = encodeURIComponent(adminReviewPath);
            const reviewLink = `${FRONTEND_URL}/login?redirect=${loginRedirect}&intent=admin-approval&email=${encodeURIComponent(ADMIN_EMAIL)}`;
            try {
                await sendMail({
                    to: ADMIN_EMAIL,
                    subject: `New listing submitted for approval: ${listing.title}`,
                    html: `
                        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
                          <h2 style="margin-bottom: 8px;">New Plot Listing Submitted</h2>
                          <p style="margin-top: 0;">A seller has submitted a listing that requires admin approval.</p>

                          <table style="border-collapse: collapse; width: 100%; max-width: 640px; margin: 12px 0;">
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Title</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${listing.title}</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">District / Locality</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${listing.district} / ${listing.locality}</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Plot Type</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${listing.plotType}</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Size</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${listing.sizeSqft} sqft</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Price</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">Rs ${listing.priceLakhs} Lakhs</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Seller</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${listing.sellerName} (${listing.sellerPhone})</td>
                            </tr>
                            <tr>
                              <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Submitted At</td>
                              <td style="padding: 8px; border: 1px solid #e5e7eb;">${new Date(listing.createdAt).toLocaleString("en-IN")}</td>
                            </tr>
                          </table>

                          <a href="${reviewLink}" style="display: inline-block; background: #f59e0b; color: #111827; text-decoration: none; font-weight: 700; padding: 10px 16px; border-radius: 8px;">
                            Review for Approval
                          </a>

                          <p style="margin-top: 12px; font-size: 12px; color: #6b7280;">
                            This link opens admin login first. After password verification, it takes you directly to this listing.
                          </p>
                        </div>
                    `,
                });
            } catch (mailError) {
                console.error("Listing created but notification email failed:", mailError.message);
            }

            res.status(201).json({
                message: 'Listing submitted successfully! Our team will review it shortly.',
                listing,
            });
        } catch (error) {
            console.error('Create listing error:', error);
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((e) => e.message);
                return res.status(400).json({ message: messages.join(', ') });
            }
            if (error.message && (error.message.includes('Only JPG') || error.message.includes('PDF'))) {
                return res.status(400).json({ message: error.message });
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
        const { status, district, q, page, limit } = req.query;
        const filter = { status: 'approved' };

        if (status && status !== 'approved') {
            return res.status(403).json({ message: 'Only approved listings are available in public feed' });
        }
        if (district) filter.district = { $regex: district, $options: 'i' };
        if (q) {
            const regex = { $regex: q, $options: 'i' };
            filter.$or = [{ title: regex }, { locality: regex }, { district: regex }, { location: regex }];
        }

        const result = await paginate(Listing, filter, {
            page,
            limit,
            populate: { path: 'userId', select: 'name email phone' },
        });

        res.json(result);
    } catch (error) {
        console.error('Fetch listings error:', error);
        res.status(500).json({ message: 'Server error fetching listings' });
    }
});

// GET /api/listings/:id - get single listing
router.get('/:id', async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id).populate('userId', 'name email phone');

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        res.json(listing);
    } catch (error) {
        console.error('Fetch listing error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error fetching listing' });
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
            if (!normalizedSellerEmail || !EMAIL_REGEX.test(normalizedSellerEmail)) {
                return res.status(400).json({ message: 'Seller email is required and must be valid' });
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

        const updatedListing = await Listing.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        }).populate('userId', 'name email phone');

        res.json(updatedListing);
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

        await Listing.findByIdAndDelete(req.params.id);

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
