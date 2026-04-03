const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cron = require('node-cron');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const TNPlot = require('./models/TNPlot');
const errorHandler = require('./middleware/errorHandler');
const ensureAdminUser = require('./utils/ensureAdminUser');

// Load env variables from the server folder even when started from the repo root.
dotenv.config({ path: path.join(__dirname, '.env') });

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const plotRoutes = require('./routes/plots');
const listingRoutes = require('./routes/listings');
const adminRoutes = require('./routes/admin');
const contactRoutes = require('./routes/contact');
const propertyRoutes = require('./routes/properties');
const dataIntelligenceRoutes = require('./routes/dataIntelligence');
const scrapeRoutes = require('./routes/scrape');
const tnPlotRoutes = require('./routes/tnPlots');
const recommendationRoutes = require('./routes/recommendations');
const pricePredictionRoutes = require('./routes/pricePrediction');
const sellerApplicationRoutes = require('./routes/sellerApplications');

const app = express();
const server = http.createServer(app);

const allowedOrigins = ['http://localhost:8080', 'http://localhost:5173', 'http://localhost:3000'];

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many contact requests. Please try again later.' },
});

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});

// Security middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/plots', plotRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/contact', contactLimiter, contactRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/data-intelligence', dataIntelligenceRoutes);
app.use('/api/scrape', scrapeRoutes);
app.use('/api/tn-plots', tnPlotRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/prediction', pricePredictionRoutes);
app.use('/api/seller-applications', sellerApplicationRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'PlotsFinder API is running', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Centralized error handler
app.use(errorHandler);

// Socket.IO configuration
io.on('connection', (socket) => {
    socket.on('citySelected', async (city) => {
        try {
            const plots = await TNPlot.find({ city });
            socket.emit('plotData', plots);
        } catch (err) {
            console.error(err);
        }
    });
});

// Cron job to clean TNPlots every hour
cron.schedule('0 * * * *', async () => {
    try {
        console.log('Running TNPlots cleanup cron job (refresh every 1hr, preserving seeded recommendation data)...');
        const result = await TNPlot.deleteMany({ source: { $ne: 'atlas_seed' } });
        console.log(`Cleared ${result.deletedCount} cached TN Plots.`);
    } catch (err) {
        console.error('Cron job error:', err.message);
    }
});

// Connect to MongoDB and start server
const PORT = Number(process.env.PORT) || 5001;
const startServer = (port) => {
    server.once('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`Server startup error: port ${port} is already in use. Stop the existing process and try again.`);
            process.exit(1);
        }

        console.error(`Server startup error: ${error.message}`);
        process.exit(1);
    });

    server.listen(port, () => {
        console.log(`PlotsFinder API server running on port ${port}`);
        console.log('Security: Helmet, Rate Limiting, CORS enabled');
        console.log(`Health check: http://localhost:${port}/api/health`);
        console.log(`Properties:   http://localhost:${port}/api/properties`);
        console.log(`Scrape:       POST http://localhost:${port}/api/scrape`);
        console.log(`TN Plots:     GET http://localhost:${port}/api/tn-plots?city=Coimbatore`);
        console.log(`Recommend:    GET http://localhost:${port}/api/recommendations?city=coimbatore&price=6000000&sqft=1500`);
        console.log(`Uploads:      http://localhost:${port}/uploads/`);
    });
};

connectDB().then(() => {
    ensureAdminUser().catch((error) => {
        console.error('Admin bootstrap failed:', error.message);
    });

    startServer(PORT);
});
