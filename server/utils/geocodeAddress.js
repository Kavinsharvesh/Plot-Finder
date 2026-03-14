const MAPBOX_TOKEN = process.env.VITE_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN || '';

const normalize = (value) =>
    String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const containsToken = (haystack, needle) => {
    const normalizedNeedle = normalize(needle);
    if (!normalizedNeedle) return true;
    return normalize(haystack).includes(normalizedNeedle);
};

const buildAddress = ({ location, locality, district, landmark, postalCode }) =>
    [location, landmark, locality, district, postalCode, 'Tamil Nadu', 'India']
        .map((value) => String(value || '').trim())
        .filter(Boolean)
        .join(', ');

const geocodeAddress = async ({ location, locality, district, landmark, postalCode }) => {
    if (!MAPBOX_TOKEN) return null;

    const query = buildAddress({ location, locality, district, landmark, postalCode });
    if (!query) return null;

    try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?limit=1&access_token=${MAPBOX_TOKEN}`;
        const response = await fetch(url);
        if (!response.ok) return null;

        const data = await response.json();
        const feature = Array.isArray(data?.features) ? data.features[0] : null;
        if (!feature?.center || feature.center.length < 2) return null;

        const placeName = feature.place_name || query;
        if (!containsToken(placeName, district) || !containsToken(placeName, locality)) {
            return null;
        }

        return {
            longitude: Number(feature.center[0]),
            latitude: Number(feature.center[1]),
            placeName,
        };
    } catch (error) {
        console.error('Map geocoding failed:', error.message);
        return null;
    }
};

module.exports = geocodeAddress;
