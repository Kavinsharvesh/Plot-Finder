const express = require('express');
const Property = require('../models/Property');

const router = express.Router();

// GET /api/properties — list real scraped properties with filtering
router.get('/', async (req, res) => {
    try {
        const {
            city,
            state,
            propertyType,
            status,
            minPrice,
            maxPrice,
            minSize,
            maxSize,
            search,
            sort = '-scrapedAt',
            page = 1,
            limit = 24,
        } = req.query;

        const filter = {};

        if (city) filter.city = { $regex: city, $options: 'i' };
        if (state) filter.state = { $regex: state, $options: 'i' };
        if (propertyType) filter.propertyType = propertyType;
        if (status) filter.status = status;
        else filter.status = 'for_sale'; // default to active listings

        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseInt(minPrice);
            if (maxPrice) filter.price.$lte = parseInt(maxPrice);
        }

        if (minSize || maxSize) {
            filter.lotSizeSqft = {};
            if (minSize) filter.lotSizeSqft.$gte = parseInt(minSize);
            if (maxSize) filter.lotSizeSqft.$lte = parseInt(maxSize);
        }

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { address: { $regex: search, $options: 'i' } },
                { city: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const pageNum = parseInt(page);
        const limitNum = Math.min(parseInt(limit), 100);
        const skip = (pageNum - 1) * limitNum;

        const [properties, total] = await Promise.all([
            Property.find(filter)
                .sort(sort)
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Property.countDocuments(filter),
        ]);

        res.json({
            properties,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum),
                hasMore: skip + properties.length < total,
            },
        });
    } catch (error) {
        console.error('Fetch properties error:', error);
        res.status(500).json({ message: 'Server error fetching properties' });
    }
});

// GET /api/properties/stats — get aggregate stats for homepage
router.get('/stats', async (req, res) => {
    try {
        const [totalListings, forSale, cities, avgPrice] = await Promise.all([
            Property.countDocuments(),
            Property.countDocuments({ status: 'for_sale' }),
            Property.distinct('city'),
            Property.aggregate([
                { $match: { status: 'for_sale', price: { $gt: 0 } } },
                { $group: { _id: null, avg: { $avg: '$price' } } },
            ]),
        ]);

        res.json({
            totalListings,
            forSale,
            citiesCovered: cities.length,
            averagePrice: avgPrice[0]?.avg ? Math.round(avgPrice[0].avg) : 0,
        });
    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ message: 'Server error fetching stats' });
    }
});

// GET /api/properties/featured — get featured/newest listings for homepage
router.get('/featured', async (req, res) => {
    try {
        const { limit = 8 } = req.query;
        const properties = await Property.find({
            status: 'for_sale',
            imageUrl: { $ne: null },
            price: { $gt: 0 },
        })
            .sort('-scrapedAt')
            .limit(parseInt(limit))
            .lean();

        res.json(properties);
    } catch (error) {
        console.error('Featured error:', error);
        res.status(500).json({ message: 'Server error fetching featured properties' });
    }
});

// GET /api/properties/:id — get single property details
router.get('/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }
        res.json(property);
    } catch (error) {
        console.error('Fetch property error:', error);
        res.status(500).json({ message: 'Server error fetching property' });
    }
});

module.exports = router;
