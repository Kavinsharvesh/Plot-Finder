const express = require('express');
const Listing = require('../models/Listing');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');

const router = express.Router();

// GET /api/listings/stats — public stats for homepage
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

// GET /api/listings/my-listings — get user's own listings (protected)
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

// POST /api/listings — create a new sell listing
router.post('/', protect, async (req, res) => {
    try {
        const {
            title,
            location,
            latitude,
            longitude,
            imageUrl,
            images,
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

        const duplicate = await Listing.findOne({
            district,
            sizeSqft,
            priceLakhs,
            facing,
            approvalType,
        });

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: 'Duplicate plot listing detected.',
            });
        }

        const listing = await Listing.create({
            title,
            location,
            latitude,
            longitude,
            imageUrl,
            images: Array.isArray(images) ? images : [],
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
            userId: req.user._id,
        });

        res.status(201).json({
            message: 'Listing submitted successfully! Our team will review it shortly.',
            listing,
        });
    } catch (error) {
        console.error('Create listing error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'This plot already exists in the system.',
            });
        }
        res.status(500).json({ message: 'Server error creating listing' });
    }
});

// GET /api/listings — list all listings with pagination
router.get('/', async (req, res) => {
    try {
        const { status, district, q, page, limit } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (district) filter.district = { $regex: district, $options: 'i' };
        if (q) {
            const regex = { $regex: q, $options: 'i' };
            filter.$or = [
                { title: regex },
                { locality: regex },
                { district: regex },
                { location: regex },
            ];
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

// GET /api/listings/:id — get single listing
router.get('/:id', async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id)
            .populate('userId', 'name email phone');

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

// PUT /api/listings/:id — update listing (owner/admin)
router.put('/:id', protect, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        // Check if user is owner or admin
        if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this listing' });
        }

        // Update listing
        const updatedListing = await Listing.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('userId', 'name email phone');

        res.json(updatedListing);
    } catch (error) {
        console.error('Update listing error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid listing ID' });
        }
        res.status(500).json({ message: 'Server error updating listing' });
    }
});

// PUT /api/listings/:id/status — update listing status (admin only)
router.put('/:id/status', protect, admin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be pending, approved, or rejected' });
        }

        const listing = await Listing.findByIdAndUpdate(
            req.params.id,
            { status },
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

// DELETE /api/listings/:id — delete listing (owner/admin)
router.delete('/:id', protect, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        // Check if user is owner or admin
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
