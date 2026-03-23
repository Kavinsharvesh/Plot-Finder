const express = require('express');
const SellerApplication = require('../models/SellerApplication');
const User = require('../models/User');
const uploadSellerDocs = require('../middleware/uploadSellerDocs');
const { sendMail } = require('../utils/mailer');

const router = express.Router();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'bommu2711raj@gmail.com').toLowerCase();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';

// POST /api/seller-applications - new seller onboarding request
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

            const normalizedEmail = String(email).trim().toLowerCase();
            const normalizedPhone = String(phone).replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');

            const existingUser = await User.findOne({ email: normalizedEmail }).select('_id email');
            if (!existingUser) {
                return res.status(400).json({ message: 'Mail does not exist. Please create a user account first.' });
            }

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
                idType: idType ? String(idType).trim() : 'Government ID',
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
                message: 'Seller verification submitted. Wait for admin approval before signup.',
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

// GET /api/seller-applications/check?email=&phone= - used before seller signup
router.get('/check', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        const phone = String(req.query.phone || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
        if (!email || !phone) {
            return res.status(400).json({ message: 'Email and phone are required' });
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

module.exports = router;

