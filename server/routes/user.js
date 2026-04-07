const express = require('express');
const fs = require('fs');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const uploadProfile = require('../middleware/uploadProfile');
const { normalizeEmail, isValidEmail } = require('../utils/email');

const router = express.Router();
const normalizePhone = (value) => String(value || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
const isValidPhone = (phone) => /^\d{10}$/.test(phone);

const toProfileResponse = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    avatar: user.profileImage || user.avatar || '',
    profileImage: user.profileImage || user.avatar || '',
    createdAt: user.createdAt,
});

router.get('/me', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({
            success: true,
            user: toProfileResponse(user),
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ success: false, message: 'Server error fetching profile' });
    }
});

router.put('/me', protect, async (req, res) => {
    try {
        const { name, email, phone, avatar, profileImage } = req.body;
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const normalizedEmail = email ? normalizeEmail(email) : '';
        const normalizedPhone = phone !== undefined ? normalizePhone(phone) : undefined;

        if (normalizedEmail && normalizedEmail !== user.email) {
            if (!isValidEmail(normalizedEmail)) {
                return res.status(400).json({ success: false, message: 'Enter a valid email address' });
            }
            const existingUser = await User.findOne({ email: normalizedEmail });
            if (existingUser) {
                return res.status(400).json({ success: false, message: 'Email already in use' });
            }
            user.email = normalizedEmail;
        }

        if (name !== undefined) user.name = name;
        if (normalizedPhone !== undefined) {
            if (normalizedPhone && !isValidPhone(normalizedPhone)) {
                return res.status(400).json({ success: false, message: 'Enter a valid 10-digit phone number' });
            }
            user.phone = normalizedPhone;
        }

        const nextProfileImage = profileImage ?? avatar;
        if (nextProfileImage !== undefined) {
            user.profileImage = nextProfileImage;
            user.avatar = nextProfileImage;
        }

        await user.save();

        res.json({
            success: true,
            user: toProfileResponse(user),
        });
    } catch (error) {
        console.error('Update profile error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((e) => e.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        res.status(500).json({ success: false, message: 'Server error updating profile' });
    }
});

router.post('/upload-profile', protect, (req, res) => {
    uploadProfile.single('profile')(req, res, async (err) => {
        if (err) {
            const message = err.code === 'LIMIT_FILE_SIZE' ? 'File size must be less than 10MB' : err.message || 'Failed to upload profile image';
            return res.status(400).json({ success: false, message });
        }

        try {
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'No image uploaded' });
            }

            const imageUrl = `/uploads/profile/${req.file.filename}`;
            const user = await User.findById(req.user._id);

            if (!user) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }

            user.profileImage = imageUrl;
            user.avatar = imageUrl;
            await user.save();

            res.json({
                success: true,
                imageUrl,
            });
        } catch (error) {
            console.error('Upload profile error:', error);
            if (req.file?.path && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            res.status(500).json({ success: false, message: 'Server error uploading profile image' });
        }
    });
});

// GET /api/user/check-seller-eligibility — check if user is approved as seller
router.post('/check-seller-eligibility', async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const phone = normalizePhone(req.body.phone);

        if (!email || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Email and phone are required'
            });
        }

        // Check if user with this email/phone exists and is a seller
        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: 'Enter a valid email address'
            });
        }
        if (!isValidPhone(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Enter a valid 10-digit phone number'
            });
        }

        const user = await User.findOne({
            $or: [
                { email },
                { phone }
            ]
        }).select('email phone role isActive');

        if (!user) {
            return res.json({
                eligible: false,
                status: 'not_found',
                message: 'No seller account found for this email/phone'
            });
        }

        if (user.role !== 'seller') {
            return res.json({
                eligible: false,
                status: 'not_seller',
                message: 'User is not registered as a seller'
            });
        }

        if (!user.isActive) {
            return res.json({
                eligible: false,
                status: 'inactive',
                reviewNote: user.removalReason || 'Account has been deactivated'
            });
        }

        return res.json({
            eligible: true,
            status: 'approved',
            message: 'Seller is approved'
        });
    } catch (error) {
        console.error('Check seller eligibility error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error checking seller eligibility'
        });
    }
});

module.exports = router;
