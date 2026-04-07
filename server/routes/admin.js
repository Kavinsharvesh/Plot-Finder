const express = require('express');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Contact = require('../models/Contact');
const Plot = require('../models/Plot');
const Property = require('../models/Property');
const SellerApplication = require('../models/SellerApplication');
const TNPlot = require('../models/TNPlot');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const { sendMail } = require('../utils/mailer');

const router = express.Router();
const ACTIVE_LISTING_FILTER = { isDeleted: { $ne: true } };
const DELETED_LISTING_FILTER = { isDeleted: true };

// All admin routes require authentication and admin role
router.use(protect, admin);

// GET /api/admin/stats — dashboard statistics
router.get('/stats', async (req, res) => {
    try {
        const [
            totalUsers,
            totalLegacyPlots,
            totalTNPlots,
            totalActiveListings,
            totalDeletedListings,
            totalContacts,
            pendingListings,
            unreadContacts,
            approvedListings,
            rejectedListings,
            totalProperties,
            recentUsers,
            recentListings,
            totalSellerApplications,
            pendingSellerApplications,
        ] = await Promise.all([
            User.countDocuments(),
            Plot.countDocuments(),
            TNPlot.countDocuments(),
            Listing.countDocuments(ACTIVE_LISTING_FILTER),
            Listing.countDocuments(DELETED_LISTING_FILTER),
            Contact.countDocuments(),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'pending' }),
            Contact.countDocuments({ status: 'new' }),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'approved' }),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, status: 'rejected' }),
            Property.countDocuments(),
            User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
            Listing.countDocuments({ ...ACTIVE_LISTING_FILTER, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
            SellerApplication.countDocuments(),
            SellerApplication.countDocuments({ status: 'pending' }),
        ]);

        res.json({
            users: {
                total: totalUsers,
                recent: recentUsers,
            },
            plots: {
                total: totalLegacyPlots + totalTNPlots,
                legacy: totalLegacyPlots,
                tamilNadu: totalTNPlots,
            },
            properties: {
                total: totalProperties,
            },
            listings: {
                total: totalActiveListings,
                pending: pendingListings,
                approved: approvedListings,
                rejected: rejectedListings,
                deleted: totalDeletedListings,
                recent: recentListings,
            },
            contacts: {
                total: totalContacts,
                unread: unreadContacts,
            },
            sellerApplications: {
                total: totalSellerApplications,
                pending: pendingSellerApplications,
            },
        });
    } catch (error) {
        console.error('Fetch stats error:', error);
        res.status(500).json({ message: 'Server error fetching statistics' });
    }
});

// GET /api/admin/users — list all users with pagination
router.get('/users', async (req, res) => {
    try {
        const { page = 1, limit = 20, role, search } = req.query;
        const filter = {};

        if (role) filter.role = role;
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const result = await paginate(User, filter, {
            page,
            limit,
            select: '-password',
        });

        res.json(result);
    } catch (error) {
        console.error('Fetch users error:', error);
        res.status(500).json({ message: 'Server error fetching users' });
    }
});

// PUT /api/admin/users/:id — update user (role, status)
router.put('/users/:id', async (req, res) => {
    try {
        const { role, isActive, removeReason } = req.body;
        const updateData = {};

        if (role && ['user', 'seller', 'admin'].includes(role)) {
            updateData.role = role;
        }
        if (typeof isActive === 'boolean') {
            updateData.isActive = isActive;
        }

        if (isActive === false) {
            if (!String(removeReason || '').trim()) {
                return res.status(400).json({ message: 'Removal reason is required when removing a user' });
            }
            updateData.removalReason = String(removeReason).trim();
            updateData.removedAt = new Date();
            updateData.removedBy = req.user._id;
        }

        if (isActive === true) {
            updateData.removalReason = '';
            updateData.removedAt = null;
            updateData.removedBy = null;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ message: 'No valid fields to update' });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (typeof isActive === 'boolean' && isActive === false) {
            try {
                await sendMail({
                    to: user.email,
                    subject: 'Your PlotsFinder account has been removed',
                    html: `
                        <p>Your PlotsFinder account has been removed by the admin team.</p>
                        <p><strong>Reason:</strong> ${user.removalReason}</p>
                        <p>This email address can no longer be used to login or create a new account.</p>
                    `,
                });
            } catch (mailError) {
                console.error('Remove user mail failed:', mailError.message);
            }
        }

        res.json(user);
    } catch (error) {
        console.error('Update user error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid user ID' });
        }
        res.status(500).json({ message: 'Server error updating user' });
    }
});

// GET /api/admin/listings — list all listings with filters
router.get('/listings', async (req, res) => {
    try {
        const { page = 1, limit = 20, status, search, deleted } = req.query;
        const filter = deleted === 'true' ? { ...DELETED_LISTING_FILTER } : { ...ACTIVE_LISTING_FILTER };

        if (status) filter.status = status;
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { locality: { $regex: search, $options: 'i' } },
                { district: { $regex: search, $options: 'i' } },
            ];
        }

        const result = await paginate(Listing, filter, {
            page,
            limit,
            populate: { path: 'userId', select: 'name email phone' },
        });

        res.json(result);
    } catch (error) {
        console.error('Fetch admin listings error:', error);
        res.status(500).json({ message: 'Server error fetching listings' });
    }
});

// GET /api/admin/listings/pending — get pending listings
router.get('/listings/pending', async (req, res) => {
    try {
        const { page, limit } = req.query;

        const result = await paginate(Listing, { ...ACTIVE_LISTING_FILTER, status: 'pending' }, {
            page,
            limit,
            populate: { path: 'userId', select: 'name email phone' },
        });

        res.json(result);
    } catch (error) {
        console.error('Fetch pending listings error:', error);
        res.status(500).json({ message: 'Server error fetching pending listings' });
    }
});

// PUT /api/admin/listings/:id/status — quick approve/reject
router.put('/listings/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const listing = await Listing.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        ).populate('userId', 'name email phone');

        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        res.json(listing);
    } catch (error) {
        console.error('Update listing status error:', error);
        res.status(500).json({ message: 'Server error updating listing status' });
    }
});

// GET /api/admin/contacts — get all contacts
router.get('/contacts', async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;
        const filter = {};

        if (status) filter.status = status;

        const result = await paginate(Contact, filter, { page, limit });
        res.json(result);
    } catch (error) {
        console.error('Fetch contacts error:', error);
        res.status(500).json({ message: 'Server error fetching contacts' });
    }
});

// GET /api/admin/contacts/unread — get unread contacts
router.get('/contacts/unread', async (req, res) => {
    try {
        const { page, limit } = req.query;

        const result = await paginate(Contact, { status: 'new' }, {
            page,
            limit,
        });

        res.json(result);
    } catch (error) {
        console.error('Fetch unread contacts error:', error);
        res.status(500).json({ message: 'Server error fetching unread contacts' });
    }
});

module.exports = router;
