const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Property title is required'],
        trim: true,
    },
    location: {
        type: String,
        required: [true, 'Location is required'],
        trim: true,
    },
    district: {
        type: String,
        required: [true, 'District is required'],
    },
    plotType: {
        type: String,
        enum: ['residential', 'commercial', 'agricultural', 'industrial'],
        required: [true, 'Plot type is required'],
    },
    size: {
        type: String,
        required: [true, 'Plot size is required'],
    },
    price: {
        type: String,
        required: [true, 'Price is required'],
    },
    description: {
        type: String,
        trim: true,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Listing', listingSchema);
