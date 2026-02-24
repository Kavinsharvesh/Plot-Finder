// Validation middleware for request data

const validateRegister = (req, res, next) => {
    const { name, email, password } = req.body;

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: 'Name is required' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ message: 'Valid email is required' });
    }

    if (!password || password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    next();
};

const validateLogin = (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ message: 'Valid email is required' });
    }

    if (!password) {
        return res.status(400).json({ message: 'Password is required' });
    }

    next();
};

const validatePlot = (req, res, next) => {
    const { locationId, name, coords, district, region } = req.body;

    if (!locationId || locationId.trim().length === 0) {
        return res.status(400).json({ message: 'Location ID is required' });
    }

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: 'Location name is required' });
    }

    if (!coords || !Array.isArray(coords) || coords.length !== 2) {
        return res.status(400).json({ message: 'Valid coordinates [longitude, latitude] are required' });
    }

    if (!district || district.trim().length === 0) {
        return res.status(400).json({ message: 'District is required' });
    }

    if (!region || region.trim().length === 0) {
        return res.status(400).json({ message: 'Region is required' });
    }

    next();
};

const validateListing = (req, res, next) => {
    const { title, location, district, plotType, size, price } = req.body;

    if (!title || title.trim().length === 0) {
        return res.status(400).json({ message: 'Title is required' });
    }

    if (!location || location.trim().length === 0) {
        return res.status(400).json({ message: 'Location is required' });
    }

    if (!district || district.trim().length === 0) {
        return res.status(400).json({ message: 'District is required' });
    }

    if (!plotType || !['residential', 'commercial', 'agricultural', 'industrial'].includes(plotType)) {
        return res.status(400).json({ message: 'Valid plot type is required (residential, commercial, agricultural, industrial)' });
    }

    if (!size || size.trim().length === 0) {
        return res.status(400).json({ message: 'Plot size is required' });
    }

    if (!price || price.trim().length === 0) {
        return res.status(400).json({ message: 'Price is required' });
    }

    next();
};

const validateContact = (req, res, next) => {
    const { name, email, message } = req.body;

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: 'Name is required' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ message: 'Valid email is required' });
    }

    if (!message || message.trim().length === 0) {
        return res.status(400).json({ message: 'Message is required' });
    }

    next();
};

const validateUpdateProfile = (req, res, next) => {
    const { name, email } = req.body;

    if (name !== undefined && name.trim().length === 0) {
        return res.status(400).json({ message: 'Name cannot be empty' });
    }

    if (email !== undefined && !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ message: 'Valid email is required' });
    }

    next();
};

const validateChangePassword = (req, res, next) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required' });
    }

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    next();
};

module.exports = {
    validateRegister,
    validateLogin,
    validatePlot,
    validateListing,
    validateContact,
    validateUpdateProfile,
    validateChangePassword,
};

