const express = require('express');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Contact = require('../models/Contact');
const Plot = require('../models/Plot');
const Property = require('../models/Property');
const SellerApplication = require('../models/SellerApplication');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const { sendMail } = require('../utils/mailer');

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
            rejectedListings,
            totalProperties,
            recentUsers,
            recentListings,
            pendingSellerApplications,
        ] = await Promise.all([
            User.countDocuments(),
            Plot.countDocuments(),
            Listing.countDocuments(),
            Contact.countDocuments(),
            Listing.countDocuments({ status: 'pending' }),
            Contact.countDocuments({ status: 'new' }),
            Listing.countDocuments({ status: 'approved' }),
            Listing.countDocuments({ status: 'rejected' }),
            Property.countDocuments(),
            User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
            Listing.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
            SellerApplication.countDocuments({ status: 'pending' }),
        ]);

        res.json({
            users: {
                total: totalUsers,
                recent: recentUsers,
            },
            plots: {
                total: totalPlots,
            },
            properties: {
                total: totalProperties,
            },
            listings: {
                total: totalListings,
                pending: pendingListings,
                approved: approvedListings,
                rejected: rejectedListings,
                recent: recentListings,
            },
            contacts: {
                total: totalContacts,
                unread: unreadContacts,
            },
            sellerApplications: {
                pending: pendingSellerApplications,
            },
        });
    } catch (error) {
        console.error('Fetch stats error:', error);
        res.status(500).json({ message: 'Server error fetching statistics' });
    }
});

// GET /api/admin/seller-applications - list seller verification requests
router.get('/seller-applications', async (req, res) => {
    try {
        const { page = 1, limit = 20, status = 'pending', search } = req.query;
        const filter = {};
        if (status !== 'all') filter.status = status;
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
            ];
        }

        const result = await paginate(SellerApplication, filter, {
            page,
            limit,
            sort: { createdAt: -1 },
        });

        const enrichedData = await Promise.all(
            (Array.isArray(result.data) ? result.data : []).map(async (application) => {
                const existingUser = await User.findOne({
                    $or: [
                        { email: application.email },
                        { phone: application.phone },
                    ],
                }).select('name email phone role');
                const applicationData = typeof application.toObject === 'function' ? application.toObject() : application;

                return {
                    ...applicationData,
                    existingUserConflict: existingUser
                        ? {
                            exists: true,
                            sameEmail: existingUser.email === application.email,
                            samePhone: existingUser.phone === application.phone,
                            role: existingUser.role,
                            name: existingUser.name,
                            email: existingUser.email,
                            phone: existingUser.phone,
                        }
                        : {
                            exists: false,
                            sameEmail: false,
                            samePhone: false,
                        },
                };
            })
        );

        result.data = enrichedData;
        res.json(result);
    } catch (error) {
        console.error('Fetch seller applications error:', error);
        res.status(500).json({ message: 'Server error fetching seller applications' });
    }
});

// PUT /api/admin/seller-applications/:id/status - approve/reject seller request
router.put('/seller-applications/:id/status', async (req, res) => {
    try {
        const { status, reviewNote } = req.body;
        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const normalizedReviewNote = String(reviewNote || '').trim();
        if (status === 'rejected' && !normalizedReviewNote) {
            return res.status(400).json({ message: 'Rejection reason is required' });
        }

        const application = await SellerApplication.findByIdAndUpdate(
            req.params.id,
            {
                status,
                reviewNote: normalizedReviewNote,
                reviewedBy: req.user._id,
                reviewedAt: new Date(),
            },
            { new: true, runValidators: true }
        );

        if (!application) {
            return res.status(404).json({ message: 'Seller application not found' });
        }

        if (status === 'approved') {
            await User.updateMany(
                {
                    $or: [
                        { email: application.email },
                        { phone: application.phone },
                    ],
                    role: { $ne: 'admin' },
                },
                { $set: { role: 'seller' } }
            );

            try {
                await sendMail({
                    to: application.email,
                    subject: 'Your seller verification request was approved',
                    html: `
                        <p>Hello ${application.name},</p>
                        <p>Your seller verification request has been approved by the admin team.</p>
                        <p>You can now access seller features using your approved account email.</p>
                    `,
                });
            } catch (mailError) {
                console.error('Seller approval mail failed:', mailError.message);
            }
        }

        if (status === 'rejected') {
            try {
                await sendMail({
                    to: application.email,
                    subject: 'Your seller verification request was rejected',
                    html: `
                        <p>Hello ${application.name},</p>
                        <p>Your seller verification request has been reviewed and rejected by the admin team.</p>
                        <p><strong>Reason:</strong> ${normalizedReviewNote}</p>
                        <p>You may correct the issue and submit a new seller verification request.</p>
                    `,
                });
            } catch (mailError) {
                console.error('Seller rejection mail failed:', mailError.message);
            }
        }

        res.json(application);
    } catch (error) {
        console.error('Update seller application error:', error);
        res.status(500).json({ message: 'Server error updating seller application' });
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
        const { page = 1, limit = 20, status, search } = req.query;
        const filter = {};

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
