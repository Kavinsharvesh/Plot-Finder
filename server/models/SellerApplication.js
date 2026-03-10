const mongoose = require('mongoose');

const sellerApplicationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Seller name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        lowercase: true,
        trim: true,
    },
    phone: {
        type: String,
        required: [true, 'Phone is required'],
        trim: true,
    },
    sellerPhotoUrl: {
        type: String,
        required: [true, 'Seller photo is required'],
        trim: true,
    },
    governmentIdUrl: {
        type: String,
        required: [true, 'Government ID document is required'],
        trim: true,
    },
    idType: {
        type: String,
        trim: true,
        default: 'Government ID',
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    reviewNote: {
        type: String,
        trim: true,
        default: '',
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    reviewedAt: Date,
}, {
    timestamps: true,
});

sellerApplicationSchema.index({ email: 1, phone: 1 });
sellerApplicationSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('SellerApplication', sellerApplicationSchema);

