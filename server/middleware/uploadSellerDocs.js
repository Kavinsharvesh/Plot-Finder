const multer = require('multer');
const path = require('path');
const fs = require('fs');

const sellerUploadDir = path.join(__dirname, '..', 'uploads', 'seller-docs');
if (!fs.existsSync(sellerUploadDir)) {
    fs.mkdirSync(sellerUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, sellerUploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const safeField = (file.fieldname || 'file').replace(/[^a-z0-9_-]/gi, '');
        cb(null, `${Date.now()}-${safeField}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

const fileFilter = (_req, file, cb) => {
    const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const docTypes = ['application/pdf', ...imageTypes];

    if (file.fieldname === 'sellerPhoto' && !imageTypes.includes(file.mimetype)) {
        return cb(new Error('Seller photo must be JPG, PNG, or WEBP'));
    }

    if (file.fieldname === 'governmentId' && !docTypes.includes(file.mimetype)) {
        return cb(new Error('Government ID must be PDF, JPG, PNG, or WEBP'));
    }

    cb(null, true);
};

const uploadSellerDocs = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 8 * 1024 * 1024,
        files: 2,
    },
});

module.exports = uploadSellerDocs;
