const express = require('express');
const Contact = require('../models/Contact');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');

const router = express.Router();
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const REQUEST_TYPES = new Set(['general', 'callback', 'visit']);

// POST /api/contact — submit an inquiry
router.post('/', async (req, res) => {
    try {
        const { name, email, phone, message, plotId, requestType = 'general', preferredDate, preferredTime } = req.body;
        const normalizedEmail = String(email || '').trim().toLowerCase();
        const normalizedRequestType = String(requestType || 'general').trim().toLowerCase();
        const normalizedPreferredDate = String(preferredDate || '').trim();
        const normalizedPreferredTime = String(preferredTime || '').trim();

        if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Please enter a valid buyer email address' });
        }

        if (!REQUEST_TYPES.has(normalizedRequestType)) {
            return res.status(400).json({ message: 'Invalid request type' });
        }

        const buyer = await User.findOne({ email: normalizedEmail }).select('_id');
        if (!buyer) {
            return res.status(400).json({ message: 'Buyer email does not exist. Please use your registered email address.' });
        }

        const contact = await Contact.create({
            name,
            email: normalizedEmail,
            phone,
            message,
            requestType: normalizedRequestType,
            preferredDate: normalizedPreferredDate,
            preferredTime: normalizedPreferredTime,
            plotId,
        });

        res.status(201).json({
            message: normalizedRequestType === 'visit'
                ? 'Your site visit request has been submitted successfully.'
                : normalizedRequestType === 'callback'
                    ? 'Your callback request has been submitted successfully.'
                    : 'Your inquiry has been submitted successfully! We will get back to you soon.',
            contact,
        });
    } catch (error) {
        console.error('Contact error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(e => e.message);
            return res.status(400).json({ message: messages.join(', ') });
        }
        res.status(500).json({ message: 'Server error submitting inquiry' });
    }
});

// GET /api/contact — list all inquiries with pagination (admin only)
router.get('/', protect, admin, async (req, res) => {
    try {
        const { status, page, limit } = req.query;
        const filter = {};

        if (status) filter.status = status;

        const result = await paginate(Contact, filter, { page, limit });
        res.json(result);
    } catch (error) {
        console.error('Fetch contacts error:', error);
        res.status(500).json({ message: 'Server error fetching inquiries' });
    }
});

// GET /api/contact/:id — get single inquiry (admin only)
router.get('/:id', protect, admin, async (req, res) => {
    try {
        const contact = await Contact.findById(req.params.id);

        if (!contact) {
            return res.status(404).json({ message: 'Inquiry not found' });
        }

        res.json(contact);
    } catch (error) {
        console.error('Fetch contact error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid inquiry ID' });
        }
        res.status(500).json({ message: 'Server error fetching inquiry' });
    }
});

// PUT /api/contact/:id/status — update inquiry status (admin only)
router.put('/:id/status', protect, admin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!['new', 'read', 'responded'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be new, read, or responded' });
        }

        const contact = await Contact.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!contact) {
            return res.status(404).json({ message: 'Inquiry not found' });
        }

        res.json(contact);
    } catch (error) {
        console.error('Update contact status error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid inquiry ID' });
        }
        res.status(500).json({ message: 'Server error updating inquiry status' });
    }
});

// DELETE /api/contact/:id — delete inquiry (admin only)
router.delete('/:id', protect, admin, async (req, res) => {
    try {
        const contact = await Contact.findByIdAndDelete(req.params.id);

        if (!contact) {
            return res.status(404).json({ message: 'Inquiry not found' });
        }

        res.json({ message: 'Inquiry deleted successfully' });
    } catch (error) {
        console.error('Delete contact error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid inquiry ID' });
        }
        res.status(500).json({ message: 'Server error deleting inquiry' });
    }
});

module.exports = router;
