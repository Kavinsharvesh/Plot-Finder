const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const Listing = require('../models/Listing');
const {
    LOCAL_LISTING_UPLOAD_DIR,
    buildListingMediaPayload,
    deleteLocalListingFile,
    destroyListingAssets,
    ensureListingMediaConfigured,
    getLocalListingUploadFilename,
    getLocalListingUploadPath,
    isLocalListingUploadUrl,
    normalizeListingMediaRecord,
    uploadLocalListingFile,
} = require('../services/listingMedia');

const buildAssetRecord = (url, field, existingAsset) => ({
    field,
    url,
    publicId: String(existingAsset?.publicId || '').trim(),
    resourceType: String(existingAsset?.resourceType || (field === 'approvalDocument' ? 'raw' : 'image')).trim() || 'image',
    originalName: String(existingAsset?.originalName || '').trim(),
    mimeType: String(existingAsset?.mimeType || '').trim(),
    bytes: typeof existingAsset?.bytes === 'number' ? existingAsset.bytes : undefined,
    format: String(existingAsset?.format || '').trim(),
    uploadedAt: existingAsset?.uploadedAt || new Date(),
});

const resolveListingAsset = async ({
    url,
    field,
    listingId,
    order,
    assetByUrl,
    uploadedAssets,
    migratedLocalFiles,
    summary,
}) => {
    const normalizedUrl = typeof url === 'string' ? url.trim() : '';
    if (!normalizedUrl) return null;

    const existingAsset = assetByUrl.get(normalizedUrl);
    if (!isLocalListingUploadUrl(normalizedUrl)) {
        summary.remoteKept += 1;
        return buildAssetRecord(normalizedUrl, field, existingAsset);
    }

    const localPath = getLocalListingUploadPath(normalizedUrl);
    if (!localPath || !fs.existsSync(localPath)) {
        summary.localMissing += 1;
        console.warn(`Skipping missing local listing asset for ${listingId}: ${normalizedUrl}`);
        return null;
    }

    const uploadedAsset = await uploadLocalListingFile(localPath, {
        field,
        listingId,
        order,
        originalName: existingAsset?.originalName || path.basename(localPath),
        mimeType: existingAsset?.mimeType,
    });

    uploadedAssets.push(uploadedAsset);
    migratedLocalFiles.add(localPath);
    summary.uploaded += 1;
    return uploadedAsset;
};

const collectReferencedLocalFilenames = async () => {
    const listings = await Listing.find({}, 'imageUrl photos images approvalDocumentUrl').lean();
    const referenced = new Set();

    for (const listing of listings) {
        const urls = [
            listing.imageUrl,
            ...(Array.isArray(listing.photos) ? listing.photos : []),
            ...(Array.isArray(listing.images) ? listing.images : []),
            listing.approvalDocumentUrl,
        ];

        for (const url of urls) {
            if (!isLocalListingUploadUrl(url)) continue;
            const filename = getLocalListingUploadFilename(url);
            if (filename) referenced.add(filename);
        }
    }

    return referenced;
};

const main = async () => {
    ensureListingMediaConfigured();

    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing in server/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const summary = {
        listingsScanned: 0,
        listingsUpdated: 0,
        uploaded: 0,
        remoteKept: 0,
        localMissing: 0,
        localFilesDeleted: 0,
        orphanFilesDeleted: 0,
        failures: 0,
    };

    try {
        const listings = await Listing.find({}).sort({ createdAt: 1 });
        console.log(`Scanning ${listings.length} listings for local media`);

        for (const listing of listings) {
            summary.listingsScanned += 1;

            const uploadedAssets = [];
            const migratedLocalFiles = new Set();

            try {
                const normalized = normalizeListingMediaRecord(listing.toObject());
                const assetByUrl = new Map(
                    (normalized.mediaAssets || []).map((asset) => [asset.url, asset])
                );
                const galleryUrls = (normalized.photos || []).filter((url) => url && url !== normalized.imageUrl);
                const nextAssets = [];

                const coverAsset = await resolveListingAsset({
                    url: normalized.imageUrl,
                    field: 'coverPhoto',
                    listingId: listing._id.toString(),
                    order: 0,
                    assetByUrl,
                    uploadedAssets,
                    migratedLocalFiles,
                    summary,
                });
                if (coverAsset) nextAssets.push(coverAsset);

                for (const [index, url] of galleryUrls.entries()) {
                    const galleryAsset = await resolveListingAsset({
                        url,
                        field: 'galleryPhoto',
                        listingId: listing._id.toString(),
                        order: index + 1,
                        assetByUrl,
                        uploadedAssets,
                        migratedLocalFiles,
                        summary,
                    });
                    if (galleryAsset) nextAssets.push(galleryAsset);
                }

                const approvalAsset = await resolveListingAsset({
                    url: normalized.approvalDocumentUrl,
                    field: 'approvalDocument',
                    listingId: listing._id.toString(),
                    order: 0,
                    assetByUrl,
                    uploadedAssets,
                    migratedLocalFiles,
                    summary,
                });
                if (approvalAsset) nextAssets.push(approvalAsset);

                const nextPayload = buildListingMediaPayload(nextAssets);
                const previousSnapshot = JSON.stringify({
                    imageUrl: normalized.imageUrl || '',
                    photos: normalized.photos || [],
                    images: normalized.images || [],
                    approvalDocumentUrl: normalized.approvalDocumentUrl || '',
                    mediaAssets: normalized.mediaAssets || [],
                });
                const nextSnapshot = JSON.stringify(nextPayload);

                if (previousSnapshot !== nextSnapshot) {
                    listing.imageUrl = nextPayload.imageUrl;
                    listing.photos = nextPayload.photos;
                    listing.images = nextPayload.images;
                    listing.approvalDocumentUrl = nextPayload.approvalDocumentUrl;
                    listing.mediaAssets = nextPayload.mediaAssets;
                    await listing.save();
                    summary.listingsUpdated += 1;
                    console.log(`Updated listing ${listing._id} media references`);
                }

                for (const filePath of migratedLocalFiles) {
                    if (await deleteLocalListingFile(filePath)) {
                        summary.localFilesDeleted += 1;
                    }
                }
            } catch (error) {
                summary.failures += 1;
                await destroyListingAssets(uploadedAssets);
                console.error(`Failed to migrate media for listing ${listing._id}:`, error.message);
            }
        }

        if (fs.existsSync(LOCAL_LISTING_UPLOAD_DIR)) {
            const referencedLocalFiles = await collectReferencedLocalFilenames();
            const localFiles = await fs.promises.readdir(LOCAL_LISTING_UPLOAD_DIR, { withFileTypes: true });

            for (const entry of localFiles) {
                if (!entry.isFile()) continue;
                if (referencedLocalFiles.has(entry.name)) continue;

                const filePath = path.join(LOCAL_LISTING_UPLOAD_DIR, entry.name);
                if (await deleteLocalListingFile(filePath)) {
                    summary.orphanFilesDeleted += 1;
                }
            }
        }
    } finally {
        await mongoose.disconnect();
    }

    console.log('Migration summary:');
    console.log(JSON.stringify(summary, null, 2));
};

main().catch((error) => {
    console.error('Listing media migration failed:', error.message);
    process.exitCode = 1;
});
