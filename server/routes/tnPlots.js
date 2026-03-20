const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const TNPlot = require("../models/TNPlot");

const router = express.Router();

const { scrapeHousingApi, normalizeHousingItem } = require("../services/scraper");

function isValidRecommendationPlot(plot) {
    const price = Number(plot?.price);
    const areaSqft = Number(plot?.area_sqft);
    const lat = Number(plot?.lat);
    const lng = Number(plot?.lng);

    return (
        Number.isFinite(price) &&
        price > 0 &&
        Number.isFinite(areaSqft) &&
        areaSqft >= 300 &&
        Number.isFinite(lat) &&
        lat >= -90 &&
        lat <= 90 &&
        Number.isFinite(lng) &&
        lng >= -180 &&
        lng <= 180
    );
}

async function scrapePlots(city) {
    // Formulation of Housing.com plots URL for the city
    const url = `https://housing.com/in/buy/plots/${city.toLowerCase()}`;
    console.log(`🔍 Scraping ${city} plots from Housing via RapidAPI: ${url}...`);

    try {
        const rawItems = await scrapeHousingApi({ searchUrl: url });

        // Basic city center coordinates as defaults if scraping doesn't get exact ones
        const cityCoords = {
            'chennai': [80.2707, 13.0827],
            'coimbatore': [76.9665, 11.0168],
            'madurai': [78.1198, 9.9252],
            'namakkal': [78.1652, 11.2189],
            'trichy': [78.7047, 10.7905],
            'salem': [78.1460, 11.6643]
        };
        const defaultCoord = cityCoords[city.toLowerCase()] || [80.0, 13.0];

        const plots = rawItems.map((item, idx) => {
            const normalized = normalizeHousingItem(item);

            // If the API provides coords, use them. Otherwise use city defaults with randomization.
            const lat = normalized.latitude || (defaultCoord[1] + (Math.random() - 0.5) * 0.05);
            const lng = normalized.longitude || (defaultCoord[0] + (Math.random() - 0.5) * 0.05);

            return {
                city: city.toLowerCase(),
                area: normalized.title || "Plot Listing",
                price: normalized.price || 0,
                area_sqft: normalized.lotSizeSqft || 0,
                lat: lat,
                lng: lng,
                source: "housing"
            };
        }).filter(isValidRecommendationPlot);

        console.log(`✅ Retrieved ${plots.length} plots for ${city}`);
        return plots;
    } catch (error) {
        console.error(`❌ TN Search Error for ${city}:`, error.message);
        throw error;
    }
}

function normalizeCity(value) {
    return String(value || "").trim().toLowerCase();
}

// GET /api/tn-plots?city=Coimbatore
router.get("/", async (req, res) => {
    const city = normalizeCity(req.query.city);
    if (!city) {
        return res.status(400).json({ error: "City is required" });
    }

    try {
        const cached = await TNPlot.find({ city });

        if (cached.length > 0) {
            return res.json(cached.filter(isValidRecommendationPlot));
        }

        const scraped = await scrapePlots(city);

        if (scraped.length > 0) {
            await TNPlot.insertMany(scraped);
        }
        res.json(scraped);
    } catch (err) {
        console.error("Tamil Nadu plots scrape error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
