const express = require('express');
const { runScrape } = require('../services/scraper');
const Property = require('../models/Property');

const router = express.Router();

// POST /api/scrape — trigger a new scrape (protected — add auth middleware in production)
router.post('/', async (req, res) => {
    try {
        const { location = '', maxItems = 20, searchUrl = '' } = req.body;

        console.log(`🚀 Scrape request received: location="${location}", maxItems=${maxItems}`);

        // Don't await — run in background so we don't timeout the HTTP request
        // But for the first time, we'll await to show results immediately
        const result = await runScrape({ location, maxItems, searchUrl });

        res.json({
            message: `Scrape completed! ${result.saved} new properties, ${result.updated} updated.`,
            ...result,
        });
    } catch (error) {
        console.error('Scrape route error:', error);
        res.status(500).json({
            message: `Scrape failed: ${error.message}`,
            error: error.message,
        });
    }
});

// GET /api/scrape/status — check how many properties we have
router.get('/status', async (req, res) => {
    try {
        const total = await Property.countDocuments();
        const forSale = await Property.countDocuments({ status: 'for_sale' });
        const lastScraped = await Property.findOne().sort('-scrapedAt').select('scrapedAt');

        res.json({
            totalProperties: total,
            forSale,
            lastScrapedAt: lastScraped?.scrapedAt || null,
            hasData: total > 0,
        });
    } catch (error) {
        res.status(500).json({ message: 'Error checking scrape status' });
    }
});

module.exports = router;
