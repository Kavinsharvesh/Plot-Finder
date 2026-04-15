// PlotsFinder API Service Layer
// All API calls to the Express backend go through here

const API_BASE = '/api';
const AUTH_TOKEN_KEY = 'plotsfinder_token';
const AUTH_USER_KEY = 'plotsfinder_user';

export interface StoredUser {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role?: string;
    avatar?: string;
    profileImage?: string;
}

export interface UserSpaceData {
    profile: StoredUser & { createdAt?: string; roleLabel?: string };
    buyer: {
        wishlist: any[];
        contactedPlots: any[];
        recentSearches: Array<{
            _id?: string;
            query: string;
            filters?: Record<string, unknown>;
            resultCount?: number;
            searchedAt: string;
        }>;
        contacts: any[];
        notifications: Array<{
            _id: string;
            title: string;
            message: string;
            type: string;
            link?: string;
            isRead: boolean;
            createdAt: string;
        }>;
        summary: {
            totalSavedPlots: number;
            totalContactedPlots: number;
            totalSentRequests: number;
            unreadNotifications: number;
        };
    };
    seller: {
        listings: any[];
        activeListings: any[];
        soldListings: any[];
        buyerRequests: any[];
        summary: {
            totalListings: number;
            activeListings: number;
            soldListings: number;
            totalViews: number;
            totalBuyerInterests: number;
        };
    };
}

const parseJsonResponse = async (res: Response) => {
    const text = await res.text();
    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
};

// ─── Auth Helpers ────────────────────────────────────────

export const getStoredToken = (): string | null => {
    return sessionStorage.getItem(AUTH_TOKEN_KEY)
        || sessionStorage.getItem("token");
};

export const getStoredUser = (): StoredUser | null => {
    const user = sessionStorage.getItem(AUTH_USER_KEY)
        || sessionStorage.getItem("user");
    if (!user) return null;
    try {
        return JSON.parse(user);
    } catch {
        return null;
    }
};

export const storeAuth = (data: { token: string } & StoredUser) => {
    const profileImage = data.profileImage || data.avatar || '';
    const userPayload = JSON.stringify({
        _id: data._id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role || 'user',
        avatar: profileImage,
        profileImage,
    });
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem("token");
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem("user");
    sessionStorage.setItem(AUTH_TOKEN_KEY, data.token);
    sessionStorage.setItem("token", data.token);
    sessionStorage.setItem(AUTH_USER_KEY, userPayload);
    sessionStorage.setItem("user", userPayload);
    window.dispatchEvent(new Event("plotsfinder-auth-change"));
};

export const clearAuth = () => {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem("token");
    sessionStorage.removeItem(AUTH_USER_KEY);
    sessionStorage.removeItem("user");
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem("token");
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("plotsfinder-auth-change"));
};

export const isAuthenticated = (): boolean => Boolean(getStoredToken());
export const isAdmin = (): boolean => getStoredUser()?.role === 'admin';
export const syncStoredProfileImage = (profileImage: string) => {
    const current = getStoredUser();
    const token = getStoredToken();
    if (!current || !token) return;
    storeAuth({
        ...current,
        token,
        avatar: profileImage,
        profileImage,
    });
};

const authHeaders = (json = true): HeadersInit => {
    const token = getStoredToken();
    if (json) {
        return token ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json' };
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const authHeadersNoContent = (): HeadersInit => {
    const token = getStoredToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
};

// ─── Auth API ────────────────────────────────────────────

export const registerUser = async (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    sellerIntent?: boolean;
}) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Registration failed (${res.status})`);
    if (!json) throw new Error('Registration API returned an empty response');
    storeAuth(json);
    return json;
};

export const checkSignupAvailability = async (data: { email: string; phone: string }) => {
    const res = await fetch(`${API_BASE}/auth/signup/check-availability`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Failed to check signup availability (${res.status})`);
    if (!json) throw new Error('Signup availability API returned an empty response');
    return json as {
        available: boolean;
        emailAvailable: boolean;
        phoneAvailable: boolean;
        message: string;
    };
};

export const checkSellerEligibility = async (data: { email: string; phone: string }) => {
    const searchParams = new URLSearchParams({
        email: data.email,
        phone: data.phone,
    });
    const res = await fetch(`${API_BASE}/seller-applications/check?${searchParams.toString()}`);
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Failed to check seller eligibility (${res.status})`);
    if (!json) throw new Error('Seller eligibility API returned an empty response');
    return json as {
        eligible: boolean;
        status: 'approved' | 'not_found' | 'not_seller' | 'inactive' | 'pending' | 'rejected';
        message?: string;
        reviewNote?: string;
    };
};

export const sendSignupOtp = async (data: { email: string; phone: string }) => {
    const res = await fetch(`${API_BASE}/auth/signup/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Failed to send OTP (${res.status})`);
    if (!json) throw new Error('Send OTP API returned an empty response');
    return json as {
        message: string;
        expiresInMinutes: number;
        delivery: 'sms' | 'simulated';
        debugOtp?: string;
    };
};

export const verifySignupOtp = async (data: { email: string; phone: string; otp: string }) => {
    const res = await fetch(`${API_BASE}/auth/signup/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Failed to verify OTP (${res.status})`);
    if (!json) throw new Error('Verify OTP API returned an empty response');
    return json as { verified: boolean; message: string };
};

export const loginUser = async (data: { email: string; password: string; sellerIntent?: boolean }) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || `Login failed (${res.status})`);
    if (!json) throw new Error('Login API returned an empty response');
    storeAuth(json);
    return json;
};

export const checkEmailExists = async (email: string) => {
    const searchParams = new URLSearchParams({ email });
    const res = await fetch(`${API_BASE}/auth/check-email-exists?${searchParams.toString()}`);
    const json = await parseJsonResponse(res);
    if (!res.ok) {
        const rawMessage = json?.message || `Failed to check email (${res.status})`;
        if (typeof rawMessage === 'string' && rawMessage.includes('Route /api/auth/check-email-exists')) {
            throw new Error('Email check service is unavailable. Restart the backend server and try again.');
        }
        throw new Error(rawMessage);
    }
    if (!json) throw new Error('Email check API returned an empty response');
    return json as {
        exists: boolean;
        message: string;
        user: { name?: string; email?: string; role?: string } | null;
    };
};

export const fetchProfile = async () => {
    const res = await fetch(`${API_BASE}/user/me`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch profile');
    return json.user || json;
};

export const fetchUserSpace = async (): Promise<UserSpaceData> => {
    const res = await fetch(`${API_BASE}/user/space`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch user space');
    return json;
};

export const trackRecentSearch = async (data: {
    query?: string;
    filters?: Record<string, unknown>;
    resultCount?: number;
}) => {
    const res = await fetch(`${API_BASE}/user/recent-searches`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || 'Failed to track recent search');
    return json;
};

export const markNotificationRead = async (notificationId: string) => {
    const res = await fetch(`${API_BASE}/user/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: authHeaders(),
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || 'Failed to update notification');
    return json;
};

export const updateProfile = async (data: { name?: string; email?: string; phone?: string; avatar?: string; profileImage?: string }) => {
    const res = await fetch(`${API_BASE}/user/me`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update profile');
    // Update stored user
    const current = getStoredUser();
    const updatedProfile = json.user || json;
    if (current) {
        const nextAvatar = updatedProfile.profileImage ?? updatedProfile.avatar ?? current.avatar ?? '';
        const nextProfileImage = updatedProfile.profileImage ?? updatedProfile.avatar ?? current.profileImage ?? '';
        storeAuth({
            ...current,
            ...updatedProfile,
            token: getStoredToken()!,
            avatar: nextAvatar,
            profileImage: nextProfileImage,
        });
    }
    return updatedProfile;
};

export const uploadProfileImage = async (file: File) => {
    const formData = new FormData();
    formData.append('profile', file);

    const res = await fetch(`${API_BASE}/user/upload-profile`, {
        method: 'POST',
        headers: authHeaders(false),
        body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to upload profile image');
    if (json.imageUrl) {
        syncStoredProfileImage(json.imageUrl);
    }
    return json as { success: boolean; imageUrl: string };
};

export const changePassword = async (data: { currentPassword: string; newPassword: string }) => {
    const res = await fetch(`${API_BASE}/auth/me/password`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to change password');
    return json;
};

// ─── Favorites API ───────────────────────────────────────

export const toggleFavorite = async (listingId: string) => {
    const res = await fetch(`${API_BASE}/auth/favorites/${listingId}`, {
        method: 'POST',
        headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to toggle favorite');
    return json;
};

export const fetchFavorites = async () => {
    const res = await fetch(`${API_BASE}/auth/favorites`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch favorites');
    return json;
};

// ─── Upload API ──────────────────────────────────────────

export const uploadImages = async (files: File[]): Promise<{ urls: string[] }> => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));

    const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: authHeadersNoContent(),
        body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to upload images');
    return json;
};

// ─── Properties API (Real-time scraped data) ─────────────

export interface Property {
    _id: string;
    zpid?: string;
    source: string;
    title: string;
    description?: string;
    propertyType: string;
    status: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    latitude?: number;
    longitude?: number;
    lotSize?: string;
    lotSizeSqft?: number;
    lotSizeAcres?: number;
    livingArea?: number;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    priceFormatted?: string;
    pricePerSqft?: number;
    imageUrl?: string;
    images?: string[];
    detailUrl?: string;
    daysOnMarket?: number;
    broker?: string;
    agent?: string;
    scrapedAt?: string;
}

export interface PropertiesResponse {
    properties: Property[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasMore: boolean;
    };
}

export interface PropertyStats {
    totalListings: number;
    forSale: number;
    citiesCovered: number;
    averagePrice: number;
}

export interface IntelligenceRecommendation {
    _id: string;
    title: string;
    location?: string;
    district?: string;
    locality?: string;
    price?: string;
    priceLakhs?: number;
    sizeSqft?: number;
    facing?: string;
    approvalType?: string;
    plotType?: string;
    imageUrl?: string;
    detailUrl?: string;
}

export interface CityStat {
    city: string;
    count: number;
    avgPriceLakhs: number;
}

export interface DataIntelligenceResponse {
    status: 'ok' | 'empty';
    message?: string;
    activeDistrict?: string | null;
    totalPlots?: number;
    averagePrice?: number;
    averageAreaSize?: number;
    mostCommonCity?: string;
    highestPricePlot?: IntelligenceRecommendation | null;
    topCities?: CityStat[];
    priceStats?: {
        min: number;
        max: number;
        avg: number;
    };
    areaStats?: {
        min: number;
        max: number;
        avg: number;
    };
    facingDistribution?: { label: string; count: number }[];
    approvalDistribution?: { label: string; count: number }[];
    featureInsights?: { label: string; count: number }[];
    districtComparison?: { district: string; count: number; avgPriceLakhs: number; avgAreaSqft: number }[];
}

export const fetchProperties = async (params: {
    city?: string;
    state?: string;
    propertyType?: string;
    status?: string;
    minPrice?: string;
    maxPrice?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
} = {}): Promise<PropertiesResponse> => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });

    const res = await fetch(`${API_BASE}/properties?${searchParams.toString()}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch properties');
    return json;
};

export const fetchFeaturedProperties = async (limit = 8): Promise<Property[]> => {
    const res = await fetch(`${API_BASE}/properties/featured?limit=${limit}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch featured properties');
    return json;
};

export const fetchPropertyStats = async (): Promise<PropertyStats> => {
    const res = await fetch(`${API_BASE}/properties/stats`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch stats');
    return json;
};

export const fetchDataIntelligence = async (params: { district?: string } = {}): Promise<DataIntelligenceResponse> => {
    const searchParams = new URLSearchParams();
    if (params.district) searchParams.set('district', params.district);
    const suffix = searchParams.toString() ? `?${searchParams.toString()}` : '';
    const res = await fetch(`${API_BASE}/data-intelligence${suffix}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch intelligence');
    return json;
};

export const fetchPropertyById = async (id: string): Promise<Property> => {
    const res = await fetch(`${API_BASE}/properties/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch property');
    return json;
};

// ─── Scrape API ──────────────────────────────────────────

export const triggerScrape = async (data: {
    location?: string;
    maxItems?: number;
    searchUrl?: string;
}) => {
    const res = await fetch(`${API_BASE}/scrape`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Scrape failed');
    return json;
};

export const fetchScrapeStatus = async () => {
    const res = await fetch(`${API_BASE}/scrape/status`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to check scrape status');
    return json;
};

// ─── Plots API (Legacy) ─────────────────────────────────

export const fetchPlots = async (region?: string) => {
    const params = region ? `?region=${region}` : '';
    const res = await fetch(`${API_BASE}/plots${params}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch plots');
    return json;
};

export interface LegacyPlotDetail {
    plotNo: number;
    sqft: number;
    cent: number;
    status: 'available' | 'sold' | 'reserved';
    price?: string;
}

export interface LegacyPlotLocation {
    _id: string;
    locationId: string;
    name: string;
    coords: [number, number];
    district: string;
    taluk?: string;
    village?: string;
    rsfNo?: string;
    region: string;
    totalArea?: {
        sqft?: number;
        cent?: number;
    };
    roadWidth?: string;
    commonPurpose?: {
        sqft?: number;
        cent?: number;
    };
    plots: LegacyPlotDetail[];
    createdAt?: string;
    updatedAt?: string;
}

export const fetchLegacyPlots = async (params: {
    region?: string;
    district?: string;
    page?: number;
    limit?: number;
} = {}): Promise<LegacyPlotLocation[]> => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });

    const suffix = searchParams.toString() ? `?${searchParams.toString()}` : '';
    const res = await fetch(`${API_BASE}/plots${suffix}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch legacy plots');
    if (Array.isArray(json?.data)) return json.data;
    return Array.isArray(json) ? json : [];
};

export const fetchLegacyPlotById = async (id: string): Promise<LegacyPlotLocation> => {
    const res = await fetch(`${API_BASE}/plots/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch legacy plot');
    return json;
};

export interface TNPlotApiItem {
    _id?: string;
    city: string;
    area: string;
    price: number;
    area_sqft: number;
    lat: number;
    lng: number;
    source?: string;
}

export interface RecommendationQuery {
    city: string;
    price?: number;
    sqft?: number;
    lat?: number;
    lng?: number;
    minPrice?: number;
    maxPrice?: number;
    minSqft?: number;
    maxSqft?: number;
    radiusKm?: number;
    source?: string;
    k?: number;
}

export interface RecommendedTNPlot extends TNPlotApiItem {
    distance: number;
    similarity_score: number;
    match_score?: number;
    geo_distance_km?: number | null;
    reason_tags?: string[];
    score_breakdown?: {
        similarity: number;
        price_fit: number | null;
        area_fit: number | null;
        geo_fit: number | null;
    };
}

export const fetchTNPlots = async (city: string): Promise<TNPlotApiItem[]> => {
    const res = await fetch(`${API_BASE}/tn-plots?city=${encodeURIComponent(city)}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || json.message || 'Failed to fetch Tamil Nadu plots');
    return Array.isArray(json) ? json : [];
};

export const fetchRecommendations = async (query: RecommendationQuery): Promise<RecommendedTNPlot[]> => {
    const params = new URLSearchParams();
    params.set("city", query.city);
    if (query.price !== undefined) params.set("price", String(query.price));
    if (query.sqft !== undefined) params.set("sqft", String(query.sqft));
    if (query.lat !== undefined) params.set("lat", String(query.lat));
    if (query.lng !== undefined) params.set("lng", String(query.lng));
    if (query.minPrice !== undefined) params.set("minPrice", String(query.minPrice));
    if (query.maxPrice !== undefined) params.set("maxPrice", String(query.maxPrice));
    if (query.minSqft !== undefined) params.set("minSqft", String(query.minSqft));
    if (query.maxSqft !== undefined) params.set("maxSqft", String(query.maxSqft));
    if (query.radiusKm !== undefined) params.set("radiusKm", String(query.radiusKm));
    if (query.source !== undefined) params.set("source", String(query.source));
    if (query.k !== undefined) params.set("k", String(query.k));

    const res = await fetch(`${API_BASE}/recommendations?${params.toString()}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || json.message || 'Failed to fetch recommendations');
    return Array.isArray(json) ? json : [];
};

export const checkPredictionHealth = async () => {
    const res = await fetch(`${API_BASE}/prediction/health`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to check prediction health');
    return json;
};

export const fetchPricePrediction = async (data: {
    district: string;
    locality: string;
    plotType: string;
    facing: string;
    approvalType: string;
    sizeSqft: number;
}) => {
    const res = await fetch(`${API_BASE}/prediction/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Prediction failed');
    return json;
};

// ─── Listings API (Sell page) ────────────────────────────

export const createListing = async (data: {
    title: string;
    location: string;
    latitude?: number;
    longitude?: number;
    imageUrl?: string;
    images?: string[];
    locality: string;
    district: string;
    plotType: string;
    size: string;
    sizeSqft: number;
    sizeCent?: number;
    price: string;
    priceLakhs: number;
    isNegotiable: boolean;
    approval?: string;
    facing: string;
    approvalType: string;
    ownershipType: "owner" | "agent" | "builder";
    roadWidthFt?: number;
    possessionStatus: "ready_to_register" | "ready_to_construct" | "under_development";
    landmark?: string;
    amenities: string[];
    description: string;
    sellerName: string;
    sellerPhone: string;
    sellerEmail?: string;
}, files: { coverPhoto: File; photos: File[]; approvalDocument: File }) => {
    const user = getStoredUser();
    const formData = new FormData();

    Object.entries({ ...data, userId: user?._id }).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (Array.isArray(value)) {
            formData.append(key, JSON.stringify(value));
            return;
        }
        formData.append(key, String(value));
    });

    formData.append('coverPhoto', files.coverPhoto);

    files.photos.forEach((file) => {
        formData.append('photos', file);
    });
    formData.append('approvalDocument', files.approvalDocument);

    let res: Response;
    try {
        res = await fetch(`${API_BASE}/listings`, {
            method: 'POST',
            headers: authHeadersNoContent(),
            body: formData,
        });
    } catch {
        throw new Error('Unable to reach backend API. Start server and verify it is running on the expected port.');
    }
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to create listing');
    return json;
};

export const fetchListings = async (params: {
    status?: "pending" | "approved" | "rejected";
    district?: string;
    q?: string;
    plotType?: string;
    minPrice?: string | number;
    maxPrice?: string | number;
    minArea?: string | number;
    maxArea?: string | number;
    approvalType?: string;
    facing?: string;
    possessionStatus?: string;
    locality?: string;
    sort?: string;
    north?: string | number;
    south?: string | number;
    east?: string | number;
    west?: string | number;
    page?: number;
    limit?: number;
} = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) searchParams.set(key, String(value));
    });

    const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await fetch(`${API_BASE}/listings${suffix}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch listings');
    return Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
};

export const fetchListingById = async (id: string) => {
    const res = await fetch(`${API_BASE}/listings/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch listing');
    return json;
};

export interface ProximityPlace {
    id: string;
    name: string;
    category: 'school' | 'hospital' | 'railway_station' | 'bus_stop' | 'mall';
    categoryLabel: string;
    color: string;
    latitude: number;
    longitude: number;
    distanceKm: number;
    address?: string;
}

export interface ProximityGroup {
    key: ProximityPlace['category'];
    label: string;
    color: string;
    items: ProximityPlace[];
}

export interface ListingProximityResponse {
    listing: {
        _id: string;
        title: string;
        location: string;
        locality: string;
        district: string;
        latitude: number;
        longitude: number;
    };
    radiusKm: number;
    total: number;
    groups: ProximityGroup[];
    places: ProximityPlace[];
    warning?: string;
}

export const fetchListingProximity = async (id: string, radiusKm = 5): Promise<ListingProximityResponse> => {
    const res = await fetch(`${API_BASE}/listings/${id}/proximity?radiusKm=${radiusKm}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch listing proximity');
    return json;
};

export const fetchMyListings = async () => {
    const res = await fetch(`${API_BASE}/listings/my-listings`, {
        headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch your listings');
    return json;
};

export const fetchAdminPendingListings = async (params: { page?: number; limit?: number } = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) searchParams.set(key, String(value));
    });

    const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await fetch(`${API_BASE}/admin/listings/pending${suffix}`, {
        headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch pending listings');
    return Array.isArray(json?.data) ? json.data : [];
};

export const updateListingStatus = async (
    id: string,
    data: { status: "pending" | "approved" | "rejected"; reviewNote?: string }
) => {
    const res = await fetch(`${API_BASE}/listings/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update listing status');
    return json;
};

// ─── Contact API ─────────────────────────────────────────

export const submitContact = async (data: {
    name: string;
    email: string;
    phone?: string;
    message: string;
    requestType?: 'general' | 'callback' | 'visit';
    preferredDate?: string;
    preferredTime?: string;
    plotId?: string;
    requestType?: 'callback' | 'visit' | 'call' | 'message';
}) => {
    const res = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to submit inquiry');
    return json;
};

export const respondToContact = async (id: string, data: { responseMessage: string; status?: 'read' | 'responded' | 'closed' }) => {
    const res = await fetch(`${API_BASE}/contact/${id}/respond`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to respond to inquiry');
    return json;
};

// ─── Admin API ───────────────────────────────────────────

export interface AdminStats {
    users: { total: number; recent: number };
    plots: { total: number; legacy?: number; tamilNadu?: number };
    properties: { total: number };
    listings: { total: number; pending: number; approved: number; rejected: number; deleted: number; recent: number };
    contacts: { total: number; unread: number };
    sellerApplications?: { total: number; pending: number };
}

export const fetchAdminStats = async (): Promise<AdminStats> => {
    const res = await fetch(`${API_BASE}/admin/stats`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch admin stats');
    return json;
};

export const fetchAdminUsers = async (params: { page?: number; limit?: number; role?: string; search?: string } = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });
    const res = await fetch(`${API_BASE}/admin/users?${searchParams.toString()}`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch users');
    return json;
};

export const updateAdminUser = async (id: string, data: { role?: string; isActive?: boolean; removeReason?: string }) => {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update user');
    return json;
};

export const fetchAdminListings = async (params: { page?: number; limit?: number; status?: string; search?: string; deleted?: boolean | string } = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });
    const res = await fetch(`${API_BASE}/admin/listings?${searchParams.toString()}`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch listings');
    return json;
};

export const updateAdminListingStatus = async (id: string, status: 'pending' | 'approved' | 'rejected') => {
    const res = await fetch(`${API_BASE}/admin/listings/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update listing status');
    return json;
};

export const fetchAdminContacts = async (params: { page?: number; limit?: number; status?: string } = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });
    const res = await fetch(`${API_BASE}/admin/contacts?${searchParams.toString()}`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch contacts');
    return json;
};

export const updateMyListing = async (id: string, data: {
    title?: string;
    location?: string;
    locality?: string;
    district?: string;
    plotType?: string;
    size?: string;
    sizeSqft?: number;
    sizeCent?: number;
    price?: string;
    priceLakhs?: number;
    isNegotiable?: boolean;
    approval?: string;
    facing?: string;
    approvalType?: string;
    ownershipType?: "owner" | "agent" | "builder";
    roadWidthFt?: number;
    possessionStatus?: "ready_to_register" | "ready_to_construct" | "under_development";
    landmark?: string;
    amenities?: string[];
    description?: string;
    sellerName?: string;
    sellerPhone?: string;
    sellerEmail?: string;
    latitude?: number;
    longitude?: number;
}) => {
    const res = await fetch(`${API_BASE}/listings/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update listing');
    return json;
};

export const deleteMyListing = async (id: string) => {
    const res = await fetch(`${API_BASE}/listings/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to delete listing');
    return json;
};

export const markMyListingSold = async (id: string) => {
    const res = await fetch(`${API_BASE}/listings/${id}/mark-sold`, {
        method: 'PUT',
        headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to mark listing as sold');
    return json;
};

// ─── Seller Applications API ─────────────────────────────

export interface SellerApplicationAdminItem {
    _id: string;
    name: string;
    email: string;
    phone: string;
    idType: string;
    status: 'pending' | 'approved' | 'rejected';
    sellerPhotoUrl: string;
    governmentIdUrl: string;
    reviewNote?: string;
    existingUserConflict?: {
        exists: boolean;
        sameEmail?: boolean;
        samePhone?: boolean;
        role?: string;
    };
    createdAt: string;
    updatedAt: string;
}

export interface SellerApplicationResponse {
    data: SellerApplicationAdminItem[];
    total: number;
    page: number;
    totalPages: number;
}

export const fetchAdminSellerApplications = async (params: { page?: number; limit?: number; status?: string; search?: string } = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') searchParams.set(key, String(value));
    });
    const res = await fetch(`${API_BASE}/seller-applications?${searchParams.toString()}`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch seller applications');
    return json as SellerApplicationResponse;
};

export const createSellerApplication = async (data: {
    name: string;
    email: string;
    phone: string;
    idType?: string;
    sellerPhotoUrl: string;
    governmentIdUrl: string;
}) => {
    const res = await fetch(`${API_BASE}/seller-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Failed to create seller application');
    return json;
};

export const submitSellerApplication = async (
    data: {
        name: string;
        email: string;
        phone: string;
        idType?: string;
    },
    files: {
        sellerPhoto: File;
        governmentId: File;
    }
) => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    if (data.idType) formData.append('idType', data.idType);
    formData.append('sellerPhoto', files.sellerPhoto);
    formData.append('governmentId', files.governmentId);

    const res = await fetch(`${API_BASE}/seller-applications`, {
        method: 'POST',
        body: formData,
    });
    const json = await parseJsonResponse(res);
    if (!res.ok) throw new Error(json?.message || 'Failed to submit seller application');
    return json;
};

export const updateAdminSellerApplicationStatus = async (id: string, data: { status: 'approved' | 'rejected'; reviewNote?: string }) => {
    const res = await fetch(`${API_BASE}/seller-applications/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Failed to update seller application status');
    return json;
};

export const fetchAdminSellerApplication = async (id: string) => {
    const res = await fetch(`${API_BASE}/seller-applications/${id}`, { headers: authHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Failed to fetch seller application');
    return json as SellerApplicationAdminItem;
};
