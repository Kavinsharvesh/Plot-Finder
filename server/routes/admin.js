const express = require('express');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Contact = require('../models/Contact');
const Plot = require('../models/Plot');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect, admin);

// GET /api/admin/stats — dashboard statistics
router.get('/stats', async (req, res) => {
    try {
        const [
            totalUsers,
            totalPlots,
            totalListings,
            totalContacts,
            pendingListings,
            unreadContacts,
            approvedListings,
        ] = await Promise.all([
            User.countDocuments(),
            Plot.countDocuments(),
            Listing.countDocuments(),
            Contact.countDocuments(),
            Listing.countDocuments({ status: 'pending' }),
            Contact.countDocuments({ status: 'new' }),
            Listing.countDocuments({ status: 'approved' }),
        ]);

        res.json({
            users: {
                total: totalUsers,
            },
            plots: {
                total: totalPlots,
            },
            listings: {
                total: totalListings,
                pending: pendingListings,
                approved: approvedListings,
            },
            contacts: {
                total: totalContacts,
                unread: unreadContacts,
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
        const { page, limit, role } = req.query;
        const filter = {};

        if (role) filter.role = role;

        const result = await paginate(User, filter, {
            page,
            limit,
            select: '-password', // Exclude password from results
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
        const { role } = req.body;
        const updateData = {};

        if (role && ['user', 'admin'].includes(role)) {
            updateData.role = role;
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

// GET /api/admin/listings/pending — get pending listings
router.get('/listings/pending', async (req, res) => {
    try {
        const { page, limit } = req.query;

        const result = await paginate(Listing, { status: 'pending' }, {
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

