const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SellerApplication = require('../models/SellerApplication');
const SignupOtp = require('../models/SignupOtp');
const { protect } = require('../middleware/auth');
const { sendPhoneOtp } = require('../utils/sms');

const router = express.Router();
const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
const normalizePhone = (value) => String(value || '').replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email);
const isValidPhone = (phone) => /^\d{10}$/.test(phone);
const hashOtp = (value) => require('crypto').createHash('sha256').update(String(value)).digest('hex');

const getApprovedSellerApplication = async ({ email, phone }) => {
    if (!email || !phone) return null;

    return SellerApplication.findOne({
        email,
        phone,
        status: 'approved',
    }).sort({ createdAt: -1 });
};

const getExistingSignupConflict = async ({ email, phone }) => {
    const [emailUser, phoneUser] = await Promise.all([
        User.findOne({ email }),
        User.findOne({ phone }),
    ]);

    if (emailUser) {
        if (!emailUser.isActive) {
            return {
                status: 403,
                message: emailUser.removalReason
                    ? `This email has been blocked from signup. Reason: ${emailUser.removalReason}`
                    : 'This email has been blocked from signup. Contact support.',
            };
        }

        return { status: 400, message: 'User already exists with this email' };
    }

    if (phoneUser) {
        if (!phoneUser.isActive) {
            return {
                status: 403,
                message: phoneUser.removalReason
                    ? `This phone number has been blocked from signup. Reason: ${phoneUser.removalReason}`
                    : 'This phone number has been blocked from signup. Contact support.',
            };
        }

        return { status: 400, message: 'User already exists with this phone number' };
    }

    return null;
};

// Generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// POST /api/auth/signup/check-availability
router.post('/signup/check-availability', async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const phone = normalizePhone(req.body.phone);

        if (!email || !isValidEmail(email)) {
            return res.status(400).json({ message: 'Valid email is required' });
        }

        if (!phone || !isValidPhone(phone)) {
            return res.status(400).json({ message: 'Valid 10-digit phone number is required' });
        }

        const conflict = await getExistingSignupConflict({ email, phone });
        if (conflict) {
            return res.status(conflict.status).json({
                available: false,
                emailAvailable: conflict.message !== 'User already exists with this email',
                phoneAvailable: conflict.message !== 'User already exists with this phone number',
                message: conflict.message,
            });
        }

        res.json({
            available: true,
            emailAvailable: true,
            phoneAvailable: true,
            message: 'Email and phone number are available',
        });
    } catch (error) {
        console.error('Signup availability check error:', error);
        res.status(500).json({ message: 'Server error checking signup availability' });
    }
});

// GET /api/auth/check-email-exists?email=
router.get('/check-email-exists', async (req, res) => {
    try {
        const email = normalizeEmail(req.query.email);

        if (!email || !isValidEmail(email)) {
            return res.status(400).json({ message: 'Valid email is required' });
        }

        const user = await User.findOne({ email }).select('name email role');
        res.json({
            exists: Boolean(user),
            message: user ? 'Email exists' : 'Mail does not exist',
            user: user ? { name: user.name, email: user.email, role: user.role } : null,
        });
    } catch (error) {
        console.error('Check email exists error:', error);
        res.status(500).json({ message: 'Server error checking email' });
    }
});

// POST /api/auth/signup/send-otp
router.post('/signup/send-otp', async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const phone = normalizePhone(req.body.phone);

        if (!email || !isValidEmail(email)) {
            return res.status(400).json({ message: 'Valid email is required' });
        }

        if (!phone || !isValidPhone(phone)) {
            return res.status(400).json({ message: 'Valid 10-digit phone number is required' });
        }

        const conflict = await getExistingSignupConflict({ email, phone });
        if (conflict) {
            return res.status(conflict.status).json({ message: conflict.message });
        }

        const otp = String(Math.floor(1000 + Math.random() * 9000));
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
        const deliveryResult = await sendPhoneOtp({ phone, otp });

        await SignupOtp.findOneAndUpdate(
            { email, phone, purpose: 'signup' },
            {
                email,
                phone,
                purpose: 'signup',
                codeHash: hashOtp(otp),
                expiresAt,
                verifiedAt: null,
                attempts: 0,
                delivery: deliveryResult.delivery,
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        res.json({
            message: deliveryResult.delivery === 'sms'
                ? 'OTP sent to your phone number'
                : 'OTP generated for local testing. Check the server console.',
            expiresInMinutes: OTP_EXPIRY_MINUTES,
            delivery: deliveryResult.delivery,
            ...(deliveryResult.debugOtp ? { debugOtp: deliveryResult.debugOtp } : {}),
        });
    } catch (error) {
        console.error('Send signup OTP error:', error);
        res.status(500).json({ message: error.message || 'Server error sending OTP' });
    }
});

// POST /api/auth/signup/verify-otp
router.post('/signup/verify-otp', async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const phone = normalizePhone(req.body.phone);
        const otp = String(req.body.otp || '').trim();

        if (!email || !isValidEmail(email)) {
            return res.status(400).json({ message: 'Valid email is required' });
        }

        if (!phone || !isValidPhone(phone)) {
            return res.status(400).json({ message: 'Valid 10-digit phone number is required' });
        }

        if (!/^\d{4}$/.test(otp)) {
            return res.status(400).json({ message: 'Enter the 4-digit OTP' });
        }

        const record = await SignupOtp.findOne({ email, phone, purpose: 'signup' });
        if (!record) {
            return res.status(400).json({ message: 'Request a new OTP and try again' });
        }

        if (record.expiresAt <= new Date()) {
            await SignupOtp.deleteOne({ _id: record._id });
            return res.status(400).json({ message: 'OTP expired. Request a new one.' });
        }

        if (record.attempts >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({ message: 'Too many incorrect OTP attempts. Request a new OTP.' });
        }

        if (record.codeHash !== hashOtp(otp)) {
            record.attempts += 1;
            await record.save();
            return res.status(400).json({ message: 'Incorrect OTP. Please try again.' });
        }

        record.verifiedAt = new Date();
        record.attempts = 0;
        await record.save();

        res.json({ verified: true, message: 'Phone number verified successfully' });
    } catch (error) {
        console.error('Verify signup OTP error:', error);
        res.status(500).json({ message: 'Server error verifying OTP' });
    }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { name, email, phone, password, sellerIntent } = req.body;
        const normalizedEmail = normalizeEmail(email);
        const normalizedPhone = normalizePhone(phone);

        if (!name || !String(name).trim()) {
            return res.status(400).json({ message: 'Name is required' });
        }

        if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
            return res.status(400).json({ message: 'Valid email is required' });
        }

        if (!normalizedPhone || !isValidPhone(normalizedPhone)) {
            return res.status(400).json({ message: 'Valid 10-digit phone number is required' });
        }

        if (!password || String(password).length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const conflict = await getExistingSignupConflict({ email: normalizedEmail, phone: normalizedPhone });
        if (conflict) {
            return res.status(conflict.status).json({ message: conflict.message });
        }

        let verifiedOtp = null;
        if (!sellerIntent) {
            verifiedOtp = await SignupOtp.findOne({
                email: normalizedEmail,
                phone: normalizedPhone,
                purpose: 'signup',
                verifiedAt: { $ne: null },
                expiresAt: { $gt: new Date() },
            });

            if (!verifiedOtp) {
                return res.status(400).json({ message: 'Please verify your phone number with OTP before signup' });
            }
        }

        let role = 'user';
        if (sellerIntent) {
            const approvedSellerApplication = await getApprovedSellerApplication({
                email: normalizedEmail,
                phone: normalizedPhone,
            });

            if (!approvedSellerApplication) {
                return res.status(403).json({ message: 'Seller signup requires admin-approved verification.' });
            }

            role = 'seller';
        }

        const user = await User.create({ name, email: normalizedEmail, phone: normalizedPhone, password, role });
        if (verifiedOtp) {
            await SignupOtp.deleteOne({ _id: verifiedOtp._id });
        }

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            avatar: user.profileImage || user.avatar || '',
            profileImage: user.profileImage || user.avatar || '',
            token: generateToken(user._id),
        });
    } catch (error) {
        console.error('Register error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password, sellerIntent } = req.body;
        const normalizedEmail = String(email || '').trim().toLowerCase();

        // Find user by email
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        if (!user.isActive) {
            return res.status(403).json({
                message: user.removalReason
                    ? `Account removed by admin. Reason: ${user.removalReason}`
                    : 'Account has been deactivated. Contact support.',
            });
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        if (sellerIntent && user.role !== 'seller' && user.role !== 'admin') {
            return res.status(403).json({ message: 'Only admin-approved seller accounts can use seller login.' });
        }

        // Update last login
        user.lastLoginAt = new Date();
        await user.save();

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            avatar: user.profileImage || user.avatar || '',
            profileImage: user.profileImage || user.avatar || '',
            token: generateToken(user._id),
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// GET /api/auth/me - Get current user profile
router.get('/me', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        res.json(user);
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Server error fetching profile' });
    }
});

// PUT /api/auth/me - Update user profile
router.put('/me', protect, async (req, res) => {
    try {
        const { name, email, phone, avatar, profileImage } = req.body;
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if email is being changed and if it's already taken
        if (email && email !== user.email) {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'Email already in use' });
            }
            user.email = email;
        }

        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;
        const nextProfileImage = profileImage ?? avatar;
        if (nextProfileImage !== undefined) {
            user.profileImage = nextProfileImage;
            user.avatar = nextProfileImage;
        }

        await user.save();

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            avatar: user.profileImage || user.avatar || '',
            profileImage: user.profileImage || user.avatar || '',
        });
    } catch (error) {
        console.error('Update profile error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        res.status(500).json({ message: 'Server error updating profile' });
    }
});

// PUT /api/auth/me/password - Change password
router.put('/me/password', protect, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current password and new password are required' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters' });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Server error changing password' });
    }
});

// POST /api/auth/favorites/:listingId - Toggle favorite
router.post('/favorites/:listingId', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        const listingId = req.params.listingId;

        const index = user.favorites.indexOf(listingId);
        if (index > -1) {
            user.favorites.splice(index, 1);
            await user.save();
            res.json({ message: 'Removed from favorites', favorites: user.favorites });
        } else {
            user.favorites.push(listingId);
            await user.save();
            res.json({ message: 'Added to favorites', favorites: user.favorites });
        }
    } catch (error) {
        console.error('Toggle favorite error:', error);
        res.status(500).json({ message: 'Server error updating favorites' });
    }
});

// GET /api/auth/favorites - Get user's favorite listings
router.get('/favorites', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate({
            path: 'favorites',
            populate: { path: 'userId', select: 'name email phone' },
        });
        res.json(user.favorites || []);
    } catch (error) {
        console.error('Get favorites error:', error);
        res.status(500).json({ message: 'Server error fetching favorites' });
    }
});

module.exports = router;
