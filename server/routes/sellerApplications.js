const express = require('express');
const SellerApplication = require('../models/SellerApplication');
const User = require('../models/User');
const uploadSellerDocs = require('../middleware/uploadSellerDocs');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');
const { sendMail } = require('../utils/mailer');
const { normalizeEmail, isValidEmail } = require('../utils/email');

const router = express.Router();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'bommu2711raj@gmail.com').toLowerCase();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';
const isValidPhone = (phone) => /^\d{10}$/.test(phone);

// GET /api/seller-applications/check?email=&phone= — used before seller signup
router.get('/check', async (req, res) => {
    try {
        const email = normalizeEmail(req.query.email);
        const phone = String(req.query.phone || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');

        if (!email || !phone) {
            return res.status(400).json({ message: 'Email and phone are required' });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Enter a valid email address' });
        }
        if (!isValidPhone(phone)) {
            return res.status(400).json({ message: 'Enter a valid 10-digit phone number' });
        }

        const latest = await SellerApplication.findOne({ email, phone }).sort({ createdAt: -1 });
        if (!latest) {
            return res.json({ eligible: false, status: 'not_found' });
        }

        res.json({
            eligible: latest.status === 'approved',
            status: latest.status,
            reviewNote: latest.reviewNote || '',
            applicationId: latest._id,
        });
    } catch (error) {
        console.error('Check seller eligibility error:', error);
        res.status(500).json({ message: 'Server error checking seller eligibility' });
    }
});

// GET /api/seller-applications — admin view (get all with filters)
router.get('/', protect, admin, async (req, res) => {
    try {
        const { page = 1, limit = 20, status, search } = req.query;
        const filter = {};

        if (status && status !== 'all') filter.status = status;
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
router.post(
    '/',
    uploadSellerDocs.fields([
        { name: 'sellerPhoto', maxCount: 1 },
        { name: 'governmentId', maxCount: 1 },
    ]),
    async (req, res) => {
        try {
            const { name, email, phone, idType } = req.body;
            const sellerPhoto = Array.isArray(req.files?.sellerPhoto) ? req.files.sellerPhoto[0] : null;
            const governmentId = Array.isArray(req.files?.governmentId) ? req.files.governmentId[0] : null;

            if (!name || !email || !phone) {
                return res.status(400).json({ message: 'Name, email, and phone are required' });
            }
            if (!sellerPhoto || !governmentId) {
                return res.status(400).json({ message: 'Seller photo and government ID are required' });
            }

            const normalizedEmail = normalizeEmail(email);
            const normalizedPhone = String(phone).replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');

            if (!isValidEmail(normalizedEmail)) {
                return res.status(400).json({ message: 'Enter a valid email address' });
            }
            if (!isValidPhone(normalizedPhone)) {
                return res.status(400).json({ message: 'Enter a valid 10-digit phone number' });
            }

            const existingUser = await User.findOne({ email: normalizedEmail }).select('email phone role');

            if (!existingUser) {
                return res.status(400).json({ message: 'Create a regular user account first, then request seller approval.' });
            }

            if (existingUser.phone !== normalizedPhone) {
                return res.status(400).json({ message: 'The phone number must match your existing user account before seller approval can be requested.' });
            }

            const existingUserConflict = {
                exists: !!existingUser,
                sameEmail: existingUser?.email === normalizedEmail,
                samePhone: existingUser?.phone === normalizedPhone,
                role: existingUser?.role || null,
                userId: existingUser?._id || null,
            };

            const existingPending = await SellerApplication.findOne({
                email: normalizedEmail,
                phone: normalizedPhone,
                status: 'pending',
            });
            if (existingPending) {
                return res.status(400).json({ message: 'A pending seller verification already exists for this email/phone.' });
            }

            const application = await SellerApplication.create({
                name: String(name).trim(),
                email: normalizedEmail,
                phone: normalizedPhone,
                sellerPhotoUrl: `/uploads/seller-docs/${sellerPhoto.filename}`,
                governmentIdUrl: `/uploads/seller-docs/${governmentId.filename}`,
                idType: idType ? String(idType).trim().toLowerCase() : 'aadhar',
                existingUserConflict,
            });

            const loginRedirect = encodeURIComponent(`/admin/sellers?applicationId=${application._id}`);
            const reviewLink = `${FRONTEND_URL}/login?redirect=${loginRedirect}&intent=admin-approval&email=${encodeURIComponent(ADMIN_EMAIL)}`;

            try {
                await sendMail({
                    to: ADMIN_EMAIL,
                    subject: `New seller verification request: ${application.name}`,
                    html: `
                        <p>A new seller verification request was submitted.</p>
                        <p><strong>Name:</strong> ${application.name}</p>
                        <p><strong>Email:</strong> ${application.email}</p>
                        <p><strong>Phone:</strong> ${application.phone}</p>
                        <p><strong>ID Type:</strong> ${application.idType}</p>
                        <p><a href="${reviewLink}">Open admin to approve/reject seller</a></p>
                    `,
                });
            } catch (mailError) {
                console.error('Seller application mail failed:', mailError.message);
            }

            try {
                await sendMail({
                    to: application.email,
                    subject: 'Seller verification request received',
                    html: `
                        <p>Hello ${application.name},</p>
                        <p>We received your seller verification request successfully.</p>
                        <p>Our admin team will review your documents and notify you once the request is approved or rejected.</p>
                        <p><strong>Submitted email:</strong> ${application.email}</p>
                        <p><strong>Submitted phone:</strong> ${application.phone}</p>
                    `,
                });
            } catch (mailError) {
                console.error('Seller acknowledgment mail failed:', mailError.message);
            }

            res.status(201).json({
                success: true,
                message: 'Seller verification submitted. Wait for admin approval before seller login.',
                application,
                applicationId: application._id,
                status: application.status,
            });
        } catch (error) {
            console.error('Create seller application error:', error);
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((e) => e.message);
                return res.status(400).json({ message: messages.join(', ') });
            }
            if (error.message && (error.message.includes('photo') || error.message.includes('ID'))) {
                return res.status(400).json({ message: error.message });
            }
            res.status(500).json({ message: 'Server error creating seller application' });
        }
    }
);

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

        if (status === 'approved') {
            try {
                const user = await User.findOne({ email: application.email });

                if (!user) {
                    throw new Error('Approved seller application has no matching user account');
                }

                if (user.phone !== application.phone) {
                    throw new Error('Approved seller application phone does not match the existing user account');
                }

                user.role = 'seller';
                await user.save();

                await sendMail({
                    to: application.email,
                    subject: 'Your Seller Verification - Approved | PlotsFinder',
                    html: `
                        <h2>Seller Verification Approved!</h2>
                        <p>Dear ${application.name},</p>
                        <p>Congratulations! Your seller verification has been approved by our admin team.</p>
                        <p>You can now log in with your existing approved account and start listing properties.</p>
                        <p>
                            <a href="${process.env.FRONTEND_URL}/login?intent=seller-login&email=${encodeURIComponent(application.email)}" style="background-color: #10b981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                                Log In to Your Account
                            </a>
                        </p>
                        <p>Best regards,<br/>PlotsFinder Admin Team</p>
                    `,
                });
            } catch (userError) {
                console.error('Failed to upgrade approved user or send approval email:', userError.message);
            }
        } else if (status === 'rejected') {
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
