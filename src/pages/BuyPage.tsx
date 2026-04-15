
import { Dispatch, SetStateAction, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  CalendarCheck2,
  Heart,
  HeartOff,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Sparkles,
  Scale,
  Mic,
  ArrowUpDown,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchFavorites,
  fetchLegacyPlots,
  fetchListingById,
  fetchListings,
  getStoredUser,
  isAuthenticated,
  submitContact,
  trackRecentSearch,
  toggleFavorite,
  type LegacyPlotLocation,
} from "@/lib/api";
import { getCompareIds, getCompareLimit, getCompareUpdatedEventName, toggleCompareId } from "@/lib/compare";
import { getPlotPlaceholder, resolveMediaUrl } from "@/lib/media";
import { tamilNaduDistricts } from "@/data/tnMarketplace";
import { toast } from "sonner";

type ListingStatus = "pending" | "approved" | "rejected";
type PlotType =
  | "residential"
  | "commercial"
  | "agricultural"
  | "industrial"
  | "villa_plot"
  | "farm_land"
  | "gated_community_plot"
  | "corner_plot";
type PossessionStatus = "ready_to_register" | "ready_to_construct" | "under_development";
type SortMode = "latest" | "price_low" | "price_high" | "size_low" | "size_high";

interface BuyerListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  location: string;
  latitude?: number;
  longitude?: number;
  imageUrl?: string;
  images?: string[];
  photos?: string[];
  plotType: PlotType;
  sizeSqft: number;
  priceLakhs: number;
  facing: string;
  approvalType: string;
  possessionStatus: PossessionStatus;
  amenities?: string[];
  sellerPhone: string;
  status: ListingStatus;
  description?: string;
  createdAt: string;
  source?: "listing" | "legacy";
}

interface ContactDraft {
  name: string;
  email: string;
  phone: string;
  message: string;
  preferredDate: string;
  preferredTime: string;
}

interface RoutePlotSummary {
  id: string;
  priceLakhs: number;
  areaSqft: number;
  distance: number;
  location: string;
  title?: string;
  description?: string;
}

interface BuyRouteState {
  plotSummary?: RoutePlotSummary;
}

const possessionLabel: Record<PossessionStatus, string> = {
  ready_to_register: "Ready to Register",
  ready_to_construct: "Ready to Construct",
  under_development: "Under Development",
};

const PAGE_SIZE = 6;
const APPROVAL_OPTIONS = ["CMDA Approved", "DTCP Approved"] as const;
const parseListParam = (value: string | null) =>
  value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

const normalizeText = (value: string | null | undefined) => String(value || "").trim().toLowerCase();
const normalizeApprovalType = (value: string | null | undefined) => {
  const normalized = normalizeText(value);
  if (!normalized) return "";
  if (normalized === "dtcp" || normalized === "dtcp approved") return "DTCP Approved";
  if (normalized === "cmda" || normalized === "cmda approved") return "CMDA Approved";
  return String(value || "").trim();
};

const parseNumericFilter = (value: string) => {
  if (!value || value === "all") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const BuyPage = () => {
  const navigate = useNavigate();
  const { plotId } = useParams();
  const location = useLocation();
  const routeState = (location.state as BuyRouteState | null) || null;
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [district, setDistrict] = useState(searchParams.get("district") || "all");
  const [plotType, setPlotType] = useState(searchParams.get("type") || "all");
  const [minPrice, setMinPrice] = useState(searchParams.get("min") || "all");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max") || "all");
  const [sortBy, setSortBy] = useState<SortMode>((searchParams.get("sort") as SortMode) || "latest");

  const [selectedLocalities, setSelectedLocalities] = useState<string[]>([]);
  const [selectedApprovals, setSelectedApprovals] = useState<string[]>([]);
  const [selectedPossession, setSelectedPossession] = useState<string[]>([]);
  const [minArea, setMinArea] = useState(searchParams.get("minArea") || "all");
  const [maxArea, setMaxArea] = useState(searchParams.get("maxArea") || "all");

  const [allListings, setAllListings] = useState<BuyerListing[]>([]);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [detailPlot, setDetailPlot] = useState<RoutePlotSummary | null>(routeState?.plotSummary || null);
  const [detailLoading, setDetailLoading] = useState(Boolean(plotId));
  const [detailError, setDetailError] = useState<string | null>(null);

  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [contactType, setContactType] = useState<"callback" | "visit">("callback");
  const [contactDraft, setContactDraft] = useState<ContactDraft>({
    name: "",
    email: "",
    phone: "",
    message: "",
    preferredDate: "",
    preferredTime: "",
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [page, setPage] = useState(1);
  const loggedIn = isAuthenticated();
  const storedUser = getStoredUser();

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
    setDistrict(searchParams.get("district") || "all");
    setPlotType(searchParams.get("type") || "all");
    setMinPrice(searchParams.get("min") || "all");
    setMaxPrice(searchParams.get("max") || "all");
    setMinArea(searchParams.get("minArea") || "all");
    setMaxArea(searchParams.get("maxArea") || "all");
    setSortBy((searchParams.get("sort") as SortMode) || "latest");
    setSelectedLocalities(parseListParam(searchParams.get("localities")));
    setSelectedApprovals(parseListParam(searchParams.get("approvals")).map(normalizeApprovalType).filter(Boolean));
    setSelectedPossession(parseListParam(searchParams.get("possession")));
  }, [searchParams]);

  useEffect(() => {
    if (!plotId) {
      setDetailPlot(null);
      setDetailLoading(false);
      setDetailError(null);
      return;
    }

    if (routeState?.plotSummary) {
      setDetailPlot(routeState.plotSummary);
      setDetailLoading(false);
      setDetailError(null);
      return;
    }

    let active = true;
    const loadPlotDetail = async () => {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const listing = await fetchListingById(plotId);
        if (!active) return;
        setDetailPlot({
          id: listing._id,
          priceLakhs: listing.priceLakhs || 0,
          areaSqft: listing.sizeSqft || 0,
          distance: 0,
          location: `${listing.locality}, ${listing.district}`,
          title: listing.title,
          description: listing.description,
        });
      } catch (error: unknown) {
        if (!active) return;
        setDetailPlot(routeState?.plotSummary || null);
        setDetailError(error instanceof Error ? error.message : "Plot details are unavailable for this listing.");
      } finally {
        if (active) setDetailLoading(false);
      }
    };

    void loadPlotDetail();
    return () => {
      active = false;
    };
  }, [plotId, routeState]);

  useEffect(() => {
    const loadListings = async () => {
      setIsLoadingListings(true);
      try {
        const [listings, legacyPlots] = await Promise.all([
          fetchListings({
            status: "approved",
            limit: 300,
            q: searchParams.get("q") || undefined,
            district: searchParams.get("district") || undefined,
            plotType: searchParams.get("type") || undefined,
            minPrice: searchParams.get("min") || undefined,
            maxPrice: searchParams.get("max") || undefined,
            minArea: searchParams.get("minArea") || undefined,
            maxArea: searchParams.get("maxArea") || undefined,
            approvalType: searchParams.get("approvals") || undefined,
            locality: searchParams.get("localities") || undefined,
            possessionStatus: searchParams.get("possession") || undefined,
            sort: searchParams.get("sort") || undefined,
          }),
          fetchLegacyPlots({ limit: 300 }),
        ]);

        const normalizedListings = Array.isArray(listings)
          ? listings.map((item) => ({ ...item, approvalType: normalizeApprovalType(item.approvalType), source: "listing" as const }))
          : [];

        const normalizedLegacy = Array.isArray(legacyPlots)
          ? legacyPlots
              .map((plot: LegacyPlotLocation) => {
                const availablePlot = plot.plots?.find((item) => item.status === "available") || plot.plots?.[0];
                if (!availablePlot) return null;

                const parsedPrice = Number(String(availablePlot.price || "").replace(/[^\d.]/g, ""));
                return {
                  _id: plot._id,
                  title: plot.name,
                  district: plot.district,
                  locality: plot.village || plot.taluk || plot.region,
                  location: [plot.village, plot.taluk, plot.district].filter(Boolean).join(", "),
                  latitude: Array.isArray(plot.coords) ? plot.coords[1] : undefined,
                  longitude: Array.isArray(plot.coords) ? plot.coords[0] : undefined,
                  plotType: "residential" as const,
                  sizeSqft: availablePlot.sqft,
                  priceLakhs: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : Math.round(availablePlot.cent * 12),
                  facing: "Not specified",
                  approvalType: plot.region?.toUpperCase?.() || "Legacy Layout",
                  possessionStatus: "ready_to_register" as const,
                  amenities: [
                    `Available plots: ${plot.plots.filter((item) => item.status === "available").length}`,
                    plot.roadWidth ? `Road width: ${plot.roadWidth}` : "",
                  ].filter(Boolean),
                  sellerPhone: "",
                  status: "approved" as const,
                  description: `Legacy Atlas layout with ${plot.plots.length} segmented plots.`,
                  createdAt: plot.createdAt || new Date().toISOString(),
                  source: "legacy" as const,
                };
              })
              .filter(Boolean) as BuyerListing[]
          : [];

        const mergedById = new Map<string, BuyerListing>();
        [...normalizedListings, ...normalizedLegacy].forEach((item) => mergedById.set(item._id, item));
        setAllListings(Array.from(mergedById.values()));
      } catch (error) {
        console.error("Failed to load buyer listings:", error);
        setAllListings([]);
      } finally {
        setIsLoadingListings(false);
      }
    };

    void loadListings();
  }, [searchParams]);

  useEffect(() => {
    setCompareIds(getCompareIds());
    const syncCompare = (event: Event) => {
      const nextIds = (event as CustomEvent<string[]>).detail;
      setCompareIds(Array.isArray(nextIds) ? nextIds : getCompareIds());
    };
    window.addEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
    return () => window.removeEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      setFavoriteIds([]);
      return;
    }

    const loadFavorites = async () => {
      try {
        const favorites = await fetchFavorites();
        setFavoriteIds(
          Array.isArray(favorites)
            ? favorites
                .map((item) => item?._id)
                .filter((item): item is string => typeof item === "string" && item.length > 0)
            : []
        );
      } catch (error) {
        console.error("Failed to load wishlist:", error);
        setFavoriteIds([]);
      }
    };

    void loadFavorites();
  }, [loggedIn]);

  const localityOptions = useMemo(
    () => Array.from(new Set(allListings.map((row) => row.locality).filter(Boolean))).sort(),
    [allListings]
  );

  const approvalOptions = useMemo(() => [...APPROVAL_OPTIONS], []);

  const results = useMemo(() => {
    let rows = [...allListings];
    const normalizedQuery = normalizeText(query);
    const normalizedDistrict = normalizeText(district);
    const normalizedPlotType = normalizeText(plotType);
    const minPriceValue = parseNumericFilter(minPrice);
    const maxPriceValue = parseNumericFilter(maxPrice);
    const minAreaValue = parseNumericFilter(minArea);
    const maxAreaValue = parseNumericFilter(maxArea);
    const localitySet = new Set(selectedLocalities.map((item) => normalizeText(item)));
    const approvalSet = new Set(selectedApprovals.map((item) => normalizeText(item)));
    const possessionSet = new Set(selectedPossession.map((item) => normalizeText(item)));

    if (onlySaved) {
      rows = rows.filter((row) => favoriteIds.includes(row._id));
    }

    rows = rows.filter((row) => {
      const rowDistrict = normalizeText(row.district);
      const rowPlotType = normalizeText(row.plotType);
      const rowLocality = normalizeText(row.locality);
      const rowApproval = normalizeText(normalizeApprovalType(row.approvalType));
      const rowPossession = normalizeText(row.possessionStatus);
      const rowPrice = Number(row.priceLakhs) || 0;
      const rowArea = Number(row.sizeSqft) || 0;
      const searchableText = [
        row.title,
        row.locality,
        row.district,
        row.location,
        row.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (normalizedQuery && !searchableText.includes(normalizedQuery)) return false;
      if (normalizedDistrict && normalizedDistrict !== "all" && rowDistrict !== normalizedDistrict) return false;
      if (normalizedPlotType && normalizedPlotType !== "all" && rowPlotType !== normalizedPlotType) return false;
      if (minPriceValue !== null && rowPrice < minPriceValue) return false;
      if (maxPriceValue !== null && rowPrice > maxPriceValue) return false;
      if (minAreaValue !== null && rowArea < minAreaValue) return false;
      if (maxAreaValue !== null && rowArea > maxAreaValue) return false;
      if (localitySet.size > 0 && !localitySet.has(rowLocality)) return false;
      if (approvalSet.size > 0 && !approvalSet.has(rowApproval)) return false;
      if (possessionSet.size > 0 && !possessionSet.has(rowPossession)) return false;

      return true;
    });

    rows.sort((a, b) => {
      switch (sortBy) {
        case "price_low":
          return (a.priceLakhs || 0) - (b.priceLakhs || 0);
        case "price_high":
          return (b.priceLakhs || 0) - (a.priceLakhs || 0);
        case "size_low":
          return (a.sizeSqft || 0) - (b.sizeSqft || 0);
        case "size_high":
          return (b.sizeSqft || 0) - (a.sizeSqft || 0);
        case "latest":
        default:
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });

    return rows;
  }, [
    allListings,
    onlySaved,
    favoriteIds,
    query,
    district,
    plotType,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    selectedLocalities,
    selectedApprovals,
    selectedPossession,
    sortBy,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    query,
    district,
    plotType,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    selectedLocalities,
    selectedApprovals,
    selectedPossession,
    onlySaved,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const paginatedResults = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return results.slice(start, start + PAGE_SIZE);
  }, [page, results]);

  const applySearch = () => {
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (district !== "all") next.set("district", district);
    if (plotType !== "all") next.set("type", plotType);
    if (minPrice !== "all") next.set("min", minPrice);
    if (maxPrice !== "all") next.set("max", maxPrice);
    if (minArea !== "all") next.set("minArea", minArea);
    if (maxArea !== "all") next.set("maxArea", maxArea);
    if (selectedLocalities.length > 0) next.set("localities", selectedLocalities.join(","));
    if (selectedApprovals.length > 0) next.set("approvals", selectedApprovals.join(","));
    if (selectedPossession.length > 0) next.set("possession", selectedPossession.join(","));
    if (sortBy !== "latest") next.set("sort", sortBy);
    setSearchParams(next);

    if (loggedIn) {
      void trackRecentSearch({
        query: query.trim(),
        filters: {
          district,
          plotType,
          minPrice,
          maxPrice,
          minArea,
          maxArea,
          selectedLocalities,
          selectedApprovals,
          selectedPossession,
          sortBy,
        },
        resultCount: results.length,
      }).catch(() => undefined);
    }
  };

  const gateForContact = (phone: string) => {
    if (!phone) {
      toast.error("Seller contact is not available for this legacy plot.");
      return;
    }
    if (!loggedIn) {
      navigate("/login?redirect=%2Fbuy&intent=plot-contact");
      return;
    }
    window.location.href = `tel:${phone}`;
  };

  const toggleFilterList = (
    value: string,
    setter: Dispatch<SetStateAction<string[]>>
  ) => {
    setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  const handleToggleFavorite = async (id: string) => {
    if (!loggedIn) {
      navigate("/login?redirect=%2Fbuy&intent=save-plot");
      return;
    }

    try {
      const response = await toggleFavorite(id);
      const nextFavoriteIds = Array.isArray(response?.favorites)
        ? response.favorites
            .map((item: string | { _id?: string }) => (typeof item === "string" ? item : item?._id))
            .filter((item): item is string => typeof item === "string" && item.length > 0)
        : [];
      setFavoriteIds(nextFavoriteIds);
      toast.success(nextFavoriteIds.includes(id) ? "Saved to wishlist" : "Removed from wishlist");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Could not update wishlist");
    }
  };

  const toggleCompare = (id: string) => {
    const result = toggleCompareId(id);
    if (result.limitReached) {
      toast.error(`Compare supports up to ${getCompareLimit()} listings.`);
      return;
    }
    setCompareIds(result.ids);
    toast.success(result.added ? "Added to compare" : "Removed from compare");
  };

  const openContact = (listing: BuyerListing, type: "callback" | "visit") => {
    if (!loggedIn) {
      navigate("/login?redirect=%2Fbuy&intent=plot-contact");
      return;
    }
    setActiveContactId(listing._id);
    setContactType(type);
    setContactDraft({
      name: storedUser?.name || "",
      email: storedUser?.email || "",
      phone: storedUser?.phone || "",
      message:
        type === "visit"
          ? `I want to schedule a site visit for ${listing.title} in ${listing.locality}.`
          : `Please call me back about ${listing.title}.`,
      preferredDate: "",
      preferredTime: "",
    });
  };

  const today = new Date().toISOString().split("T")[0];

  const submitLead = async () => {
    if (!activeContactId) return;
    if (!contactDraft.name.trim() || !contactDraft.email.trim() || !contactDraft.message.trim()) {
      toast.error("Name, email and message are required.");
      return;
    }

    setIsSubmittingContact(true);
    try {
      await submitContact({
        name: contactDraft.name.trim(),
        email: contactDraft.email.trim(),
        phone: contactDraft.phone.trim(),
        message: contactDraft.message.trim(),
        requestType: contactType,
        preferredDate: contactDraft.preferredDate,
        preferredTime: contactDraft.preferredTime,
        plotId: activeContactId,
        requestType: contactType,
      });
      toast.success(contactType === "visit" ? "Visit request submitted" : "Callback request submitted");
      setActiveContactId(null);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to submit your request");
    } finally {
      setIsSubmittingContact(false);
    }
  };

  const firstPlotId = results[0]?._id;

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />

      {plotId && (
        <section className="bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#020617] pt-24 md:pt-28 pb-10">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="mb-4 text-xs uppercase tracking-[0.22em] text-white/55">Quick plot details</div>
            {detailLoading ? (
              <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <Card className="border-white/10 bg-white/5 text-white">
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-5 w-40 bg-white/10" />
                    <Skeleton className="h-12 w-3/4 bg-white/10" />
                    <Skeleton className="h-5 w-full bg-white/10" />
                    <Skeleton className="h-28 w-full bg-white/10" />
                  </CardContent>
                </Card>
                <Card className="border-white/10 bg-white/5 text-white">
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-32 w-full bg-white/10" />
                    <Skeleton className="h-12 w-full bg-white/10" />
                    <Skeleton className="h-12 w-full bg-white/10" />
                  </CardContent>
                </Card>
              </div>
            ) : detailPlot ? (
              <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <Card className="border-white/10 bg-white/5 text-white shadow-[0_20px_48px_-24px_rgba(0,0,0,0.55)]">
                  <CardContent className="p-6 md:p-8">
                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-100">
                      <Sparkles className="h-3.5 w-3.5" />
                      Route-based preview
                    </div>
                    <h1 className="mt-4 text-3xl md:text-5xl font-bold leading-tight">
                      {detailPlot.title || "Recommended Plot"}
                    </h1>
                    <p className="mt-3 max-w-3xl text-sm md:text-base leading-7 text-white/72">
                      {detailPlot.description ||
                        "This plot was opened from the Recommendations page with the full summary passed through routing state."}
                    </p>

                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Price</p>
                        <p className="mt-2 text-2xl font-bold text-amber-300">Rs {detailPlot.priceLakhs} L</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Area</p>
                        <p className="mt-2 text-2xl font-bold">{detailPlot.areaSqft.toLocaleString()} sqft</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Distance</p>
                        <p className="mt-2 text-2xl font-bold">{detailPlot.distance.toFixed(2)} km</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-white/10 bg-white/5 text-white shadow-[0_20px_48px_-24px_rgba(0,0,0,0.55)]">
                  <CardContent className="p-6 md:p-8">
                    <div className="space-y-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-white/45">Location</p>
                      <p className="text-xl font-semibold text-white">{detailPlot.location}</p>
                      <p className="text-sm text-white/65">
                        Plot ID: <span className="font-medium text-white">{detailPlot.id}</span>
                      </p>
                    </div>
                    <div className="mt-6 space-y-3">
                      <Button
                        className="w-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 text-slate-950 hover:scale-[1.01] hover:bg-amber-300"
                        onClick={() => navigate("/buy")}
                      >
                        Back to Browse
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
                        onClick={() => navigate("/buy")}
                      >
                        Browse listings
                      </Button>
                    </div>
                    {detailError && (
                      <p className="mt-4 text-sm text-amber-200">
                        {detailError}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="border-white/10 bg-white/5 text-white">
                <CardContent className="p-6">
                  <p className="text-sm text-white/72">The plot details for this route are unavailable.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      )}

      <section className="bg-gradient-to-b from-[#0f172a] to-[#020617] pt-24 md:pt-28 pb-10">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-white/70">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-500/20 px-3 py-1 text-emerald-100">
              <Sparkles className="w-3.5 h-3.5" />
              Verified Plot Inventory
            </span>
            <span>{results.length} active plots</span>
            <button
              onClick={() => setOnlySaved((prev) => !prev)}
              className="rounded-full border border-white/20 px-3 py-1 hover:border-amber-300/60"
            >
              {onlySaved ? "Showing saved plots" : `Saved (${favoriteIds.length})`}
            </button>
            <Link
              to="/buy/wishlist"
              className="rounded-full border border-white/20 px-3 py-1 hover:border-amber-300/60 hover:text-white"
            >
              Open Wishlist
            </Link>
            <Link
              to="/compare"
              className="rounded-full border border-white/20 px-3 py-1 hover:border-amber-300/60 hover:text-white"
            >
              Open Compare
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px_180px_auto]">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3">
              <Search className="w-5 h-5 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applySearch()}
                className="border-0 bg-transparent text-foreground focus-visible:ring-0"
                placeholder="Search by title, area, locality, district"
              />
              <Mic className="w-5 h-5 text-muted-foreground" />
            </div>
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger className="rounded-xl border-slate-200 bg-white text-foreground">
                <SelectValue placeholder="District" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Districts</SelectItem>
                {tamilNaduDistricts.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={plotType} onValueChange={setPlotType}>
              <SelectTrigger className="rounded-xl border-slate-200 bg-white text-foreground">
                <SelectValue placeholder="Plot Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="residential">Residential</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="agricultural">Agricultural</SelectItem>
                <SelectItem value="industrial">Industrial</SelectItem>
                <SelectItem value="villa_plot">Villa Plot</SelectItem>
                <SelectItem value="farm_land">Farm Land</SelectItem>
                <SelectItem value="gated_community_plot">Gated Community Plot</SelectItem>
                <SelectItem value="corner_plot">Corner Plot</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortMode)}>
              <SelectTrigger className="rounded-xl border-slate-200 bg-white text-foreground">
                <ArrowUpDown className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">Latest</SelectItem>
                <SelectItem value="price_low">Price: Low to High</SelectItem>
                <SelectItem value="price_high">Price: High to Low</SelectItem>
                <SelectItem value="size_low">Area: Low to High</SelectItem>
                <SelectItem value="size_high">Area: High to Low</SelectItem>
              </SelectContent>
            </Select>
            <Button className="rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={applySearch}>
              Search
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-white py-10">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
        <div className="text-sm text-muted-foreground mb-4">
          <Link to="/" className="hover:underline">Home</Link> / Plots in {district === "all" ? "Tamil Nadu" : district}
        </div>

        <div className="grid gap-6 lg:grid-cols-[330px_1fr]">
          <aside
            className="rounded-xl border border-slate-200 bg-white h-fit lg:sticky"
            style={{ top: "calc(var(--header-height-active) + 16px)" }}
          >
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-bold text-lg">FILTERS</h2>
              <button
                onClick={() => {
                  setPlotType("all");
                  setMinPrice("all");
                  setMaxPrice("all");
                  setMinArea("all");
                  setMaxArea("all");
                  setSelectedLocalities([]);
                  setSelectedApprovals([]);
                  setSelectedPossession([]);
                  setOnlySaved(false);
                  setSortBy("latest");
                  setSearchParams(new URLSearchParams());
                }}
                className="text-sm text-muted-foreground flex items-center gap-1"
              >
                <SlidersHorizontal className="w-4 h-4" /> Reset
              </button>
            </div>

            <div className="p-4 border-b border-slate-200">
              <h3 className="font-semibold mb-3">Budget (Lakhs)</h3>
              <div className="grid grid-cols-2 gap-2">
                <Select value={minPrice} onValueChange={setMinPrice}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]"><SelectValue placeholder="Min" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Min</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="40">40</SelectItem>
                    <SelectItem value="60">60</SelectItem>
                    <SelectItem value="80">80</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={maxPrice} onValueChange={setMaxPrice}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]"><SelectValue placeholder="Max" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Max</SelectItem>
                    <SelectItem value="40">40</SelectItem>
                    <SelectItem value="60">60</SelectItem>
                    <SelectItem value="80">80</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="150">150</SelectItem>
                    <SelectItem value="200">200</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="p-4 border-b border-slate-200">
              <h3 className="font-semibold mb-3">Plot Area (sqft)</h3>
              <div className="grid grid-cols-2 gap-2">
                <Select value={minArea} onValueChange={setMinArea}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]"><SelectValue placeholder="Min" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Min</SelectItem>
                    <SelectItem value="600">600</SelectItem>
                    <SelectItem value="1000">1000</SelectItem>
                    <SelectItem value="1500">1500</SelectItem>
                    <SelectItem value="2000">2000</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={maxArea} onValueChange={setMaxArea}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]"><SelectValue placeholder="Max" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Max</SelectItem>
                    <SelectItem value="1200">1200</SelectItem>
                    <SelectItem value="1800">1800</SelectItem>
                    <SelectItem value="2400">2400</SelectItem>
                    <SelectItem value="3000">3000</SelectItem>
                    <SelectItem value="5000">5000</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="p-4 border-b border-slate-200">
              <h3 className="font-semibold mb-3">Possession</h3>
              <div className="space-y-2">
                {Object.entries(possessionLabel).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedPossession.includes(key)}
                      onChange={() => toggleFilterList(key, setSelectedPossession)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 border-b border-slate-200">
              <h3 className="font-semibold mb-3">Approval</h3>
              <div className="max-h-40 overflow-auto space-y-2 pr-2">
                {approvalOptions.map((approval) => (
                  <label key={approval} className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedApprovals.includes(approval)}
                      onChange={() => toggleFilterList(approval, setSelectedApprovals)}
                    />
                    {approval}
                  </label>
                ))}
                {approvalOptions.length === 0 && <p className="text-sm text-muted-foreground">No options yet.</p>}
              </div>
            </div>

            <div className="p-4">
              <h3 className="font-semibold mb-3">Localities</h3>
              <div className="max-h-52 overflow-auto space-y-2 pr-2">
                {localityOptions.map((item) => (
                  <label key={item} className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedLocalities.includes(item)}
                      onChange={() => toggleFilterList(item, setSelectedLocalities)}
                    />
                    {item}
                  </label>
                ))}
                {localityOptions.length === 0 && <p className="text-sm text-muted-foreground">No localities yet.</p>}
              </div>
            </div>
          </aside>

          <main>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-2xl font-bold">Showing {results.length} Listings</h2>
              <Button
                variant="outline"
                className="border-slate-200 text-slate-700"
                onClick={() => {
                  if (firstPlotId) {
                    const next = new URLSearchParams(searchParams);
                    next.set("plotId", firstPlotId);
                    navigate(`/map?${next.toString()}`);
                  } else {
                    const queryString = searchParams.toString();
                    navigate(queryString ? `/map?${queryString}` : "/map");
                  }
                }}
              >
                <MapPin className="w-4 h-4 mr-2" /> Explore on Map
              </Button>
            </div>

            {isLoadingListings && (
              <Card className="bg-white border-slate-200">
                <CardContent className="py-10 text-center text-muted-foreground">
                  Loading seller listings...
                </CardContent>
              </Card>
            )}

            {!isLoadingListings && (
              <div className="space-y-4">
                {paginatedResults.map((plot) => {
                  const isSaved = favoriteIds.includes(plot._id);
                  const inCompare = compareIds.includes(plot._id);
                  const isContactOpen = activeContactId === plot._id;
                  const coverImage = resolveMediaUrl(plot.imageUrl || plot.images?.[0] || plot.photos?.[0]);
                  const fallbackImage = getPlotPlaceholder(plot._id || plot.title);

                  return (
                    <Card key={plot._id} className="overflow-hidden border border-slate-200 bg-white">
                      <CardContent className="p-0">
                        <div className="grid md:grid-cols-[270px_1fr]">
                          <div className="relative min-h-[250px] overflow-hidden bg-slate-200">
                            <img
                              src={coverImage || fallbackImage}
                              alt={plot.title}
                              className="absolute inset-0 h-full w-full object-cover"
                              onError={(event) => {
                                (event.target as HTMLImageElement).src = fallbackImage;
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10 p-4 flex flex-col justify-between">
                              <span className="inline-flex w-fit rounded-full bg-amber-400/90 px-2 py-1 text-xs font-semibold text-slate-900 uppercase">
                                {plot.plotType}
                              </span>
                              <div className="text-white">
                                <p className="text-sm text-white/80">Posted: {new Date(plot.createdAt).toLocaleDateString()}</p>
                                <p className="text-3xl font-bold mt-1">Rs {plot.priceLakhs} L</p>
                              </div>
                            </div>
                          </div>

                          <div className="p-4 md:p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <Link to={`/plot/${plot._id}`} className="text-xl md:text-2xl font-bold line-clamp-2 hover:text-amber-300 transition-colors">
                                  {plot.title}
                                </Link>
                                <p className="text-muted-foreground mt-1 flex items-center gap-2 text-sm">
                                  <MapPin className="w-4 h-4" />
                                  {plot.locality}, {plot.district}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                                    isSaved
                                      ? "border-rose-400 bg-rose-500/10 text-rose-300"
                                      : "border-slate-200 text-slate-700"
                                  }`}
                                  onClick={() => void handleToggleFavorite(plot._id)}
                                  title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                                >
                                  {isSaved ? <HeartOff className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
                                </button>
                                <button
                                  className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                                    inCompare
                                      ? "border-sky-400 bg-sky-500/10 text-sky-300"
                                      : "border-slate-200 text-slate-700"
                                  }`}
                                  onClick={() => toggleCompare(plot._id)}
                                  title={inCompare ? "Remove compare" : "Add compare"}
                                >
                                  <Scale className="w-5 h-5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-sm border-y border-slate-200 py-3">
                              <div>
                                <p className="text-muted-foreground">Area</p>
                                <p className="font-semibold">{plot.sizeSqft} sqft</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Facing</p>
                                <p className="font-semibold">{plot.facing}</p>
                              </div>
                              {plot.approvalType && (
                                <div>
                                  <p className="text-muted-foreground">Approval</p>
                                  <p className="font-semibold">{normalizeApprovalType(plot.approvalType) || plot.approvalType}</p>
                                </div>
                              )}
                              <div>
                                <p className="text-muted-foreground">Possession</p>
                                <p className="font-semibold">{possessionLabel[plot.possessionStatus]}</p>
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 mt-3 line-clamp-2">
                              {plot.description || `${plot.locality} in ${plot.district} with verified seller details.`}
                            </p>

                            <div className="flex flex-wrap gap-2 mt-3">
                              {(plot.amenities || []).slice(0, 5).map((tag) => (
                                <span key={tag} className="text-xs bg-slate-100 border border-slate-200 px-2 py-1 rounded-full text-slate-700">
                                  {tag}
                                </span>
                              ))}
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2 justify-end">
                              <Button variant="outline" className="border-slate-200 text-foreground" asChild>
                                <Link to={`/plot/${plot._id}`}>View Details</Link>
                              </Button>
                              <Button
                                variant="outline"
                                className="border-slate-200 text-foreground"
                                onClick={() => navigate(`/map?plotId=${plot._id}`)}
                              >
                                <MapPin className="w-4 h-4 mr-2" /> View on Map
                              </Button>
                              <Button variant="outline" className="border-slate-200 text-foreground" onClick={() => gateForContact(plot.sellerPhone)}>
                                View Number
                              </Button>
                              <Button
                                variant="outline"
                                className="border-slate-200 text-foreground"
                                onClick={() => openContact(plot, "callback")}
                              >
                                <Phone className="w-4 h-4 mr-2" /> Request Callback
                              </Button>
                              <Button
                                className="bg-amber-400 text-slate-950 hover:bg-amber-300"
                                onClick={() => openContact(plot, "visit")}
                              >
                                <CalendarCheck2 className="w-4 h-4 mr-2" /> Schedule Visit
                              </Button>
                            </div>

                            {isContactOpen && (
                              <div className="mt-4 rounded-xl border border-slate-200 bg-[#f4f4f4] p-4 space-y-3">
                                <p className="text-sm font-semibold text-amber-300">
                                  {contactType === "visit" ? "Schedule Site Visit" : "Request Callback"}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {contactType === "visit"
                                    ? "Choose your preferred visit date and time."
                                    : "Choose your preferred callback date and time."}
                                </p>
                                <div className="grid md:grid-cols-2 gap-2">
                                  <Input
                                    placeholder="Your Name"
                                    value={contactDraft.name}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, name: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground"
                                  />
                                  <Input
                                    placeholder="Email"
                                    value={contactDraft.email}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, email: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground"
                                  />
                                  <Input
                                    placeholder="Phone"
                                    value={contactDraft.phone}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, phone: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground md:col-span-2"
                                  />
                                  <Input
                                    placeholder="Message"
                                    value={contactDraft.message}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, message: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground md:col-span-2"
                                  />
                                  <Input
                                    type="date"
                                    min={today}
                                    aria-label={contactType === "visit" ? "Preferred visit date" : "Preferred callback date"}
                                    value={contactDraft.preferredDate}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, preferredDate: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground"
                                  />
                                  <Input
                                    type="time"
                                    aria-label={contactType === "visit" ? "Preferred visit time" : "Preferred callback time"}
                                    value={contactDraft.preferredTime}
                                    onChange={(e) => setContactDraft((prev) => ({ ...prev, preferredTime: e.target.value }))}
                                    className="border-slate-200 bg-white text-foreground"
                                  />
                                </div>
                                <div className="flex gap-2 justify-end">
                                  <Button
                                    variant="outline"
                                    className="border-slate-200 text-foreground"
                                    onClick={() => setActiveContactId(null)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    className="bg-amber-400 text-slate-950 hover:bg-amber-300"
                                    disabled={isSubmittingContact}
                                    onClick={submitLead}
                                  >
                                    {isSubmittingContact ? "Submitting..." : "Submit Request"}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                {results.length === 0 && (
                  <Card className="bg-white border-slate-200">
                    <CardContent className="py-16 text-center">
                      <p className="text-2xl font-semibold">No plots found</p>
                      <p className="text-muted-foreground mt-1">Adjust filters or add listings from Sell page.</p>
                    </CardContent>
                  </Card>
                )}

                {results.length > PAGE_SIZE && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <Button
                      variant="outline"
                      className="border-slate-200 text-foreground"
                      disabled={page <= 1}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    >
                      Previous
                    </Button>
                    <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
                    <Button
                      variant="outline"
                      className="border-slate-200 text-foreground"
                      disabled={page >= totalPages}
                      onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BuyPage;
