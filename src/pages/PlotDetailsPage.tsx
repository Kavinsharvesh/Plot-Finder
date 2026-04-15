import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  Bus,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Heart,
  HeartOff,
  Hospital,
  LoaderCircle,
  MapPin,
  Phone,
  Ruler,
  Scale,
  ShoppingBag,
  ShieldCheck,
  Tag,
  TrainFront,
  User,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  fetchFavorites,
  fetchLegacyPlotById,
  fetchListingById,
  fetchListingProximity,
  isAuthenticated,
  getStoredUser,
  submitContact,
  toggleFavorite,
  type ListingProximityResponse,
  type ProximityPlace,
} from "@/lib/api";
import { getCompareIds, getCompareLimit, getCompareUpdatedEventName, toggleCompareId } from "@/lib/compare";
import { getNearbyPlaceFallbackImage, getNearbyPlaceImage, getPlotPlaceholder, resolveMediaUrl } from "@/lib/media";
import { toast } from "sonner";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

interface ListingDetail {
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
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  facing: string;
  approvalType: string;
  possessionStatus: "ready_to_register" | "ready_to_construct" | "under_development";
  amenities?: string[];
  description?: string;
  sellerName: string;
  sellerPhone: string;
  sellerEmail?: string;
  source?: "listing" | "legacy";
}

const normalizeApprovalType = (value?: string) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return "";
  if (normalized === "dtcp" || normalized === "dtcp approved") return "DTCP Approved";
  if (normalized === "cmda" || normalized === "cmda approved") return "CMDA Approved";
  return String(value || "").trim();
};

interface RecommendedPlotRouteData {
  id: string;
  title: string;
  priceLakhs: number;
  areaSqft?: number;
  distanceKm?: number;
  matchPercent?: number;
  location: string;
  coordinates?: { lat: number; lng: number };
  description?: string;
  source?: string;
  city?: string;
  area?: string;
  imageUrl?: string;
}

interface RecommendationPlotRouteState {
  plotData?: RecommendedPlotRouteData;
}

const possessionLabel: Record<ListingDetail["possessionStatus"], string> = {
  ready_to_register: "Ready to Register",
  ready_to_construct: "Ready to Construct",
  under_development: "Under Development",
};

const districtFallbackCenter: Record<string, [number, number]> = {
  Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168],
  Madurai: [78.1198, 9.9252],
  Tiruchirappalli: [78.6932, 10.7905],
};

const formatPlotType = (value?: string) =>
  String(value || "plot")
    .split("_")
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join(" ");

const PROXIMITY_PAGE_SIZE = 5;

const proximityIconMap = {
  school: GraduationCap,
  hospital: Hospital,
  railway_station: TrainFront,
  bus_stop: Bus,
  mall: ShoppingBag,
} satisfies Record<ProximityPlace["category"], typeof GraduationCap>;

const proximityTaglineMap = {
  school: "Daily commute support for families",
  hospital: "Emergency access within easy reach",
  railway_station: "Regional connectivity for long-distance travel",
  bus_stop: "Public transport access near the plot",
  mall: "Retail and lifestyle convenience nearby",
} satisfies Record<ProximityPlace["category"], string>;

const toPlotFeatureCollection = (center: [number, number]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: center },
      properties: {},
    },
  ],
});

const toNearbyFeatureCollection = (places: ProximityPlace[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: places.map((place) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [place.longitude, place.latitude] },
    properties: {
      id: place.id,
      name: place.name,
      category: place.category,
      color: place.color,
      distanceKm: place.distanceKm,
    },
  })),
});

const RecommendedPlotDashboard = ({ plot }: { plot: RecommendedPlotRouteData }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  const center = useMemo(() => {
    if (plot.coordinates) return [plot.coordinates.lng, plot.coordinates.lat] as [number, number];
    return [78.6569, 11.1271] as [number, number];
  }, [plot.coordinates]);

  useEffect(() => {
    if (!mapContainerRef.current || !mapboxgl.accessToken) return;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center,
      zoom: 13.5,
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.on("load", () => {
      map.addSource("recommended-plot-point", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: plot.coordinates
            ? [
                {
                  type: "Feature",
                  geometry: { type: "Point", coordinates: [plot.coordinates.lng, plot.coordinates.lat] },
                  properties: {},
                },
              ]
            : [],
        },
      });

      map.addLayer({
        id: "recommended-plot-point-circle",
        type: "circle",
        source: "recommended-plot-point",
        paint: {
          "circle-color": "#f59e0b",
          "circle-radius": 11,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2.5,
        },
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center, plot.coordinates]);

  return (
    <div className="min-h-screen bg-[#08101d] text-white">
      <Header />

      <section className="relative overflow-hidden bg-[#08101d] pt-24 pb-12 md:pt-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.18),_transparent_26%),radial-gradient(circle_at_left,_rgba(14,165,233,0.14),_transparent_30%)]" />
        <div className="relative w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-[0.24em] text-amber-300">
            Recommended Plot Dashboard
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div className="space-y-4">
              <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
                {plot.title}
              </h1>
              <p className="max-w-2xl text-base leading-7 text-white/70 md:text-lg">
                {plot.description || "This dashboard is built directly from the recommendation payload."}
              </p>
              <p className="text-sm text-white/50">
                {plot.location}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-white/45">Price</p>
                <p className="mt-3 text-3xl font-bold text-amber-300">Rs {plot.priceLakhs} L</p>
              </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Match</p>
              <p className="mt-3 text-3xl font-bold text-sky-300">{plot.matchPercent ?? "N/A"}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Area</p>
              <p className="mt-3 text-3xl font-bold">
                {typeof plot.areaSqft === "number" ? `${plot.areaSqft.toLocaleString()} sqft` : "N/A"}
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Distance</p>
              <p className="mt-3 text-3xl font-bold">
                {typeof plot.distanceKm === "number" ? `${plot.distanceKm.toFixed(2)} km` : "N/A"}
              </p>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <Card className="overflow-hidden border-white/10 bg-white/5 text-white shadow-[0_20px_48px_-24px_rgba(0,0,0,0.55)]">
              <CardContent className="p-6 md:p-8">
                <div className="overflow-hidden rounded-[28px] border border-white/10 bg-slate-950">
                  <img
                    src={
                      plot.imageUrl ||
                      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&h=700&fit=crop"
                    }
                    alt={plot.title}
                    className="h-[280px] w-full object-cover md:h-[360px]"
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-emerald-100">
                    Dashboard view
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/70">
                    {plot.source || "Atlas"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-white/45">Coordinates</p>
                    <h2 className="mt-2 text-2xl font-bold">{plot.city || plot.area || "Plot Details"}</h2>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70">
                    {plot.source || "Atlas"}
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/45">Location</p>
                    <p className="mt-2 text-sm leading-6 text-white/80">{plot.location}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/45">Area label</p>
                    <p className="mt-2 text-sm leading-6 text-white/80">{plot.area || "N/A"}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/45">Plot ID</p>
                    <p className="mt-2 text-sm leading-6 text-white/80 break-all">{plot.id}</p>
                  </div>
                </div>

                <div className="mt-6 rounded-[24px] border border-white/10 bg-white/5 p-4">
                  <div ref={mapContainerRef} className="h-[420px] w-full overflow-hidden rounded-[20px]" />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-white/10 bg-white/5 text-white shadow-[0_20px_48px_-24px_rgba(0,0,0,0.55)]">
                <CardContent className="p-6 md:p-8">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/45">Summary</p>
                  <div className="mt-4 space-y-4">
                    <p className="text-sm leading-7 text-white/72">
                      Match score, distance, and size are carried from the recommendations page so users land on a fully
                      contextual plot view.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-slate-950 p-4">
                        <p className="text-xs uppercase tracking-[0.16em] text-white/45">Match quality</p>
                        <p className="mt-2 text-2xl font-bold text-amber-300">{plot.matchPercent ?? "N/A"}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-950 p-4">
                        <p className="text-xs uppercase tracking-[0.16em] text-white/45">Geo focus</p>
                        <p className="mt-2 text-2xl font-bold text-sky-300">
                          {plot.coordinates ? "Pinned" : "Unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-white/5 text-white shadow-[0_20px_48px_-24px_rgba(0,0,0,0.55)]">
                <CardContent className="p-6 md:p-8 space-y-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/45">Quick actions</p>
                  <Button
                    className="w-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 text-slate-950 hover:scale-[1.01] hover:bg-amber-300"
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  >
                    Back to top
                  </Button>
                  <Button asChild variant="outline" className="w-full rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10">
                    <Link to="/recommendations">Back to Recommendations</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

const PlotDetailsPage = () => {
  const params = useParams<{ plotId?: string; id?: string }>();
  const plotId = params.plotId || params.id;
  const location = useLocation();
  const navigate = useNavigate();
  const loggedIn = isAuthenticated();
  const storedUser = getStoredUser();
  const routeState = (location.state as RecommendationPlotRouteState | null) || null;
  const recommendedPlot = routeState?.plotData || null;

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"photos" | "map">("photos");
  const [proximity, setProximity] = useState<ListingProximityResponse | null>(null);
  const [proximityLoading, setProximityLoading] = useState(false);
  const [proximityError, setProximityError] = useState<string | null>(null);
  const [selectedNearbyId, setSelectedNearbyId] = useState<string | null>(null);
  const [proximityPages, setProximityPages] = useState<Record<string, number>>({});
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showSellerDetails, setShowSellerDetails] = useState(false);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const plotHoverPopupRef = useRef<mapboxgl.Popup | null>(null);
  const listingRef = useRef<ListingDetail | null>(null);
  const animationCleanupRef = useRef<(() => void) | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapSectionRef = useRef<HTMLDivElement>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!plotId) return;
      setLoading(true);
      try {
        try {
          const data = await fetchListingById(plotId);
          setListing({ ...data, source: "listing" });
        } catch {
          const legacy = await fetchLegacyPlotById(plotId);
          const availablePlot = legacy.plots?.find((item) => item.status === "available") || legacy.plots?.[0];

          if (!availablePlot) {
            throw new Error("Legacy plot has no segmented entries");
          }

          const parsedPrice = Number(String(availablePlot.price || "").replace(/[^\d.]/g, ""));
          const normalizedLegacy: ListingDetail = {
            _id: legacy._id,
            title: legacy.name,
            district: legacy.district,
            locality: legacy.village || legacy.taluk || legacy.region,
            location: [legacy.village, legacy.taluk, legacy.district].filter(Boolean).join(", "),
            latitude: Array.isArray(legacy.coords) ? legacy.coords[1] : undefined,
            longitude: Array.isArray(legacy.coords) ? legacy.coords[0] : undefined,
            plotType: "residential",
            sizeSqft: availablePlot.sqft,
            priceLakhs: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : Math.round(availablePlot.cent * 12),
            facing: "Not specified",
            approvalType: normalizeApprovalType(legacy.region?.toUpperCase?.()) || "Legacy Layout",
            possessionStatus: "ready_to_register",
            amenities: [
              `Location ID: ${legacy.locationId}`,
              `Available plots: ${legacy.plots.filter((item) => item.status === "available").length}`,
              legacy.roadWidth ? `Road width: ${legacy.roadWidth}` : "",
            ].filter(Boolean),
            description: `Legacy Atlas layout containing ${legacy.plots.length} segmented plots.`,
            sellerName: "PlotsFinder",
            sellerPhone: "",
            source: "legacy",
          };
          setListing(normalizedLegacy);
        }
      } catch (error) {
        console.error("Failed to load listing details", error);
        setListing(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [plotId]);

  useEffect(() => {
    setShowSellerDetails(false);
  }, [plotId]);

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
        console.error("Failed to load wishlist on details page", error);
      }
    };

    void loadFavorites();
  }, [loggedIn]);

  useEffect(() => {
    const loadProximity = async () => {
      if (!plotId) return;
      if (listing?.source === "legacy") {
        setProximity(null);
        setProximityError(null);
        setProximityLoading(false);
        return;
      }
      setProximityLoading(true);
      setProximityError(null);
      try {
        const data = await fetchListingProximity(plotId, 5);
        setProximity(data);
      } catch (error) {
        console.error("Failed to load proximity analysis", error);
        setProximity(null);
        setProximityError(error instanceof Error ? error.message : "Unable to load nearby places");
      } finally {
        setProximityLoading(false);
      }
    };

    void loadProximity();
  }, [plotId, listing?.source]);

  const center = useMemo(() => {
    if (!listing) return [78.6569, 11.1271] as [number, number];
    const fallback = districtFallbackCenter[listing.district] || [78.6569, 11.1271];
    return [listing.longitude ?? fallback[0], listing.latitude ?? fallback[1]] as [number, number];
  }, [listing]);

  const selectedNearbyPlace = useMemo(
    () => proximity?.places.find((place) => place.id === selectedNearbyId) || null,
    [proximity, selectedNearbyId]
  );

  const galleryImages = useMemo(() => {
    if (!listing) return [];
    const candidates = [listing.imageUrl, ...(listing.images || []), ...(listing.photos || [])]
      .map((item) => resolveMediaUrl(item))
      .filter(Boolean) as string[];
    return Array.from(new Set(candidates));
  }, [listing]);

  useEffect(() => {
    setActiveImageIndex(0);
    setActiveTab("photos");
    setSelectedNearbyId(null);
    setProximityPages({});
  }, [listing?._id]);

  useEffect(() => {
    setProximityPages((current) => {
      const next: Record<string, number> = {};

      for (const group of proximity?.groups || []) {
        const totalPages = Math.max(1, Math.ceil(group.items.length / PROXIMITY_PAGE_SIZE));
        const currentPage = current[group.key] || 1;
        next[group.key] = Math.min(currentPage, totalPages);
      }

      return next;
    });
  }, [proximity]);

  useEffect(() => {
    listingRef.current = listing;
  }, [listing]);

  useEffect(() => {
    if (!listing || !mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/satellite-streets-v12",
        center,
        zoom: 14,
      });
      map.addControl(new mapboxgl.NavigationControl(), "bottom-right");
      popupRef.current = new mapboxgl.Popup({
        closeButton: true,
        closeOnClick: false,
        offset: 18,
        maxWidth: "280px",
      });
      map.on("load", () => {
        setMapReady(true);
        map.addSource("plot-point", { type: "geojson", data: toPlotFeatureCollection(center) });
        map.addLayer({
          id: "plot-point-ring",
          type: "circle",
          source: "plot-point",
          paint: {
            "circle-color": "#22c55e",
            "circle-radius": 18,
            "circle-opacity": 0.16,
            "circle-stroke-color": "#16a34a",
            "circle-stroke-width": 2,
            "circle-stroke-opacity": 0.4,
          },
        });
        map.addLayer({
          id: "plot-point-circle",
          type: "circle",
          source: "plot-point",
          paint: {
            "circle-color": "#22c55e",
            "circle-radius": 11,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 3,
          },
        });

        map.on("mouseenter", "plot-point-circle", () => {
          map.getCanvas().style.cursor = "pointer";
          plotHoverPopupRef.current?.remove();

          const popupContent = document.createElement("div");
          popupContent.className = "space-y-1";

          const currentListing = listingRef.current;
          if (!currentListing) return;

          const title = document.createElement("div");
          title.className = "text-sm font-semibold text-slate-900";
          title.textContent = currentListing.title;

          const meta = document.createElement("div");
          meta.className = "text-xs text-slate-600";
          meta.textContent = `${currentListing.locality}, ${currentListing.district}`;

          const location = document.createElement("div");
          location.className = "text-xs text-slate-500";
          location.textContent = currentListing.location;

          popupContent.appendChild(title);
          popupContent.appendChild(meta);
          popupContent.appendChild(location);

          plotHoverPopupRef.current = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            offset: 16,
            maxWidth: "280px",
          })
            .setLngLat(center)
            .setDOMContent(popupContent)
            .addTo(map);
        });

        map.on("mouseleave", "plot-point-circle", () => {
          map.getCanvas().style.cursor = "";
          plotHoverPopupRef.current?.remove();
          plotHoverPopupRef.current = null;
        });

        map.addSource("nearby-points", {
          type: "geojson",
          data: toNearbyFeatureCollection(proximity?.places || []),
        });
        map.addLayer({
          id: "nearby-points-circle",
          type: "circle",
          source: "nearby-points",
          paint: {
            "circle-color": ["coalesce", ["get", "color"], "#2563eb"],
            "circle-radius": 6,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
          },
        });
        map.addLayer({
          id: "nearby-points-selected",
          type: "circle",
          source: "nearby-points",
          paint: {
            "circle-color": ["coalesce", ["get", "color"], "#2563eb"],
            "circle-radius": 11,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 3,
            "circle-opacity": 0.28,
          },
          filter: ["==", ["get", "id"], ""],
        });

        map.on("click", "nearby-points-circle", (event) => {
          const clickedId = event.features?.[0]?.properties?.id;
          if (clickedId) {
            setSelectedNearbyId(String(clickedId));
          }
        });

        map.on("mouseenter", "nearby-points-circle", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "nearby-points-circle", () => {
          map.getCanvas().style.cursor = "";
        });
      });
      mapRef.current = map;
      return;
    }

    mapRef.current.setCenter(center);
  }, [listing, center, proximity]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.isStyleLoaded()) return;

    const plotSource = map.getSource("plot-point") as mapboxgl.GeoJSONSource | undefined;
    if (plotSource) {
      plotSource.setData(toPlotFeatureCollection(center));
    }

    const nearbySource = map.getSource("nearby-points") as mapboxgl.GeoJSONSource | undefined;
    if (nearbySource) {
      nearbySource.setData(toNearbyFeatureCollection(proximity?.places || []));
    }
  }, [center, proximity, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.getLayer("nearby-points-selected")) return;
    map.setFilter("nearby-points-selected", ["==", ["get", "id"], selectedNearbyId || ""]);
  }, [selectedNearbyId, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || activeTab !== "map") return;

    map.resize();
    animationCleanupRef.current?.();
    animationCleanupRef.current = null;

    if (selectedNearbyPlace) {
      popupRef.current?.remove();
      const targetCenter: [number, number] = [selectedNearbyPlace.longitude, selectedNearbyPlace.latitude];

      const showPopup = () => {
        const popup = popupRef.current;
        if (!popup) return;

        popup.remove();
        const popupContent = document.createElement("div");
        popupContent.className = "space-y-1";

        const title = document.createElement("div");
        title.className = "text-sm font-semibold text-slate-900";
        title.textContent = selectedNearbyPlace.name;

        const meta = document.createElement("div");
        meta.className = "text-xs text-slate-600";
        meta.textContent = `${selectedNearbyPlace.category.replace(/_/g, " ")} - ${selectedNearbyPlace.distanceKm} km away`;

        popupContent.appendChild(title);
        popupContent.appendChild(meta);

        popup
          .setLngLat(targetCenter)
          .setDOMContent(popupContent)
          .addTo(map);

        map.off("moveend", showPopup);
      };

      map.easeTo({
        center: targetCenter,
        zoom: 16.8,
        duration: 1800,
        essential: true,
        padding: 60,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      });

      map.on("moveend", showPopup);
      animationCleanupRef.current = () => {
        map.off("moveend", showPopup);
      };
      return;
    }

    popupRef.current?.remove();
    map.easeTo({ center, zoom: 14, duration: 1200, essential: true, easing: (t) => 1 - Math.pow(1 - t, 3) });
  }, [activeTab, center, selectedNearbyPlace, mapReady]);

  useEffect(() => {
    return () => {
      animationCleanupRef.current?.();
      animationCleanupRef.current = null;
      popupRef.current?.remove();
      popupRef.current = null;
      plotHoverPopupRef.current?.remove();
      plotHoverPopupRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleViewSellerDetails = () => {
    if (!listing) return;
    if (!loggedIn) {
      const redirect = encodeURIComponent(`/plot/${listing._id}`);
      navigate(`/login?redirect=${redirect}&intent=plot-view`);
      return;
    }
    if (!listing.sellerPhone && !listing.sellerEmail) {
      toast.error("Seller contact details are not available for this plot yet.");
      return;
    }
    setShowSellerDetails(true);
  };

  const handleContact = async () => {
    if (!listing) return;
    if (!listing.sellerPhone) {
      toast.error("Seller phone number is not available for this plot.");
      return;
    }
    if (!loggedIn) {
      const redirect = encodeURIComponent(`/plot/${listing._id}`);
      navigate(`/login?redirect=${redirect}&intent=plot-view`);
      return;
    }

    try {
      if (storedUser?.email) {
        await submitContact({
          name: storedUser.name || "Buyer",
          email: storedUser.email,
          phone: storedUser.phone || "",
          message: `Please share seller details for ${listing.title}.`,
          plotId: listing._id,
          requestType: "call",
        });
      }
    } catch (error) {
      console.error("Failed to record contact request", error);
    }
    window.location.href = `tel:${listing.sellerPhone}`;
  };

  const handleToggleFavorite = async () => {
    if (!listing) return;
    if (!loggedIn) {
      const redirect = encodeURIComponent(`/plot/${listing._id}`);
      navigate(`/login?redirect=${redirect}&intent=save-plot`);
      return;
    }

    try {
      const response = await toggleFavorite(listing._id);
      const nextFavoriteIds = Array.isArray(response?.favorites)
        ? response.favorites
            .map((item: string | { _id?: string }) => (typeof item === "string" ? item : item?._id))
            .filter((item): item is string => typeof item === "string" && item.length > 0)
        : [];
      setFavoriteIds(nextFavoriteIds);
      toast.success(nextFavoriteIds.includes(listing._id) ? "Saved to wishlist" : "Removed from wishlist");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Could not update wishlist");
    }
  };

  const handleToggleCompare = () => {
    if (!listing) return;
    const result = toggleCompareId(listing._id);
    if (result.limitReached) {
      toast.error(`Compare supports up to ${getCompareLimit()} listings.`);
      return;
    }
    setCompareIds(result.ids);
    toast.success(result.added ? "Added to compare" : "Removed from compare");
  };

  const handlePlaceSelect = (placeId: string) => {
    setSelectedNearbyId(placeId);
    setActiveTab("map");
    window.setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleProximityPageChange = (groupKey: string, page: number) => {
    setProximityPages((current) => ({
      ...current,
      [groupKey]: page,
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f3ed] text-foreground">
        <Header />
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-28">
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="animate-pulse rounded-[28px] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="mt-5 h-10 w-3/4 rounded bg-slate-200" />
              <div className="mt-4 h-4 w-full rounded bg-slate-200" />
              <div className="mt-6 h-[420px] rounded-[24px] bg-slate-200" />
            </div>
            <div className="space-y-5">
              <div className="animate-pulse rounded-[28px] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
                <div className="h-5 w-28 rounded bg-slate-200" />
                <div className="mt-4 h-12 w-full rounded bg-slate-200" />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="h-20 rounded-2xl bg-slate-200" />
                  <div className="h-20 rounded-2xl bg-slate-200" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!listing && recommendedPlot) {
    return <RecommendedPlotDashboard plot={recommendedPlot} />;
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#f6f3ed] text-foreground">
        <Header />
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-28">
          <h1 className="text-3xl font-bold">Listing not found</h1>
          <Link to="/buy" className="text-amber-600 underline mt-3 inline-block">Back to Listings</Link>
        </div>
      </div>
    );
  }

  const heroImage =
    galleryImages[activeImageIndex] ||
    getPlotPlaceholder(listing._id || listing.title);
  const isSaved = favoriteIds.includes(listing._id);
  const isInCompare = compareIds.includes(listing._id);

  return (
    <div className="min-h-screen bg-[#f6f3ed] text-slate-900">
      <Header />
      <section className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-20 md:pt-24 pb-10">
        <div className="mb-4 text-sm text-slate-600">
          <Link to="/" className="hover:text-amber-700">Home</Link> /{" "}
          <Link to="/buy" className="hover:text-amber-700">Plots</Link> / {listing.district} / {listing.title}
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="space-y-5">
            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-4 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <div className="mb-4 flex gap-3">
                <button
                  type="button"
                  className={`rounded-2xl px-5 py-3 text-sm font-semibold transition-colors ${
                    activeTab === "photos" ? "bg-[#343330] text-white" : "border border-[#ddd5c7] bg-white text-slate-700"
                  }`}
                  onClick={() => setActiveTab("photos")}
                >
                  Photos
                </button>
                <button
                  type="button"
                  className={`rounded-2xl px-5 py-3 text-sm font-semibold transition-colors ${
                    activeTab === "map" ? "bg-[#343330] text-white" : "border border-[#ddd5c7] bg-white text-slate-700"
                  }`}
                  onClick={() => setActiveTab("map")}
                >
                  Map
                </button>
              </div>

              <div className={activeTab === "photos" ? "block" : "hidden"} aria-hidden={activeTab !== "photos"}>
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-[24px] bg-[#ede7db]">
                    <img src={heroImage} alt={listing.title} className="h-[520px] w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent p-5">
                      <div className="flex items-end justify-between gap-4">
                        <div className="space-y-2 text-white">
                          <span className="inline-flex rounded-full bg-amber-400 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
                            {formatPlotType(listing.plotType)}
                          </span>
                          <p className="max-w-xl text-sm text-white/85">{listing.location}</p>
                        </div>
                        {galleryImages.length > 1 && (
                          <div className="rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
                            {activeImageIndex + 1} / {galleryImages.length}
                          </div>
                        )}
                      </div>
                    </div>

                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="absolute left-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white"
                          onClick={() => setActiveImageIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1))}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          className="absolute right-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white"
                          onClick={() => setActiveImageIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1))}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {galleryImages.length > 1 && (
                    <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
                      {galleryImages.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          className={`overflow-hidden rounded-2xl border-2 transition-all ${
                            index === activeImageIndex ? "border-amber-400 shadow-lg" : "border-transparent opacity-80"
                          }`}
                          onClick={() => setActiveImageIndex(index)}
                        >
                          <img src={image} alt={`${listing.title} ${index + 1}`} className="h-24 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div
                ref={mapSectionRef}
                className={activeTab === "map" ? "block scroll-mt-28" : "hidden"}
                aria-hidden={activeTab !== "map"}
              >
                <div className="space-y-4">
                  <div ref={mapContainerRef} className="h-[520px] w-full overflow-hidden rounded-[24px]" />
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4 text-sm text-slate-700">
                      <p className="font-semibold text-slate-900">Plot Location</p>
                      <p className="mt-1">{listing.location}</p>
                      <p className="mt-3 text-xs text-slate-500">
                        Nearby schools, hospitals, railway stations, bus stops, and malls are shown within a 5 km radius.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Map Focus</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {selectedNearbyPlace
                              ? `${selectedNearbyPlace.name} - ${selectedNearbyPlace.distanceKm} km away`
                              : "Select a nearby place to focus it on the map."}
                          </p>
                        </div>
                        {selectedNearbyPlace && (
                          <button
                            type="button"
                            className="text-xs font-semibold text-amber-700"
                            onClick={() => setSelectedNearbyId(null)}
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <h2 className="text-2xl font-bold">Overview</h2>
              <p className="mt-4 text-[15px] leading-7 text-slate-700">
                {listing.description || "No additional description provided for this plot."}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Area</p>
                  <p className="mt-2 text-lg font-semibold">{listing.sizeSqft} Sq.Ft</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Facing</p>
                  <p className="mt-2 text-lg font-semibold">{listing.facing}</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Approval</p>
                  <p className="mt-2 text-lg font-semibold">{normalizeApprovalType(listing.approvalType) || listing.approvalType}</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Possession</p>
                  <p className="mt-2 text-lg font-semibold">{possessionLabel[listing.possessionStatus]}</p>
                </div>
              </div>

              {(listing.amenities || []).length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold">Amenities</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(listing.amenities || []).map((item) => (
                      <span key={item} className="rounded-full border border-[#ddd5c7] bg-[#fffaf0] px-3 py-1.5 text-sm text-slate-700">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Proximity Analysis</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Nearby schools, hospitals, railway stations, bus stops, and malls within 5 km of this plot.
                  </p>
                </div>
                <div className="rounded-full border border-[#e4dccf] bg-[#faf8f3] px-4 py-2 text-sm font-semibold text-slate-700">
                  {proximity?.total ?? 0} places
                </div>
              </div>

              {proximityLoading ? (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4 text-sm text-slate-600">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Loading nearby places...
                </div>
              ) : proximityError ? (
                <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {proximityError}
                </div>
              ) : proximity && proximity.total > 0 ? (
                <div className="mt-6 space-y-5">
                  {proximity.warning && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      {proximity.warning}
                    </div>
                  )}
                  {proximity.groups.map((group) => {
                    const GroupIcon = proximityIconMap[group.key];
                    const totalPages = Math.max(1, Math.ceil(group.items.length / PROXIMITY_PAGE_SIZE));
                    const currentPage = Math.min(proximityPages[group.key] || 1, totalPages);
                    const startIndex = (currentPage - 1) * PROXIMITY_PAGE_SIZE;
                    const visibleItems = group.items.slice(startIndex, startIndex + PROXIMITY_PAGE_SIZE);
                    return (
                      <div key={group.key} className="rounded-[24px] border border-[#e4dccf] bg-[#faf8f3] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
                              style={{ backgroundColor: group.color }}
                            >
                              <GroupIcon className="h-5 w-5" />
                            </span>
                            <div>
                              <p className="font-semibold text-slate-900">{group.label}</p>
                              <p className="text-xs text-slate-500">{group.items.length} found</p>
                            </div>
                          </div>
                        </div>

                        {group.items.length > 0 ? (
                          <div className="mt-4 space-y-3">
                            {visibleItems.map((place) => (
                              <button
                                key={place.id}
                                type="button"
                                onClick={() => handlePlaceSelect(place.id)}
                                className={`w-full rounded-3xl border p-3 text-left transition-colors ${
                                  selectedNearbyId === place.id
                                    ? "border-amber-400 bg-amber-50"
                                    : "border-[#e4dccf] bg-white hover:border-amber-300 hover:bg-amber-50/40"
                                }`}
                              >
                                <div className="grid gap-4 md:grid-cols-[148px_minmax(0,1fr)] md:items-center">
                                  <div className="relative overflow-hidden rounded-[22px] bg-[#efe6d6]">
                                    <img
                                      src={getNearbyPlaceImage(place.category, place.name)}
                                      alt={place.name}
                                      className="h-28 w-full object-cover md:h-32"
                                      onError={(event) => {
                                        (event.target as HTMLImageElement).src = getNearbyPlaceFallbackImage(place.category, place.name);
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
                                    <div className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-900">
                                      <GroupIcon className="h-3.5 w-3.5" />
                                      {group.label}
                                    </div>
                                  </div>

                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <p className="font-semibold text-slate-900">{place.name}</p>
                                      <p className="mt-1 text-sm text-slate-600">{place.distanceKm} km away</p>
                                      <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                                        {proximityTaglineMap[place.category]}
                                      </p>
                                      {place.address && (
                                        <p className="mt-2 text-xs text-slate-500">{place.address}</p>
                                      )}
                                    </div>
                                    <span className="shrink-0 text-xs font-semibold text-amber-700">Show on map</span>
                                  </div>
                                </div>
                              </button>
                            ))}

                            {totalPages > 1 && (
                              <div className="flex items-center justify-center gap-4 pt-2">
                                <button
                                  type="button"
                                  onClick={() => handleProximityPageChange(group.key, currentPage - 1)}
                                  disabled={currentPage === 1}
                                  className="rounded-xl border border-[#d9cfbf] bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Previous
                                </button>
                                <span className="text-sm text-slate-600">
                                  Page {currentPage} of {totalPages}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleProximityPageChange(group.key, currentPage + 1)}
                                  disabled={currentPage === totalPages}
                                  className="rounded-xl border border-[#d9cfbf] bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Next
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="mt-4 text-sm text-slate-500">No {group.label.toLowerCase()} found in this radius.</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-6 space-y-3">
                  {proximity?.warning && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      {proximity.warning}
                    </div>
                  )}
                  <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4 text-sm text-slate-600">
                    No nearby schools, hospitals, railway stations, bus stops, or malls were found within 5 km.
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)] xl:sticky xl:top-28">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-700">
                {listing.locality}, {listing.district}
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-tight text-slate-900">{listing.title}</h1>

              <div className="mt-5 rounded-[24px] border border-[#eadfcd] bg-[#fbf6ee] p-5">
                <p className="flex items-center gap-2 text-4xl font-bold text-slate-900">
                  <Tag className="h-6 w-6 text-amber-700" /> Rs {listing.priceLakhs} L
                </p>
                <p className="mt-2 text-sm text-slate-600">Verified listing price for this plot</p>
              </div>

              <div className="mt-5 space-y-4 border-y border-[#ece4d7] py-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <Ruler className="h-5 w-5" />
                    <span>Area</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{listing.sizeSqft} Sq.Ft</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <MapPin className="h-5 w-5" />
                    <span>Plot Type</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{formatPlotType(listing.plotType)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <ShieldCheck className="h-5 w-5" />
                    <span>Approval</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{normalizeApprovalType(listing.approvalType) || listing.approvalType}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <CalendarClock className="h-5 w-5" />
                    <span>Possession</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{possessionLabel[listing.possessionStatus]}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <User className="h-5 w-5" />
                    <span>Seller</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{listing.sellerName}</span>
                </div>
              </div>

              <div className="mt-5 grid gap-3">
                <Button variant="outline" className="h-12 rounded-2xl border-[#d9cfbf]" onClick={() => void handleToggleFavorite()}>
                  {isSaved ? <HeartOff className="mr-2 h-4 w-4" /> : <Heart className="mr-2 h-4 w-4" />}
                  {isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
                </Button>
                <Button variant="outline" className="h-12 rounded-2xl border-[#d9cfbf]" onClick={handleToggleCompare}>
                  <Scale className="mr-2 h-4 w-4" />
                  {isInCompare ? "Remove from Compare" : "Add to Compare"}
                </Button>
                <Button variant="outline" className="h-12 rounded-2xl border-[#d9cfbf]" onClick={handleViewSellerDetails}>
                  View Number
                </Button>
                <Button className="h-12 rounded-2xl bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={handleContact}>
                  <Phone className="mr-2 h-4 w-4" /> Call Seller
                </Button>
              </div>

              {showSellerDetails && (
                <div className="mt-4 rounded-[24px] border border-[#eadfcd] bg-[#fbf6ee] p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Seller Details</p>
                  <div className="mt-4 space-y-3 text-sm text-slate-700">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">Owner name</span>
                      <span className="font-semibold text-slate-900">{listing.sellerName || "Not available"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">Phone</span>
                      <span className="font-semibold text-slate-900">{listing.sellerPhone || "Not available"}</span>
                    </div>
                    {listing.sellerEmail && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">Email</span>
                        <span className="break-all font-semibold text-slate-900">{listing.sellerEmail}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={handleContact}>
                        <Phone className="mr-2 h-4 w-4" /> Contact Seller
                      </Button>
                      {listing.sellerEmail && (
                        <Button variant="outline" className="border-[#d9cfbf]" asChild>
                          <a href={`mailto:${listing.sellerEmail}`}>Send Email</a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {!loggedIn && (
                <p className="mt-3 text-xs text-slate-500">
                  {listing.sellerPhone
                    ? "Login is required before seller contact details are revealed."
                    : "Seller contact is not available for this legacy Atlas plot."}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default PlotDetailsPage;
