const express = require('express');
const SellerApplication = require('../models/SellerApplication');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const { sendMail } = require('../utils/mailer');

const router = express.Router();

// GET /api/seller-applications — admin view (get all with filters)
router.get('/', protect, admin, async (req, res) => {
    try {
        const { page = 1, limit = 20, status, search } = req.query;
        const filter = {};

        if (status) filter.status = status;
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

        res.json(result);
    } catch (error) {
        console.error('Fetch seller applications error:', error);
        res.status(500).json({ message: 'Server error fetching seller applications' });
    }
});

// POST /api/seller-applications — create new application
router.post('/', async (req, res) => {
    try {
        const { name, email, phone, idType, sellerPhotoUrl, governmentIdUrl } = req.body;

        // Validate inputs
        if (!name || !email || !phone || !sellerPhotoUrl || !governmentIdUrl) {
            return res.status(400).json({
                message: 'Missing required fields: name, email, phone, sellerPhotoUrl, governmentIdUrl'
            });
        }

        // Check for existing users with same email/phone
        const existingUser = await User.findOne({
            $or: [
                { email: email.toLowerCase().trim() },
                { phone: phone.trim() }
            ]
        }).select('email phone role');

        const existingUserConflict = {
            exists: !!existingUser,
            sameEmail: existingUser?.email === email.toLowerCase().trim(),
            samePhone: existingUser?.phone === phone.trim(),
            role: existingUser?.role || null,
            userId: existingUser?._id || null,
        };

        // Create new application
        const application = new SellerApplication({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            idType: idType || 'aadhar',
            sellerPhotoUrl,
            governmentIdUrl,
            existingUserConflict,
        });

        await application.save();

        res.status(201).json({
            success: true,
            message: 'Seller application created successfully',
            application,
        });
    } catch (error) {
        console.error('Create seller application error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        res.status(500).json({ message: 'Server error creating seller application' });
    }
});

// PUT /api/seller-applications/:id/status — admin approve/reject application
router.put('/:id/status', protect, admin, async (req, res) => {
    try {
        const { status, reviewNote } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be "approved" or "rejected"' });
        }

        if (status === 'rejected' && !String(reviewNote || '').trim()) {
            return res.status(400).json({ message: 'Rejection reason (reviewNote) is required' });
        }

        const application = await SellerApplication.findByIdAndUpdate(
            req.params.id,
            {
                status,
                reviewNote: String(reviewNote || '').trim(),
                reviewedAt: new Date(),
                reviewedBy: req.user._id,
            },
            { new: true, runValidators: true }
        );

        if (!application) {
            return res.status(404).json({ message: 'Seller application not found' });
        }

        // If approved, update or create user with seller role
        if (status === 'approved') {
            try {
                let user = await User.findOne({
                    $or: [
                        { email: application.email },
                        { phone: application.phone }
                    ]
                });

                if (user) {
                    // Update existing user to seller role
                    user.role = 'seller';
                    await user.save();
                } else {
                    // Create new seller user with a temporary password
                    // User will need to set their own password on first login
                    const tempPassword = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
                    user = new User({
                        name: application.name,
                        email: application.email,
                        phone: application.phone,
                        password: tempPassword,
                        role: 'seller',
                    });
                    await user.save();
                }

                // Send approval email
                await sendMail({
                    to: application.email,
                    subject: 'Your Seller Verification - Approved | PlotsFinder',
                    html: `
                        <h2>Seller Verification Approved!</h2>
                        <p>Dear ${application.name},</p>
                        <p>Congratulations! Your seller verification has been approved by our admin team.</p>
                        <p>You can now log in to your seller account and start listing properties.</p>
                        <p>
                            <a href="${process.env.FRONTEND_URL}/login?intent=seller-login&email=${encodeURIComponent(application.email)}" style="background-color: #10b981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                                Log In to Your Account
                            </a>
                        </p>
                        <p>Best regards,<br/>PlotsFinder Admin Team</p>
                    `,
                });
            } catch (userError) {
                console.error('Failed to create/update user or send approval email:', userError.message);
                // Application status is already updated, don't fail the response
            }
        } else if (status === 'rejected') {
            // Send rejection email
            try {
                await sendMail({
                    to: application.email,
                    subject: 'Your Seller Verification - Decision | PlotsFinder',
                    html: `
                        <h2>Seller Verification Review</h2>
                        <p>Dear ${application.name},</p>
                        <p>Thank you for applying to become a verified seller on PlotsFinder.</p>
                        <p>Unfortunately, your seller verification request has not been approved at this time.</p>
                        ${application.reviewNote ? `<p><strong>Reason:</strong> ${application.reviewNote}</p>` : ''}
                        <p>You can contact our support team for more information.</p>
                        <p>Best regards,<br/>PlotsFinder Admin Team</p>
                    `,
                });
            } catch (mailError) {
                console.error('Failed to send rejection email:', mailError.message);
            }
        }

        res.json({
            success: true,
            message: `Seller application ${status} successfully`,
            application,
        });
    } catch (error) {
        console.error('Update seller application status error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid application ID' });
        }
        res.status(500).json({ message: 'Server error updating seller application' });
    }
});

// GET /api/seller-applications/:id — get single application details
router.get('/:id', protect, admin, async (req, res) => {
    try {
        const application = await SellerApplication.findById(req.params.id)
            .populate('reviewedBy', 'name email');

        if (!application) {
            return res.status(404).json({ message: 'Seller application not found' });
        }

        res.json(application);
    } catch (error) {
        console.error('Fetch seller application error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid application ID' });
        }
        res.status(500).json({ message: 'Server error fetching seller application' });
    }
});

module.exports = router;
