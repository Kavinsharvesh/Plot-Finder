const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer')) {
        return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select('-password');

        if (!req.user) {
            return res.status(401).json({ message: 'Not authorized, user not found' });
        }

        if (!req.user.isActive) {
            return res.status(403).json({ message: 'Account has been deactivated' });
        }

        next();
    } catch (error) {
        console.error('Auth middleware error:', error.message);
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired, please login again' });
        }
        return res.status(401).json({ message: 'Not authorized, token failed' });
    }
};

const optionalProtect = async (req, _res, next) => {
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer')) {
        req.user = null;
        return next();
    }

    try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');

        if (!user || !user.isActive) {
            req.user = null;
            return next();
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error.message);
        req.user = null;
        next();
    }
};

const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as admin' });
    }
};

module.exports = { protect, optionalProtect, admin };
