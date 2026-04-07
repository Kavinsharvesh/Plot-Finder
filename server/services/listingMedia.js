const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LISTING_UPLOAD_PREFIX = '/uploads/listings/';
const LOCAL_LISTING_UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'listings');
const DEFAULT_LISTING_MEDIA_FOLDER = 'plotsfinder/listings';

const normalizeUrl = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim();
};

const uniqueUrls = (values = []) => {
    const seen = new Set();
    const urls = [];

    for (const value of values) {
        const url = normalizeUrl(value);
        if (!url || seen.has(url)) continue;
        seen.add(url);
        urls.push(url);
    }

    return urls;
};

const mergeListingPhotoUrls = (coverUrl, photoUrls = [], imageUrls = []) => {
    const normalizedCover = normalizeUrl(coverUrl);
    const merged = uniqueUrls([normalizedCover, ...photoUrls, ...imageUrls]);
    if (!normalizedCover) return merged;
    return [normalizedCover, ...merged.filter((url) => url !== normalizedCover)];
};

const sanitizeSegment = (value, fallback = 'asset') => {
    const sanitized = String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    return sanitized || fallback;
};

const getCloudinaryConfig = () => ({
    cloudName: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: String(process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
    folder: String(process.env.CLOUDINARY_LISTINGS_FOLDER || DEFAULT_LISTING_MEDIA_FOLDER)
        .trim()
        .replace(/^\/+|\/+$/g, ''),
});

const isListingMediaConfigured = () => {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    return Boolean(cloudName && apiKey && apiSecret);
};

const ensureListingMediaConfigured = () => {
    if (isListingMediaConfigured()) return;

    const error = new Error(
        'Listing media cloud storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.'
    );
    error.statusCode = 500;
    throw error;
};

const signCloudinaryParams = (params, apiSecret) => {
    const payload = Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, value]) => `${key}=${value}`)
        .join('&');

    return crypto.createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
};

const inferResourceType = ({ field, mimeType, originalName }) => {
    const normalizedMime = String(mimeType || '').toLowerCase();
    const extension = path.extname(originalName || '').toLowerCase();

    if (field === 'approvalDocument' || normalizedMime === 'application/pdf' || extension === '.pdf') {
        return 'raw';
    }

    return 'image';
};

const guessMimeTypeFromFilename = (filename) => {
    const extension = path.extname(filename || '').toLowerCase();
    if (extension === '.png') return 'image/png';
    if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg';
    if (extension === '.webp') return 'image/webp';
    if (extension === '.pdf') return 'application/pdf';
    return 'application/octet-stream';
};

const buildPublicId = ({ field, listingId, originalName, order = 0 }) => {
    const baseId = sanitizeSegment(listingId || crypto.randomUUID());
    const fieldSegment = sanitizeSegment(field, 'file');
    const fileSegment = sanitizeSegment(path.parse(originalName || '').name, 'upload');
    const orderSegment = String(order).padStart(2, '0');
    const timeSegment = Date.now();

    return `${baseId}-${fieldSegment}-${orderSegment}-${fileSegment}-${timeSegment}`;
};

const uploadBufferToCloudinary = async ({
    buffer,
    originalName,
    mimeType,
    field,
    listingId,
    order = 0,
}) => {
    ensureListingMediaConfigured();

    if (!buffer || !Buffer.isBuffer(buffer)) {
        throw new Error('Listing upload buffer is missing');
    }

    const { cloudName, apiKey, apiSecret, folder } = getCloudinaryConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = buildPublicId({ field, listingId, originalName, order });
    const resourceType = inferResourceType({ field, mimeType, originalName });
    const signature = signCloudinaryParams(
        {
            folder,
            public_id: publicId,
            timestamp,
        },
        apiSecret
    );

    const formData = new FormData();
    formData.append(
        'file',
        new Blob([buffer], { type: mimeType || guessMimeTypeFromFilename(originalName) }),
        originalName || `${field}-${Date.now()}`
    );
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('public_id', publicId);
    formData.append('signature', signature);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        {
            method: 'POST',
            body: formData,
        }
    );

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.secure_url) {
        throw new Error(payload?.error?.message || 'Cloud upload failed for listing asset');
    }

    return {
        field,
        url: payload.secure_url,
        publicId: payload.public_id || '',
        resourceType: payload.resource_type || resourceType,
        originalName: originalName || '',
        mimeType: mimeType || guessMimeTypeFromFilename(originalName),
        bytes: typeof payload.bytes === 'number' ? payload.bytes : undefined,
        format: payload.format || '',
        uploadedAt: new Date(),
    };
};

const uploadIncomingListingFile = async (file, options = {}) => {
    if (!file?.buffer) {
        throw new Error('Incoming listing file is missing');
    }

    return uploadBufferToCloudinary({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        ...options,
    });
};

const uploadLocalListingFile = async (filePath, options = {}) => {
    const buffer = await fs.promises.readFile(filePath);
    const originalName = options.originalName || path.basename(filePath);
    const mimeType = options.mimeType || guessMimeTypeFromFilename(originalName);

    return uploadBufferToCloudinary({
        buffer,
        originalName,
        mimeType,
        ...options,
    });
};

const destroyListingAsset = async (asset) => {
    if (!asset?.publicId || !isListingMediaConfigured()) {
        return false;
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    const resourceType = asset.resourceType || 'image';
    const timestamp = Math.floor(Date.now() / 1000);
    const invalidate = 'true';
    const signature = signCloudinaryParams(
        {
            invalidate,
            public_id: asset.publicId,
            timestamp,
        },
        apiSecret
    );

    const body = new URLSearchParams({
        api_key: apiKey,
        invalidate,
        public_id: asset.publicId,
        signature,
        timestamp: String(timestamp),
    });

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: body.toString(),
        }
    );

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(payload?.error?.message || `Failed to delete cloud asset ${asset.publicId}`);
    }

    return payload?.result === 'ok' || payload?.result === 'not found';
};

const destroyListingAssets = async (assets = []) => {
    for (const asset of assets) {
        try {
            await destroyListingAsset(asset);
        } catch (error) {
            console.error(`Listing media cleanup failed for ${asset?.publicId || asset?.url || 'unknown asset'}:`, error.message);
        }
    }
};

const normalizeMediaAsset = (asset) => {
    if (!asset || typeof asset !== 'object') return null;

    const url = normalizeUrl(asset.url);
    if (!url) return null;

    return {
        field: asset.field === 'approvalDocument' ? 'approvalDocument' : asset.field === 'coverPhoto' ? 'coverPhoto' : 'galleryPhoto',
        url,
        publicId: String(asset.publicId || '').trim(),
        resourceType: String(asset.resourceType || (asset.field === 'approvalDocument' ? 'raw' : 'image')).trim() || 'image',
        originalName: String(asset.originalName || '').trim(),
        mimeType: String(asset.mimeType || '').trim(),
        bytes: typeof asset.bytes === 'number' ? asset.bytes : undefined,
        format: String(asset.format || '').trim(),
        uploadedAt: asset.uploadedAt ? new Date(asset.uploadedAt) : undefined,
    };
};

const normalizeListingMediaRecord = (record = {}) => {
    const normalizedAssets = [];
    const seenAssets = new Set();

    for (const asset of Array.isArray(record.mediaAssets) ? record.mediaAssets : []) {
        const normalizedAsset = normalizeMediaAsset(asset);
        if (!normalizedAsset) continue;

        const assetKey = normalizedAsset.publicId || `${normalizedAsset.field}:${normalizedAsset.url}`;
        if (seenAssets.has(assetKey)) continue;
        seenAssets.add(assetKey);
        normalizedAssets.push(normalizedAsset);
    }

    const coverAsset = normalizedAssets.find((asset) => asset.field === 'coverPhoto');
    const galleryAssets = normalizedAssets.filter((asset) => asset.field === 'galleryPhoto');
    const approvalAsset = normalizedAssets.find((asset) => asset.field === 'approvalDocument');

    const imageUrl = normalizeUrl(record.imageUrl) || coverAsset?.url || '';
    const photos = mergeListingPhotoUrls(
        imageUrl,
        Array.isArray(record.photos) ? record.photos : [],
        Array.isArray(record.images) ? record.images : []
    );
    const approvalDocumentUrl = normalizeUrl(record.approvalDocumentUrl) || approvalAsset?.url || '';

    return {
        ...record,
        imageUrl: imageUrl || photos[0] || '',
        photos,
        images: photos,
        approvalDocumentUrl,
        mediaAssets: normalizedAssets,
    };
};

const buildListingMediaPayload = (assets = []) => {
    const normalizedAssets = normalizeListingMediaRecord({ mediaAssets: assets });
    const imageUrl = normalizedAssets.mediaAssets.find((asset) => asset.field === 'coverPhoto')?.url || '';
    const photos = mergeListingPhotoUrls(
        imageUrl,
        normalizedAssets.mediaAssets
            .filter((asset) => asset.field === 'galleryPhoto')
            .map((asset) => asset.url),
        []
    );
    const approvalDocumentUrl = normalizedAssets.mediaAssets.find((asset) => asset.field === 'approvalDocument')?.url || '';

    return {
        imageUrl: imageUrl || photos[0] || '',
        photos,
        images: photos,
        approvalDocumentUrl,
        mediaAssets: normalizedAssets.mediaAssets,
    };
};

const isLocalListingUploadUrl = (value) => normalizeUrl(value).startsWith(LISTING_UPLOAD_PREFIX);

const getLocalListingUploadFilename = (value) => {
    if (!isLocalListingUploadUrl(value)) return '';

    const relativePath = normalizeUrl(value)
        .slice(LISTING_UPLOAD_PREFIX.length)
        .split('?')[0];

    return relativePath ? path.basename(relativePath) : '';
};

const getLocalListingUploadPath = (value) => {
    const filename = getLocalListingUploadFilename(value);
    return filename ? path.join(LOCAL_LISTING_UPLOAD_DIR, filename) : '';
};

const deleteLocalListingFile = async (filePath) => {
    if (!filePath) return false;

    try {
        await fs.promises.unlink(filePath);
        return true;
    } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
    }
};

module.exports = {
    LOCAL_LISTING_UPLOAD_DIR,
    LISTING_UPLOAD_PREFIX,
    buildListingMediaPayload,
    deleteLocalListingFile,
    destroyListingAssets,
    ensureListingMediaConfigured,
    getLocalListingUploadFilename,
    getLocalListingUploadPath,
    isListingMediaConfigured,
    isLocalListingUploadUrl,
    mergeListingPhotoUrls,
    normalizeListingMediaRecord,
    uploadIncomingListingFile,
    uploadLocalListingFile,
};
