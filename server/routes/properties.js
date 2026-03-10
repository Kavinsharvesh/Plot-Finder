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
// GET /api/properties/intelligence — analytics for Data Intelligence dashboard
router.get('/intelligence', async (req, res) => {
    try {
        const baseMatch = { status: 'for_sale' };
        const totalListings = await Property.countDocuments(baseMatch);

        if (totalListings === 0) {
            return res.json({ status: 'empty', message: 'No plot data available yet. Analytics will appear once listings are added.' });
        }

        const pricePerSqftExpr = {
            $cond: [
                { $gt: ['$pricePerSqft', 0] },
                '$pricePerSqft',
                {
                    $cond: [
                        { $and: [{ $gt: ['$price', 0] }, { $gt: ['$lotSizeSqft', 0] }] },
                        { $divide: ['$price', '$lotSizeSqft'] },
                        null,
                    ],
                },
            ],
        };

        const [avgPricePerSqftAgg, topCityAgg, topCitiesAgg] = await Promise.all([
            Property.aggregate([
                { $match: { ...baseMatch, city: { $ne: null } } },
                { $addFields: { effectivePricePerSqft: pricePerSqftExpr } },
                { $match: { effectivePricePerSqft: { $gt: 0 } } },
                { $group: { _id: null, avg: { $avg: '$effectivePricePerSqft' } } },
            ]),
            Property.aggregate([
                { $match: { ...baseMatch, city: { $ne: null } } },
                { $group: { _id: '$city', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 1 },
            ]),
            Property.aggregate([
                { $match: { ...baseMatch, city: { $ne: null } } },
                { $group: { _id: '$city', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 3 },
            ]),
        ]);

        const topCities = topCitiesAgg.map(row => row._id);
        const avgPricePerSqft = avgPricePerSqftAgg[0]?.avg ? Math.round(avgPricePerSqftAgg[0].avg) : 0;
        const mostPopularArea = topCityAgg[0]?._id || 'N/A';

        const trendAgg = await Property.aggregate([
            { $match: { ...baseMatch, city: { $in: topCities } } },
            {
                $addFields: {
                    effectiveDate: { $ifNull: ['$scrapedAt', '$createdAt'] },
                    effectivePricePerSqft: pricePerSqftExpr,
                },
            },
            { $match: { effectivePricePerSqft: { $gt: 0 } } },
            {
                $group: {
                    _id: {
                        city: '$city',
                        month: { $dateToString: { format: '%Y-%m', date: '$effectiveDate' } },
                    },
                    avgPricePerSqft: { $avg: '$effectivePricePerSqft' },
                },
            },
            { $sort: { '_id.month': 1 } },
        ]);

        const trendByCity = trendAgg.reduce((acc, row) => {
            const city = row._id.city;
            if (!acc[city]) acc[city] = [];
            acc[city].push({ month: row._id.month, value: Math.round(row.avgPricePerSqft) });
            return acc;
        }, {});

        const priceTrends = topCities.map(city => {
            const points = trendByCity[city] || [];
            const first = points[0]?.value || 0;
            const last = points[points.length - 1]?.value || 0;
            const changePercent = first > 0 ? Math.round(((last - first) / first) * 100) : 0;
            return { city, points, changePercent };
        });

        const recommendations = await Property.aggregate([
            { $match: { ...baseMatch, city: { $ne: null } } },
            { $addFields: { effectivePricePerSqft: pricePerSqftExpr } },
            { $match: { effectivePricePerSqft: { $gt: 0 } } },
            { $sort: { effectivePricePerSqft: 1, scrapedAt: -1 } },
            { $limit: 6 },
            {
                $project: {
                    title: 1,
                    city: 1,
                    price: 1,
                    priceFormatted: 1,
                    lotSizeSqft: 1,
                    pricePerSqft: '$effectivePricePerSqft',
                    imageUrl: 1,
                    detailUrl: 1,
                },
            },
        ]);

        const areaAgg = await Property.aggregate([
            { $match: { ...baseMatch, city: { $ne: null } } },
            {
                $group: {
                    _id: '$city',
                    count: { $sum: 1 },
                    avgPricePerSqft: { $avg: pricePerSqftExpr },
                },
            },
            { $sort: { count: -1 } },
            { $limit: 6 },
        ]);

        const maxCount = Math.max(...areaAgg.map(row => row.count), 1);
        const maxAvg = Math.max(...areaAgg.map(row => row.avgPricePerSqft || 0), 1);
        const areaScores = areaAgg.map(row => {
            const demandIndex = Math.round((row.count / maxCount) * 100);
            const priceIndex = Math.round(((row.avgPricePerSqft || 0) / maxAvg) * 100);
            const score = Math.round(demandIndex * 0.6 + priceIndex * 0.4);
            return {
                city: row._id,
                demandIndex,
                avgPricePerSqft: Math.round(row.avgPricePerSqft || 0),
                score,
                listings: row.count,
            };
        });

        const demandHeatmap = areaAgg.map(row => ({
            city: row._id,
            listings: row.count,
        }));

        res.json({
            status: 'ok',
            marketInsights: {
                totalPlots: totalListings,
                avgPricePerSqft,
                mostPopularArea,
            },
            priceTrends,
            recommendations: recommendations.map(item => ({
                _id: item._id,
                title: item.title,
                city: item.city,
                price: item.price,
                priceFormatted: item.priceFormatted,
                lotSizeSqft: item.lotSizeSqft,
                pricePerSqft: item.pricePerSqft,
                imageUrl: item.imageUrl,
                detailUrl: item.detailUrl,
            })),
            areaScores,
            demandHeatmap,
        });
    } catch (error) {
        console.error('Intelligence error:', error);
        res.status(500).json({ message: 'Server error fetching intelligence' });
    }
});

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
