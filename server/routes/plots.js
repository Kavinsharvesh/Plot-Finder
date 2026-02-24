const express = require('express');
const Plot = require('../models/Plot');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');

const router = express.Router();

// GET /api/plots/search — advanced search with multiple filters
router.get('/search', async (req, res) => {
    try {
        const { region, district, status, minPrice, maxPrice, minArea, maxArea } = req.query;
        const filter = {};

        if (region) filter.region = region.toLowerCase();
        if (district) filter.district = { $regex: district, $options: 'i' };
        
        // Filter by plot status (available, sold, reserved)
        if (status) {
            filter['plots.status'] = status;
        }

        // Filter by price range (if price is stored in plots)
        if (minPrice || maxPrice) {
            filter['plots.price'] = {};
            if (minPrice) filter['plots.price'].$gte = minPrice;
            if (maxPrice) filter['plots.price'].$lte = maxPrice;
        }

        // Filter by area range
        if (minArea || maxArea) {
            filter['plots.sqft'] = {};
            if (minArea) filter['plots.sqft'].$gte = parseFloat(minArea);
            if (maxArea) filter['plots.sqft'].$lte = parseFloat(maxArea);
        }

        const plots = await Plot.find(filter);
        res.json(plots);
    } catch (error) {
        console.error('Search plots error:', error);
        res.status(500).json({ message: 'Server error searching plots' });
    }
});

// GET /api/plots — list all plots with optional region filter and pagination
router.get('/', async (req, res) => {
    try {
        const { region, district, page, limit } = req.query;
        const filter = {};

        if (region) filter.region = region.toLowerCase();
        if (district) filter.district = { $regex: district, $options: 'i' };

        const result = await paginate(Plot, filter, { page, limit });
        res.json(result);
    } catch (error) {
        console.error('Fetch plots error:', error);
        res.status(500).json({ message: 'Server error fetching plots' });
    }
});

// POST /api/plots — create new plot (admin only)
router.post('/', protect, admin, async (req, res) => {
    try {
        const plotData = req.body;
        const plot = await Plot.create(plotData);
        res.status(201).json(plot);
    } catch (error) {
        console.error('Create plot error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Plot location with this locationId already exists' });
        }
        res.status(500).json({ message: 'Server error creating plot' });
    }
});

// GET /api/plots/:id — get single plot by ID
router.get('/:id', async (req, res) => {
    try {
        const plot = await Plot.findById(req.params.id);
        if (!plot) {
            return res.status(404).json({ message: 'Plot not found' });
        }
        res.json(plot);
    } catch (error) {
        console.error('Fetch plot error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid plot ID' });
        }
        res.status(500).json({ message: 'Server error fetching plot' });
    }
});

// PUT /api/plots/:id — update plot (admin only)
router.put('/:id', protect, admin, async (req, res) => {
    try {
        const plot = await Plot.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!plot) {
            return res.status(404).json({ message: 'Plot not found' });
        }

        res.json(plot);
    } catch (error) {
        console.error('Update plot error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid plot ID' });
        }
        res.status(500).json({ message: 'Server error updating plot' });
    }
});

// DELETE /api/plots/:id — delete plot (admin only)
router.delete('/:id', protect, admin, async (req, res) => {
    try {
        const plot = await Plot.findByIdAndDelete(req.params.id);

        if (!plot) {
            return res.status(404).json({ message: 'Plot not found' });
        }

        res.json({ message: 'Plot deleted successfully' });
    } catch (error) {
        console.error('Delete plot error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid plot ID' });
        }
        res.status(500).json({ message: 'Server error deleting plot' });
    }
});

module.exports = router;
