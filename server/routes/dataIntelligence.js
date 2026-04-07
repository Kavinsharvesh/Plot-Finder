const express = require('express');
const Listing = require('../models/Listing');

const router = express.Router();

const normalizeApprovalType = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) return '';
    if (normalized === 'dtcp' || normalized === 'dtcp approved') return 'DTCP Approved';
    if (normalized === 'cmda' || normalized === 'cmda approved') return 'CMDA Approved';
    return String(value).trim();
};

// GET /api/data-intelligence — analytics generated from live plot listings
router.get('/', async (req, res) => {
    try {
        const district = String(req.query.district || '').trim();
        const baseMatch = district ? { district } : {};
        const totalPlots = await Listing.countDocuments(baseMatch);

        if (totalPlots === 0) {
            return res.json({
                status: 'empty',
                message: 'No plot data available yet. Analytics will appear once listings are added.',
            });
        }

        const cityExpr = { $ifNull: ['$district', '$locality'] };

        const [priceStatsAgg, areaStatsAgg, topCityAgg, topCitiesAgg, highestPriceAgg, facingAgg, approvalAgg, featureAgg, districtComparisonAgg] = await Promise.all([
            Listing.aggregate([
                { $match: { ...baseMatch, priceLakhs: { $gt: 0 } } },
                {
                    $group: {
                        _id: null,
                        min: { $min: '$priceLakhs' },
                        max: { $max: '$priceLakhs' },
                        avg: { $avg: '$priceLakhs' },
                    },
                },
            ]),
            Listing.aggregate([
                { $match: { ...baseMatch, sizeSqft: { $gt: 0 } } },
                {
                    $group: {
                        _id: null,
                        min: { $min: '$sizeSqft' },
                        max: { $max: '$sizeSqft' },
                        avg: { $avg: '$sizeSqft' },
                    },
                },
            ]),
            Listing.aggregate([
                { $match: baseMatch },
                { $addFields: { cityName: cityExpr } },
                { $match: { cityName: { $ne: null } } },
                { $group: { _id: '$cityName', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 1 },
            ]),
            Listing.aggregate([
                { $match: baseMatch },
                { $addFields: { cityName: cityExpr } },
                { $match: { cityName: { $ne: null } } },
                {
                    $group: {
                        _id: '$cityName',
                        count: { $sum: 1 },
                        avgPriceLakhs: { $avg: '$priceLakhs' },
                    },
                },
                { $sort: { count: -1 } },
                { $limit: 6 },
            ]),
            Listing.aggregate([
                { $match: { ...baseMatch, priceLakhs: { $gt: 0 } } },
                { $sort: { priceLakhs: -1 } },
                { $limit: 1 },
                {
                    $project: {
                        title: 1,
                        location: 1,
                        district: 1,
                        locality: 1,
                        price: 1,
                        priceLakhs: 1,
                        sizeSqft: 1,
                        facing: 1,
                        approvalType: 1,
                        plotType: 1,
                        imageUrl: 1,
                    },
                },
            ]),
            Listing.aggregate([
                { $match: { ...baseMatch, facing: { $ne: null } } },
                { $group: { _id: '$facing', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),
            Listing.aggregate([
                { $match: { ...baseMatch, approvalType: { $ne: null } } },
                { $group: { _id: '$approvalType', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),
            Listing.aggregate([
                { $match: baseMatch },
                { $unwind: '$amenities' },
                { $match: { amenities: { $ne: null } } },
                { $group: { _id: '$amenities', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 },
            ]),
            Listing.aggregate([
                { $match: { district: { $ne: null }, priceLakhs: { $gt: 0 }, sizeSqft: { $gt: 0 } } },
                {
                    $group: {
                        _id: '$district',
                        count: { $sum: 1 },
                        avgPriceLakhs: { $avg: '$priceLakhs' },
                        avgAreaSqft: { $avg: '$sizeSqft' },
                    },
                },
                { $sort: { count: -1 } },
                { $limit: 8 },
            ]),
        ]);

        const topCities = topCitiesAgg.map(row => ({
            city: row._id,
            count: row.count,
            avgPriceLakhs: Math.round(row.avgPriceLakhs || 0),
        }));

        const priceStats = priceStatsAgg[0]
            ? {
                min: Math.round(priceStatsAgg[0].min || 0),
                max: Math.round(priceStatsAgg[0].max || 0),
                avg: Math.round(priceStatsAgg[0].avg || 0),
            }
            : { min: 0, max: 0, avg: 0 };

        const areaStats = areaStatsAgg[0]
            ? {
                min: Math.round(areaStatsAgg[0].min || 0),
                max: Math.round(areaStatsAgg[0].max || 0),
                avg: Math.round(areaStatsAgg[0].avg || 0),
            }
            : { min: 0, max: 0, avg: 0 };

        const mostCommonCity = topCityAgg[0]?._id || 'N/A';
        const averagePrice = priceStats.avg;
        const averageAreaSize = areaStats.avg;
        const highestPricePlot = highestPriceAgg[0] || null;
        const approvalDistribution = Object.values(
            approvalAgg.reduce((acc, row) => {
                const label = normalizeApprovalType(row._id);
                if (!label) return acc;
                if (!acc[label]) {
                    acc[label] = { label, count: 0 };
                }
                acc[label].count += row.count || 0;
                return acc;
            }, {})
        );

        res.json({
            status: 'ok',
            activeDistrict: district || null,
            totalPlots,
            averagePrice,
            averageAreaSize,
            mostCommonCity,
            highestPricePlot,
            topCities,
            priceStats,
            areaStats,
            facingDistribution: facingAgg.map(row => ({ label: row._id, count: row.count })),
            approvalDistribution,
            featureInsights: featureAgg.map(row => ({ label: row._id, count: row.count })),
            districtComparison: districtComparisonAgg.map(row => ({
                district: row._id,
                count: row.count,
                avgPriceLakhs: Math.round(row.avgPriceLakhs || 0),
                avgAreaSqft: Math.round(row.avgAreaSqft || 0),
            })),
        });
    } catch (error) {
        console.error('Data intelligence error:', error);
        res.status(500).json({ message: 'Server error fetching data intelligence' });
    }
});

module.exports = router;
