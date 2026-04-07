const multer = require('multer');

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
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 12,
    },
});

module.exports = uploadListingFiles;
