const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const cron = require('node-cron');
const connectDB = require('./config/db');
const TNPlot = require('./models/TNPlot');
const ensureAdminUser = require('./utils/ensureAdminUser');

// Load env variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const plotRoutes = require('./routes/plots');
const listingRoutes = require('./routes/listings');
const contactRoutes = require('./routes/contact');
const propertyRoutes = require('./routes/properties');
const scrapeRoutes = require('./routes/scrape');
const tnPlotRoutes = require('./routes/tnPlots');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Middleware
app.use(cors({
    origin: ['http://localhost:8080', 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
}));
app.use(express.json());

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/plots', plotRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/scrape', scrapeRoutes);
app.use('/api/tn-plots', tnPlotRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'PlotsFinder API is running' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    
    res.status(500).json({ message: 'Internal server error' });
});

// Socket.IO configuration
io.on("connection", (socket) => {
    socket.on("citySelected", async (city) => {
        try {
            const plots = await TNPlot.find({ city });
            socket.emit("plotData", plots);
        } catch (err) {
            console.error(err);
        }
    });
});

// Cron job to clean TNPlots every 1 hour to fetch fresh data via subsequent /api/tn-plots fetch calls
cron.schedule('0 * * * *', async () => {
    try {
        console.log('Running TNPlots cleanup cron job (refresh every 1hr)...');
        // A simple refresh strategy is clearing the cache, clients hit /api/tn-plots or emit "citySelected". 
        // Actual implementation depends on exact requirements, here we can just clear it to force-fetch
        await TNPlot.deleteMany({});
        console.log('Cleared TN Plots cache.');
    } catch (err) {
        console.error('Cron job error:', err.message);
    }
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    ensureAdminUser().catch((error) => {
        console.error('Admin bootstrap failed:', error.message);
    });

    server.listen(PORT, () => {
        console.log(`🚀 PlotsFinder API server running on port ${PORT}`);
        console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
        console.log(`🏠 Properties:   http://localhost:${PORT}/api/properties`);
        console.log(`🔧 Scrape:       POST http://localhost:${PORT}/api/scrape`);
        console.log(`📡 TN Plots:     GET http://localhost:${PORT}/api/tn-plots?city=Coimbatore`);
    });
});
