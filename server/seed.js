/**
 * Seed Script — Inserts existing hardcoded plot data into MongoDB Atlas
 * Run with: cd server && node seed.js
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Plot = require('./models/Plot');

dotenv.config();

const plotLocations = {
    namakkal: [
        {
            locationId: "namakkal-178-1",
            name: "Kumarapalayam Layout",
            coords: [77.4565, 11.4430],
            district: "NAMAKKAL",
            taluk: "KUMARAPALAYAM",
            village: "PAPPAMPALAYAM (R)",
            rsfNo: "178/1",
            region: "namakkal",
            totalArea: { sqft: 48391.7, cent: 112.1 },
            roadWidth: "12.0 M Wied Layout Rd",
            commonPurpose: { sqft: 834.5, cent: 1.9 },
            plots: [
                { plotNo: 1, sqft: 1286.6, cent: 3.0, status: "available" },
                { plotNo: 2, sqft: 1738.7, cent: 4.0, status: "available" },
                { plotNo: 3, sqft: 2166.7, cent: 5.0, status: "sold" },
                { plotNo: 4, sqft: 1599.8, cent: 3.7, status: "available" },
                { plotNo: 5, sqft: 989.5, cent: 2.3, status: "reserved" },
                { plotNo: 6, sqft: 929.2, cent: 2.1, status: "available" },
                { plotNo: 7, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 8, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 9, sqft: 1200.0, cent: 2.8, status: "sold" },
                { plotNo: 10, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 11, sqft: 1401.9, cent: 3.2, status: "available" },
                { plotNo: 12, sqft: 1690.2, cent: 3.9, status: "reserved" },
                { plotNo: 13, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 14, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 15, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 16, sqft: 1200.0, cent: 2.8, status: "sold" },
                { plotNo: 17, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 18, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 19, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 20, sqft: 963.3, cent: 2.2, status: "reserved" },
                { plotNo: 21, sqft: 1720.8, cent: 4.0, status: "available" },
                { plotNo: 22, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 23, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 24, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 25, sqft: 1200.0, cent: 2.8, status: "sold" },
                { plotNo: 26, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 27, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 28, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 29, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 30, sqft: 1200.0, cent: 2.8, status: "reserved" },
                { plotNo: 31, sqft: 999.4, cent: 2.3, status: "available" },
                { plotNo: 32, sqft: 1140.2, cent: 2.6, status: "available" },
                { plotNo: 33, sqft: 1138.2, cent: 2.6, status: "available" },
                { plotNo: 34, sqft: 1407.7, cent: 3.2, status: "available" },
                { plotNo: 35, sqft: 1645.4, cent: 3.8, status: "sold" },
                { plotNo: 36, sqft: 1749.7, cent: 4.0, status: "available" },
                { plotNo: 37, sqft: 1200.0, cent: 2.8, status: "available" },
                { plotNo: 38, sqft: 624.4, cent: 1.4, status: "available" },
            ]
        }
    ],
    chennai: [
        {
            locationId: "chennai-omr-1",
            name: "OMR IT Corridor Layout",
            coords: [80.2481, 12.9165],
            district: "CHENNAI",
            taluk: "THIRUPORUR",
            village: "NAVALUR",
            rsfNo: "156/2",
            region: "chennai",
            totalArea: { sqft: 32500, cent: 75.2 },
            roadWidth: "9.0 M Layout Road",
            commonPurpose: { sqft: 650, cent: 1.5 },
            plots: [
                { plotNo: 1, sqft: 1500, cent: 3.5, status: "available", price: "₹8,500 / sq.ft" },
                { plotNo: 2, sqft: 1800, cent: 4.2, status: "sold" },
                { plotNo: 3, sqft: 1200, cent: 2.8, status: "available", price: "₹8,500 / sq.ft" },
                { plotNo: 4, sqft: 2200, cent: 5.1, status: "reserved" },
                { plotNo: 5, sqft: 1600, cent: 3.7, status: "available", price: "₹8,500 / sq.ft" },
            ]
        }
    ],
    coimbatore: [
        {
            locationId: "cbe-saravanampatty-1",
            name: "Saravanampatty Premium Layout",
            coords: [77.0076, 11.0758],
            district: "COIMBATORE",
            taluk: "COIMBATORE NORTH",
            village: "SARAVANAMPATTY",
            rsfNo: "234/1A",
            region: "coimbatore",
            totalArea: { sqft: 28000, cent: 64.8 },
            roadWidth: "7.2 M Layout Road",
            commonPurpose: { sqft: 420, cent: 1.0 },
            plots: [
                { plotNo: 1, sqft: 1350, cent: 3.1, status: "available", price: "₹4,800 / sq.ft" },
                { plotNo: 2, sqft: 1350, cent: 3.1, status: "available", price: "₹4,800 / sq.ft" },
                { plotNo: 3, sqft: 1450, cent: 3.4, status: "sold" },
                { plotNo: 4, sqft: 1600, cent: 3.7, status: "available", price: "₹4,800 / sq.ft" },
            ]
        }
    ],
    madurai: [
        {
            locationId: "madurai-kk-1",
            name: "KK Nagar Extension",
            coords: [78.1061, 9.9252],
            district: "MADURAI",
            taluk: "MADURAI SOUTH",
            village: "VADIPATTI",
            rsfNo: "89/3",
            region: "madurai",
            totalArea: { sqft: 22000, cent: 50.9 },
            roadWidth: "9.0 M Layout Road",
            commonPurpose: { sqft: 380, cent: 0.9 },
            plots: [
                { plotNo: 1, sqft: 1100, cent: 2.5, status: "available", price: "₹3,500 / sq.ft" },
                { plotNo: 2, sqft: 1200, cent: 2.8, status: "available", price: "₹3,500 / sq.ft" },
                { plotNo: 3, sqft: 1300, cent: 3.0, status: "reserved" },
            ]
        }
    ],
};

const seedDB = async () => {
    try {
        await connectDB();

        // Clear existing plots
        await Plot.deleteMany({});
        console.log('🗑️  Cleared existing plot data');

        // Flatten all plot locations into a single array
        const allPlots = [];
        for (const [region, locations] of Object.entries(plotLocations)) {
            for (const location of locations) {
                allPlots.push(location);
            }
        }

        // Insert into MongoDB
        const inserted = await Plot.insertMany(allPlots);
        console.log(`✅ Successfully seeded ${inserted.length} plot locations into MongoDB Atlas`);
        console.log('   Regions:', Object.keys(plotLocations).join(', '));

        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error);
        process.exit(1);
    }
};

seedDB();
