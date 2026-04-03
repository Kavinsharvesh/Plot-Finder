const mongoose = require('mongoose');

const sellerApplicationSchema = new mongoose.Schema({
    // Applicant details
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: {
        type: String,
        required: [true, 'Phone is required'],
        trim: true,
    },
    idType: {
        type: String,
        enum: ['aadhar', 'pan', 'driving_license', 'passport'],
        default: 'aadhar',
    },
    // Document URLs
    sellerPhotoUrl: {
        type: String,
        required: [true, 'Seller photo is required'],
    },
    governmentIdUrl: {
        type: String,
        required: [true, 'Government ID document is required'],
    },
    // Status tracking
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    reviewNote: {
        type: String,
        default: '',
        trim: true,
    },
    reviewedAt: Date,
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    // In case there's an existing user conflict
    existingUserConflict: {
        exists: {
            type: Boolean,
            default: false,
        },
        sameEmail: {
            type: Boolean,
            default: false,
        },
        samePhone: {
            type: Boolean,
            default: false,
        },
        role: String,
        userId: mongoose.Schema.Types.ObjectId,
    },
}, {
    timestamps: true,
});

// Indexes for querying
sellerApplicationSchema.index({ status: 1 });
sellerApplicationSchema.index({ email: 1 });
sellerApplicationSchema.index({ phone: 1 });
sellerApplicationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('SellerApplication', sellerApplicationSchema);
