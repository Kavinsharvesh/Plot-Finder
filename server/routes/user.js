const express = require('express');
const fs = require('fs');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const uploadProfile = require('../middleware/uploadProfile');

const router = express.Router();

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

        if (email && email !== user.email) {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ success: false, message: 'Email already in use' });
            }
            user.email = email.trim().toLowerCase();
        }

        if (name !== undefined) user.name = name;
        if (phone !== undefined) user.phone = phone;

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

module.exports = router;
