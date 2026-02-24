const mongoose = require('mongoose');

const plotDetailSchema = new mongoose.Schema({
    plotNo: { type: Number, required: true },
    sqft: { type: Number, required: true },
    cent: { type: Number, required: true },
    status: {
        type: String,
        enum: ['available', 'sold', 'reserved'],
        default: 'available',
    },
    price: { type: String },
}, { _id: false });

const plotLocationSchema = new mongoose.Schema({
    locationId: {
        type: String,
        required: true,
        unique: true,
    },
    name: { type: String, required: true },
    coords: {
        type: [Number], // [longitude, latitude]
        required: true,
    },
    district: { type: String, required: true },
    taluk: { type: String },
    village: { type: String },
    rsfNo: { type: String },
    region: { type: String, required: true }, // e.g. "namakkal", "chennai"
    totalArea: {
        sqft: { type: Number },
        cent: { type: Number },
    },
    roadWidth: { type: String },
    commonPurpose: {
        sqft: { type: Number },
        cent: { type: Number },
    },
    plots: [plotDetailSchema],
}, {
    timestamps: true,
});

module.exports = mongoose.model('Plot', plotLocationSchema);
