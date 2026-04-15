const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { EMAIL_REGEX } = require('../utils/email');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [EMAIL_REGEX, 'Please enter a valid email address'],
    },
    phone: {
        type: String,
        trim: true,
        match: [/^\d{10}$/, 'Please enter a valid 10-digit phone number'],
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
    },
    role: {
        type: String,
        enum: ['user', 'seller', 'admin'],
        default: 'user',
    },
    avatar: {
        type: String,
        default: '',
    },
    profileImage: {
        type: String,
        default: '',
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    removalReason: {
        type: String,
        default: '',
        trim: true,
    },
    removedAt: Date,
    removedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Listing',
    }],
    recentSearches: [{
        query: {
            type: String,
            trim: true,
            default: '',
        },
        filters: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        resultCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        searchedAt: {
            type: Date,
            default: Date.now,
        },
    }],
    contactedPlots: [{
        listing: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Listing',
            required: true,
        },
        contact: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Contact',
            default: null,
        },
        requestType: {
            type: String,
            enum: ['callback', 'visit', 'call', 'message'],
            default: 'message',
        },
        contactedAt: {
            type: Date,
            default: Date.now,
        },
    }],
    notifications: [{
        title: {
            type: String,
            required: true,
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            enum: ['contact', 'listing', 'system', 'wishlist'],
            default: 'system',
        },
        link: {
            type: String,
            trim: true,
            default: '',
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    }],
    resetPasswordToken: String,
    resetPasswordExpiry: Date,
    lastLoginAt: Date,
}, {
    timestamps: true,
});

// Indexes (email index is auto-created by unique: true)
userSchema.index({ role: 1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
