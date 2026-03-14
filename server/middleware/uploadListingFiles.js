const multer = require('multer');
const path = require('path');
const fs = require('fs');

const listingUploadDir = path.join(__dirname, '..', 'uploads', 'listings');
if (!fs.existsSync(listingUploadDir)) {
    fs.mkdirSync(listingUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, listingUploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const safeField = (file.fieldname || 'file').replace(/[^a-z0-9_-]/gi, '');
        cb(null, `${Date.now()}-${safeField}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'coverPhoto' || file.fieldname === 'photos') {
        const isImage = /^image\/(jpeg|jpg|png|webp)$/i.test(file.mimetype);
        if (!isImage) return cb(new Error('Only JPG, PNG, and WEBP images are allowed for listing photos'));
    }

    if (file.fieldname === 'approvalDocument') {
        if (file.mimetype !== 'application/pdf') {
            return cb(new Error('Approval document must be a PDF'));
        }
    }

    cb(null, true);
};

const uploadListingFiles = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 12,
    },
});

module.exports = uploadListingFiles;
