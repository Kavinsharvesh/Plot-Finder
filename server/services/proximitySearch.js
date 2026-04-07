const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';
const OVERPASS_TIMEOUT_MS = 4500;
const PROXIMITY_CACHE_TTL_MS = 10 * 60 * 1000;
const proximityCache = new Map();

const CATEGORY_CONFIG = {
    school: {
        label: 'Schools',
        color: '#2563eb',
        query: ['node["amenity"="school"]', 'way["amenity"="school"]', 'relation["amenity"="school"]'],
    },
    hospital: {
        label: 'Hospitals',
        color: '#dc2626',
        query: ['node["amenity"="hospital"]', 'way["amenity"="hospital"]', 'relation["amenity"="hospital"]'],
    },
    railway_station: {
        label: 'Railway Stations',
        color: '#7c3aed',
        query: [
            'node["railway"~"station|halt"]',
            'way["railway"~"station|halt"]',
            'relation["railway"~"station|halt"]',
        ],
    },
    bus_stop: {
        label: 'Bus Stops',
        color: '#ea580c',
        query: [
            'node["highway"="bus_stop"]',
            'node["amenity"="bus_station"]',
            'way["amenity"="bus_station"]',
            'relation["amenity"="bus_station"]',
        ],
    },
    mall: {
        label: 'Malls',
        color: '#059669',
        query: ['node["shop"="mall"]', 'way["shop"="mall"]', 'relation["shop"="mall"]'],
    },
};

const toRadians = (value) => (value * Math.PI) / 180;

const distanceKmBetween = (lat1, lng1, lat2, lng2) => {
    const earthRadiusKm = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
};

const getElementCoordinates = (element) => {
    if (typeof element?.lat === 'number' && typeof element?.lon === 'number') {
        return { latitude: element.lat, longitude: element.lon };
    }
    if (typeof element?.center?.lat === 'number' && typeof element?.center?.lon === 'number') {
        return { latitude: element.center.lat, longitude: element.center.lon };
    }
    return null;
};

const buildAddress = (tags = {}) =>
    [tags['addr:full'], tags['addr:street'], tags['addr:suburb'], tags['addr:city'], tags['addr:postcode']]
        .filter(Boolean)
        .join(', ');

const buildCategoryQuery = (radiusMeters, latitude, longitude) =>
    Object.values(CATEGORY_CONFIG)
        .flatMap((config) => config.query.map((statement) => `${statement}(around:${radiusMeters},${latitude},${longitude});`))
        .join('\n');

const inferCategory = (tags = {}) => {
    if (tags.amenity === 'school') return 'school';
    if (tags.amenity === 'hospital') return 'hospital';
    if (tags.shop === 'mall') return 'mall';
    if (tags.highway === 'bus_stop' || tags.amenity === 'bus_station') return 'bus_stop';
    if (tags.railway === 'station' || tags.railway === 'halt') return 'railway_station';
    return null;
};

const normalizePlace = (element, origin, radiusKm) => {
    const category = inferCategory(element?.tags);
    if (!category) return null;

    const coords = getElementCoordinates(element);
    if (!coords) return null;

    const distanceKm = distanceKmBetween(origin.latitude, origin.longitude, coords.latitude, coords.longitude);
    if (distanceKm > radiusKm) return null;

    const tags = element.tags || {};
    const name = tags.name || CATEGORY_CONFIG[category].label.slice(0, -1);
    const address = buildAddress(tags);

    return {
        id: `${category}-${element.type}-${element.id}`,
        name,
        category,
        categoryLabel: CATEGORY_CONFIG[category].label,
        color: CATEGORY_CONFIG[category].color,
        latitude: coords.latitude,
        longitude: coords.longitude,
        distanceKm: Number(distanceKm.toFixed(2)),
        address,
    };
};

const dedupePlaces = (places) => {
    const seen = new Set();
    return places.filter((place) => {
        const key = [
            place.category,
            place.name.toLowerCase(),
            place.latitude.toFixed(5),
            place.longitude.toFixed(5),
        ].join(':');

        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

const groupPlaces = (places) =>
    Object.entries(CATEGORY_CONFIG).map(([key, config]) => ({
        key,
        label: config.label,
        color: config.color,
        items: places.filter((place) => place.category === key),
    }));

const buildCacheKey = ({ latitude, longitude, radiusKm }) =>
    [latitude.toFixed(4), longitude.toFixed(4), Number(radiusKm).toFixed(2)].join(':');

const getCachedResult = (cacheKey) => {
    const cached = proximityCache.get(cacheKey);
    if (!cached) return null;
    if (Date.now() - cached.timestamp > PROXIMITY_CACHE_TTL_MS) {
        proximityCache.delete(cacheKey);
        return null;
    }
    return cached.data;
};

const setCachedResult = (cacheKey, data) => {
    proximityCache.set(cacheKey, {
        timestamp: Date.now(),
        data,
    });
};

const createEmptyProximityResult = (radiusKm, warning) => ({
    radiusKm,
    total: 0,
    groups: groupPlaces([]),
    places: [],
    warning,
});

const fetchNearbyPlaces = async ({ latitude, longitude, radiusKm = 5 }) => {
    const radiusMeters = Math.max(1, Math.round(radiusKm * 1000));
    const cacheKey = buildCacheKey({ latitude, longitude, radiusKm });
    const cached = getCachedResult(cacheKey);

    if (cached) {
        return {
            ...cached,
            cached: true,
        };
    }

    const query = `
        [out:json][timeout:25];
        (
            ${buildCategoryQuery(radiusMeters, latitude, longitude)}
        );
        out center tags;
    `;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);

    try {
        const response = await fetch(OVERPASS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: query,
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`Overpass request failed with status ${response.status}`);
        }

        const data = await response.json();
        const rawPlaces = Array.isArray(data?.elements) ? data.elements : [];
        const origin = { latitude, longitude };
        const places = dedupePlaces(
            rawPlaces
                .map((element) => normalizePlace(element, origin, radiusKm))
                .filter(Boolean)
                .sort((a, b) => a.distanceKm - b.distanceKm)
        );

        const result = {
            radiusKm,
            total: places.length,
            groups: groupPlaces(places),
            places,
        };

        setCachedResult(cacheKey, result);

        return result;
    } catch (error) {
        const warning =
            error?.name === 'AbortError'
                ? 'Nearby places lookup timed out. Showing the plot without proximity data for now.'
                : 'Nearby places are temporarily unavailable. Please try again shortly.';
        console.warn('Proximity lookup fallback:', error?.message || error);

        const staleResult = proximityCache.get(cacheKey)?.data;
        if (staleResult) {
            return {
                ...staleResult,
                cached: true,
                warning: 'Showing recently cached nearby places while live lookup is unavailable.',
            };
        }

        return createEmptyProximityResult(radiusKm, warning);
    } finally {
        clearTimeout(timeout);
    }
};

module.exports = {
    CATEGORY_CONFIG,
    createEmptyProximityResult,
    fetchNearbyPlaces,
};
