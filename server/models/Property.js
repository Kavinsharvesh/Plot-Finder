const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
    // Core identifiers
    zpid: { type: String, index: true },          // Zillow Property ID
    sourceId: { type: String },                    // ID from source platform
    source: { type: String, enum: ['zillow', 'realtor', 'housing', 'manual'], default: 'housing' },

    // Basic info
    title: { type: String, required: true },
    description: { type: String },
    propertyType: {
        type: String,
        enum: ['residential', 'commercial', 'land', 'farm', 'industrial', 'multi_family', 'other'],
        default: 'land'
    },
    status: {
        type: String,
        enum: ['for_sale', 'sold', 'pending', 'off_market'],
        default: 'for_sale'
    },

    // Location
    address: { type: String },
    city: { type: String },
    state: { type: String },
    zipCode: { type: String },
    country: { type: String, default: 'US' },
    latitude: { type: Number },
    longitude: { type: Number },

    // Size & specs
    lotSize: { type: String },           // e.g., "0.5 acres", "2400 sqft"
    lotSizeSqft: { type: Number },       // numeric sqft for filtering
    lotSizeAcres: { type: Number },      // numeric acres for filtering
    livingArea: { type: Number },        // sqft of built area (if applicable)
    bedrooms: { type: Number },
    bathrooms: { type: Number },
    yearBuilt: { type: Number },

    // Pricing
    price: { type: Number },             // numeric price for filtering
    priceFormatted: { type: String },    // e.g., "$250,000"
    pricePerSqft: { type: Number },
    zestimate: { type: Number },         // Zillow estimate

    // Media
    imageUrl: { type: String },
    images: [{ type: String }],
    detailUrl: { type: String },         // Link to original listing

    // Additional details
    daysOnMarket: { type: Number },
    broker: { type: String },
    agent: { type: String },
    mlsId: { type: String },

    // Metadata
    scrapedAt: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now },
}, {
    timestamps: true,
});

// Text search index
propertySchema.index({ title: 'text', address: 'text', city: 'text', description: 'text' });
// Geo index for location-based queries
propertySchema.index({ latitude: 1, longitude: 1 });
// Price/size for filtering
propertySchema.index({ price: 1 });
propertySchema.index({ lotSizeSqft: 1 });

module.exports = mongoose.model('Property', propertySchema);
