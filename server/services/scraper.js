/**
 * RapidAPI Housing API Scraping Service
 * Fetches real estate data from housing-api.p.rapidapi.com
 * and normalizes it into a unified property format for MongoDB storage.
 */

const axios = require('axios');
const Property = require('../models/Property');

function parseAreaToSqft(value, explicitUnit = '') {
    const raw = String(value || '').trim().toLowerCase();
    const unit = String(explicitUnit || '').trim().toLowerCase();
    if (!raw && !unit) return 0;

    const match = raw.match(/([\d,.]+)/);
    if (!match) return 0;

    const amount = parseFloat(match[1].replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) return 0;

    const combined = `${raw} ${unit}`.trim();

    if (combined.includes('sq ft') || combined.includes('sqft') || combined.includes('square feet') || combined.includes('sft')) {
        return amount;
    }
    if (combined.includes('cent') || combined.includes('cents')) {
        return amount * 435.6;
    }
    if (combined.includes('ground') || combined.includes('grounds')) {
        return amount * 2400;
    }
    if (combined.includes('acre') || combined.includes('acres')) {
        return amount * 43560;
    }

    return amount;
}

// ─── Normalize Housing API Data into our Property schema ───
function normalizeHousingItem(item) {
    // Get numeric price from max_price or min_price
    let priceNum = item.max_price || item.min_price || 0;

    // lotSize equivalent
    let lotSizeStr = '';
    let lotSizeSqftNum = 0;
    let lotSizeAcresNum = 0;

    // Check features for size
    if (item.features) {
        const sizeFeature = item.features.find(f => f.id === 'sizeConfig');
        if (sizeFeature) lotSizeStr = sizeFeature.description;
    }

    // Parse sqft from string if possible
    if (item.property_information && item.property_information.area) {
        lotSizeSqftNum = parseAreaToSqft(item.property_information.area);
        if (lotSizeSqftNum) {
            lotSizeAcresNum = lotSizeSqftNum / 43560;
            if (!lotSizeStr) lotSizeStr = item.property_information.area;
        }
    }

    // Check area_config (often used for plots/projects)
    if (!lotSizeSqftNum && item.area_config && Array.isArray(item.area_config) && item.area_config.length > 0) {
        const areaInfo = item.area_config[0].area_info;
        if (areaInfo && areaInfo.value) {
            lotSizeSqftNum = parseAreaToSqft(areaInfo.display_area || areaInfo.value, areaInfo.unit || 'sqft');
            if (!lotSizeStr) lotSizeStr = `${areaInfo.display_area || areaInfo.value} ${areaInfo.unit || 'sqft'}`;
        }
    }

    // Determine property type
    let propertyType = 'residential'; // default for Housing API projects
    const subtitle = (item.subtitle || '').toLowerCase();
    if (subtitle.includes('land') || subtitle.includes('plot')) propertyType = 'land';
    else if (subtitle.includes('commercial') || subtitle.includes('shop') || subtitle.includes('office')) propertyType = 'commercial';
    else if (subtitle.includes('vila') || subtitle.includes('house')) propertyType = 'residential';

    // Address & City
    let address = item.address?.long_address || item.address?.address || item.name || '';
    let city = item.polygons_hash?.city?.name || 'Mumbai'; // Fallback to Mumbai as per typical data
    let state = item.polygons_hash?.state?.name || 'Maharashtra';

    // Images
    const images = [];
    if (item.image_url) images.push(item.image_url);
    if (item.details?.images) {
        const propImages = item.details.images.find(imgGrp => imgGrp.type === 'property');
        if (propImages && propImages.images) {
            propImages.images.forEach(img => {
                const url = img.src;
                if (url && !images.includes(url)) images.push(url);
            });
        }
    }

    let status = 'for_sale';
    if (item.current_possession_status === 'Ready to Move') {
        status = 'for_sale';
    }

    return {
        zpid: item.id?.toString() || null, // store using 'zpid' to reuse existing schemas but it represents housingId
        sourceId: item.id?.toString() || null,
        source: 'housing',
        title: item.name || 'Property Listing',
        description: item.description || (item.name + ' in ' + address),
        propertyType,
        status,
        address,
        city,
        state,
        zipCode: '',
        country: 'IN',
        latitude: parseFloat(item.coords?.[0]) || null,
        longitude: parseFloat(item.coords?.[1]) || null,
        lotSize: lotSizeStr,
        lotSizeSqft: lotSizeSqftNum ? Math.round(lotSizeSqftNum) : null,
        lotSizeAcres: lotSizeAcresNum ? parseFloat(lotSizeAcresNum.toFixed(2)) : null,
        livingArea: lotSizeSqftNum || null,
        bedrooms: item.property_information?.bedrooms || null,
        bathrooms: item.property_information?.bathrooms || null,
        yearBuilt: null,
        price: priceNum || null,
        priceFormatted: item.price_display_value || (item.property_information?.price ? `₹ ${item.property_information.price}` : 'Price on request'),
        pricePerSqft: item.details?.avg_price_value || null,
        zestimate: null,
        imageUrl: images[0] || null,
        images: images.slice(0, 10),
        detailUrl: item.url ? `https://housing.com${item.url}` : null,
        daysOnMarket: null,
        broker: item.brands?.[0]?.name || null,
        agent: item.brands?.[0]?.name || null,
        mlsId: item.id?.toString() || null,
        scrapedAt: new Date(),
        lastUpdated: new Date(),
    };
}

// ─── Run RapidAPI Housing Search Scraper ───────────────────────────
async function scrapeHousingApi(searchParams = {}) {
    const { searchUrl = 'https://housing.com/in/buy/projects/goregaon_east?page=3' } = searchParams;

    console.log(`🔍 Starting RapidAPI Housing scrape: ${searchUrl}`);

    try {
        const response = await axios.post(
            'https://housing-api.p.rapidapi.com/scrapers/api/housing/property/listing-by-url',
            { url: searchUrl },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'x-rapidapi-host': 'housing-api.p.rapidapi.com',
                    'x-rapidapi-key': process.env.RAPIDAPI_KEY || '7657f0c749mshff646ee2335101cp1ee36bjsn3d30425728c2',
                },
            }
        );

        const items = response.data?.data || [];
        console.log(`📦 Retrieved ${items.length} raw items from Housing API`);

        return items;
    } catch (error) {
        console.error('❌ Housing API scrape error:', error.message);
        throw error;
    }
}

// ─── Process and Save to MongoDB ─────────────────────────
async function processAndSave(rawItems, source = 'housing') {
    const properties = [];
    let saved = 0;
    let updated = 0;
    let skipped = 0;

    for (const item of rawItems) {
        try {
            const normalized = normalizeHousingItem(item);

            // Skip items without essential data
            if (!normalized.title || (!normalized.price && !normalized.address)) {
                skipped++;
                continue;
            }

            // Upsert — update if sourceId exists, insert if new
            const filter = normalized.sourceId
                ? { sourceId: normalized.sourceId }
                : { address: normalized.address, source: normalized.source };

            const existing = await Property.findOne(filter);

            if (existing) {
                await Property.updateOne(filter, { ...normalized, lastUpdated: new Date() });
                updated++;
            } else {
                await Property.create(normalized);
                saved++;
            }

            properties.push(normalized);
        } catch (err) {
            console.warn(`⚠️ Skipping item: ${err.message}`);
            skipped++;
        }
    }

    console.log(`💾 Results: ${saved} new, ${updated} updated, ${skipped} skipped`);

    return { saved, updated, skipped, total: properties.length };
}

// ─── Main scrape function ────────────────────────────────
async function runScrape(options = {}) {
    const {
        location = '',
        maxItems = 20,
        searchUrl = '',
    } = options;

    let targetUrl = searchUrl;

    // If user typed a location without URL, we attempt to formulate a housing URL
    if (location && !targetUrl) {
        const slug = location.toLowerCase().replace(/[^a-z0-9]+/g, '_');
        targetUrl = `https://housing.com/in/buy/projects/${slug}`;
    }

    if (!targetUrl) {
        targetUrl = 'https://housing.com/in/buy/projects/goregaon_east?page=3';
    }

    const rawItems = await scrapeHousingApi({ searchUrl: targetUrl });
    const result = await processAndSave(rawItems);

    return result;
}

module.exports = {
    runScrape,
    scrapeHousingApi,
    processAndSave,
    normalizeHousingItem,
};
