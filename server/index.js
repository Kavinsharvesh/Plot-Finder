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

// Load env variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const plotRoutes = require('./routes/plots');
const listingRoutes = require('./routes/listings');
const contactRoutes = require('./routes/contact');
const propertyRoutes = require('./routes/properties');
const dataIntelligenceRoutes = require('./routes/dataIntelligence');
const scrapeRoutes = require('./routes/scrape');
const tnPlotRoutes = require('./routes/tnPlots');
const recommendationRoutes = require('./routes/recommendations');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/upload');

const app = express();
const server = http.createServer(app);

const allowedOrigins = ['http://localhost:8080', 'http://localhost:5173', 'http://localhost:3000'];

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});

// ─── Security Middleware ─────────────────────────────────
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));

// Body parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Rate Limiting ───────────────────────────────────────
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: { message: 'Too many login attempts, please try again after 15 minutes' },
    standardHeaders: true,
    legacyHeaders: false,
});

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: 'Too many inquiries submitted, please try again later' },
});

const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { message: 'Too many uploads, please try again later' },
});

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { message: 'Too many requests, please try again later' },
});

// Apply general rate limit to all routes
app.use('/api/', generalLimiter);

// ─── Static File Serving ─────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── API Routes ──────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/plots', plotRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/contact', contactLimiter, contactRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/data-intelligence', dataIntelligenceRoutes);
app.use('/api/scrape', scrapeRoutes);
app.use('/api/tn-plots', tnPlotRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadLimiter, uploadRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'PlotsFinder API is running', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ─── Centralized Error Handler ───────────────────────────
app.use(errorHandler);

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
        await TNPlot.deleteMany({});
        console.log('Cleared TN Plots cache.');
    } catch (err) {
        console.error('Cron job error:', err.message);
    }
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5001;

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`🚀 PlotsFinder API server running on port ${PORT}`);
        console.log(`🔒 Security: Helmet, Rate Limiting, CORS enabled`);
        console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
        console.log(`🏠 Properties:   http://localhost:${PORT}/api/properties`);
        console.log(`🔧 Scrape:       POST http://localhost:${PORT}/api/scrape`);
        console.log(`📡 TN Plots:     GET http://localhost:${PORT}/api/tn-plots?city=Coimbatore`);
        console.log(`🤖 Recommend:    GET http://localhost:${PORT}/api/recommendations?city=coimbatore&price=6000000&sqft=1500`);
        console.log(`📁 Uploads:      http://localhost:${PORT}/uploads/`);
    });
});
