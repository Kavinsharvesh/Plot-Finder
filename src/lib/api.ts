// PlotsFinder API Service Layer
// All API calls to the Express backend go through here

const API_BASE = '/api';

// ─── Auth Helpers ────────────────────────────────────────

export const getStoredToken = (): string | null => {
    return localStorage.getItem('plotsfinder_token');
};

export const getStoredUser = () => {
    const user = localStorage.getItem('plotsfinder_user');
    if (!user) return null;
    try {
        return JSON.parse(user);
    } catch {
        return null;
    }
};

export const storeAuth = (data: { token: string; _id: string; name: string; email: string; phone?: string; role?: "user" | "admin" }) => {
    localStorage.setItem('plotsfinder_token', data.token);
    localStorage.setItem('plotsfinder_user', JSON.stringify({
        _id: data._id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role || "user",
    }));
};

export const clearAuth = () => {
    localStorage.removeItem('plotsfinder_token');
    localStorage.removeItem('plotsfinder_user');
};

export const isAuthenticated = (): boolean => Boolean(getStoredToken());

const authHeaders = (json = true): HeadersInit => {
    const token = getStoredToken();
    if (json) {
        return token ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json' };
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
};

// ─── Auth API ────────────────────────────────────────────

export const registerUser = async (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
}) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Registration failed');
    storeAuth(json);
    return json;
};

export const loginUser = async (data: { email: string; password: string }) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Login failed');
    storeAuth(json);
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

export const fetchTNPlots = async (city: string): Promise<TNPlotApiItem[]> => {
    const res = await fetch(`${API_BASE}/tn-plots?city=${encodeURIComponent(city)}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || json.message || 'Failed to fetch Tamil Nadu plots');
    return Array.isArray(json) ? json : [];
};

// ─── Listings API (Sell page) ────────────────────────────

export const createListing = async (data: {
    title: string;
    location: string;
    latitude?: number;
    longitude?: number;
    imageUrl?: string;
    locality: string;
    district: string;
    plotType: string;
    size: string;
    sizeSqft: number;
    sizeCent?: number;
    price: string;
    priceLakhs: number;
    isNegotiable: boolean;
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
}, files: { photos: File[]; approvalDocument: File }) => {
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

    files.photos.forEach((file) => {
        formData.append('photos', file);
    });
    formData.append('approvalDocument', files.approvalDocument);

    const res = await fetch(`${API_BASE}/listings`, {
        method: 'POST',
        headers: authHeaders(false),
        body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to create listing');
    return json;
};

export const fetchListings = async (params: {
    status?: "pending" | "approved" | "rejected";
    district?: string;
    q?: string;
    page?: number;
    limit?: number;
} = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== "") searchParams.set(key, String(value));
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
        if (value !== undefined && value !== "") searchParams.set(key, String(value));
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
    plotId?: string;
}) => {
    const res = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to submit inquiry');
    return json;
};
