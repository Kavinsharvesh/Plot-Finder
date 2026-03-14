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
    latitude: {
        type: Number,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90'],
    },
    longitude: {
        type: Number,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180'],
    },
    imageUrl: {
        type: String,
        trim: true,
    },
    photos: {
        type: [String],
        default: [],
    },
    approvalDocumentUrl: {
        type: String,
        trim: true,
    },
    images: [{
        type: String,
    }],
    locality: {
        type: String,
        required: [true, 'Locality is required'],
        trim: true,
    },
    postalCode: {
        type: String,
        trim: true,
    },
    district: {
        type: String,
        required: [true, 'District is required'],
    },
    plotType: {
        type: String,
        enum: ['residential', 'commercial', 'agricultural', 'industrial', 'villa_plot', 'farm_land', 'gated_community_plot', 'corner_plot'],
        required: [true, 'Plot type is required'],
    },
    size: {
        type: String,
        required: [true, 'Plot size is required'],
    },
    sizeSqft: {
        type: Number,
        required: [true, 'Plot size (sqft) is required'],
        min: [1, 'Plot size (sqft) must be positive'],
    },
    sizeCent: {
        type: Number,
        min: [0, 'Plot size (cent) cannot be negative'],
    },
    price: {
        type: String,
        required: [true, 'Price is required'],
    },
    priceLakhs: {
        type: Number,
        required: [true, 'Price (in lakhs) is required'],
        min: [0, 'Price must be non-negative'],
    },
    isNegotiable: {
        type: Boolean,
        default: false,
    },
    facing: {
        type: String,
        required: [true, 'Facing is required'],
        trim: true,
    },
    approvalType: {
        type: String,
        required: [true, 'Approval type is required'],
        trim: true,
    },
    ownershipType: {
        type: String,
        enum: ['owner', 'agent', 'builder'],
        required: [true, 'Ownership type is required'],
    },
    roadWidthFt: {
        type: Number,
        min: [0, 'Road width must be non-negative'],
    },
    possessionStatus: {
        type: String,
        enum: ['ready_to_register', 'ready_to_construct', 'under_development'],
        required: [true, 'Possession status is required'],
    },
    landmark: {
        type: String,
        trim: true,
    },
    amenities: {
        type: [String],
        default: [],
    },
    description: {
        type: String,
        trim: true,
    },
    sellerName: {
        type: String,
        required: [true, 'Seller name is required'],
        trim: true,
    },
    sellerPhone: {
        type: String,
        required: [true, 'Seller phone is required'],
        trim: true,
    },
    sellerEmail: {
        type: String,
        trim: true,
        lowercase: true,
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
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    reviewedAt: {
        type: Date,
    },
    reviewNote: {
        type: String,
        trim: true,
    },
    views: {
        type: Number,
        default: 0,
    },
    inquiries: {
        type: Number,
        default: 0,
    },
    isFeatured: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});

// Indexes for performance
listingSchema.index({ status: 1 });
listingSchema.index({ district: 1 });
listingSchema.index({ plotType: 1 });
listingSchema.index({ userId: 1 });
listingSchema.index({ priceLakhs: 1 });
listingSchema.index({ sizeSqft: 1 });
listingSchema.index({ createdAt: -1 });
listingSchema.index({ title: 'text', locality: 'text', location: 'text', district: 'text' });
// Prevent duplicate plots with same core attributes
listingSchema.index(
    { district: 1, sizeSqft: 1, priceLakhs: 1, facing: 1, approvalType: 1 },
    { unique: true }
);

module.exports = mongoose.model('Listing', listingSchema);
