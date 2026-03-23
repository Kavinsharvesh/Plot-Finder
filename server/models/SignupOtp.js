const mongoose = require('mongoose');

const signupOtpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    phone: {
        type: String,
        required: true,
        trim: true,
    },
    purpose: {
        type: String,
        default: 'signup',
        enum: ['signup'],
    },
    codeHash: {
        type: String,
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 0 },
    },
    verifiedAt: {
        type: Date,
        default: null,
    },
    attempts: {
        type: Number,
        default: 0,
    },
    delivery: {
        type: String,
        enum: ['sms', 'simulated'],
        default: 'simulated',
    },
}, {
    timestamps: true,
});

signupOtpSchema.index({ email: 1, phone: 1, purpose: 1 }, { unique: true });

module.exports = mongoose.model('SignupOtp', signupOtpSchema);
