const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    buyerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    sellerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    listingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Listing',
        default: null,
    },
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        trim: true,
    },
    phone: {
        type: String,
        trim: true,
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
    },
    requestType: {
        type: String,
        enum: ['general', 'callback', 'visit', 'call', 'message'],
        default: 'general',
    },
    preferredDate: {
        type: String,
        trim: true,
    },
    preferredTime: {
        type: String,
        trim: true,
    },
    plotId: {
        type: String,
    },
    status: {
        type: String,
        enum: ['new', 'read', 'responded', 'closed'],
        default: 'new',
    },
    sellerResponse: {
        type: String,
        trim: true,
        default: '',
    },
    respondedAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

// Indexes
contactSchema.index({ buyerId: 1, createdAt: -1 });
contactSchema.index({ sellerId: 1, createdAt: -1 });
contactSchema.index({ listingId: 1, createdAt: -1 });
contactSchema.index({ status: 1 });
contactSchema.index({ createdAt: -1 });
contactSchema.index({ plotId: 1 });
contactSchema.index({ requestType: 1 });

module.exports = mongoose.model('Contact', contactSchema);
