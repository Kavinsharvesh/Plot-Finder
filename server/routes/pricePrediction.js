const express = require('express');
const axios = require('axios');
const router = express.Router();

const ML_SERVER_URL = process.env.ML_SERVER_URL || 'http://localhost:5002';
const mlTarget = (() => {
    try {
        const url = new URL(ML_SERVER_URL);
        return {
            url: ML_SERVER_URL,
            port: url.port || (url.protocol === 'https:' ? '443' : '80'),
        };
    } catch {
        return {
            url: ML_SERVER_URL,
            port: '5002',
        };
    }
})();

// Check health of ML server
router.get('/health', async (req, res) => {
    try {
        const response = await axios.get(`${ML_SERVER_URL}/health`);
        res.json(response.data);
    } catch (error) {
        res.status(503).json({ 
            status: 'error', 
            message: `ML Service is currently unavailable. Ensure the Python server is running on port ${mlTarget.port}.`,
            targetUrl: mlTarget.url,
            targetPort: mlTarget.port,
        });
    }
});

// Get prediction
router.post('/predict', async (req, res) => {
    try {
        const response = await axios.post(`${ML_SERVER_URL}/predict`, req.body);
        res.json(response.data);
    } catch (error) {
        if (error.response) {
            return res.status(error.response.status).json(error.response.data);
        }
        res.status(503).json({ 
            status: 'error', 
            message: 'Failed to connect to ML Prediction Service.'
        });
    }
});

// Trigger training
router.post('/train', async (req, res) => {
    try {
        const response = await axios.post(`${ML_SERVER_URL}/train`);
        res.json(response.data);
    } catch (error) {
        if (error.response) {
            return res.status(error.response.status).json(error.response.data);
        }
        res.status(503).json({ 
            status: 'error', 
            message: 'Failed to trigger training on ML Service.'
        });
    }
});

module.exports = router;
