const mongoose = require("mongoose");

const tnPlotSchema = new mongoose.Schema({
    city: String,
    area: String,
    price: Number,
    area_sqft: Number,
    lat: Number,
    lng: Number,
    source: String,
    createdAt: { type: Date, default: Date.now }
});

// Indexes
tnPlotSchema.index({ city: 1 });

module.exports = mongoose.model("TNPlot", tnPlotSchema);
