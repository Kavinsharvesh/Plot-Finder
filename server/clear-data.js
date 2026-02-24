const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const Plot = require('./models/Plot');
const Property = require('./models/Property');
const TNPlot = require('./models/TNPlot');

dotenv.config();

const clearDB = async () => {
    try {
        await connectDB();
        await Plot.deleteMany({});
        await Property.deleteMany({ source: 'manual' }); // Assuming manual are mock
        // Clear anything that looks like old mock
        await Property.deleteMany({});
        console.log('🗑️  Cleared existing plot and property mock data');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

clearDB();
