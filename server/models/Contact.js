const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        trim: true,
    },
    phone: {
        type: String,
        trim: true,
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
    },
    plotId: {
        type: String,
    },
    status: {
        type: String,
        enum: ['new', 'read', 'responded'],
        default: 'new',
    },
}, {
    timestamps: true,
});

// Indexes
contactSchema.index({ status: 1 });
contactSchema.index({ createdAt: -1 });
contactSchema.index({ plotId: 1 });

module.exports = mongoose.model('Contact', contactSchema);
