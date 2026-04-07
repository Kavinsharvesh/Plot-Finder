import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Search, MapPin, Layers, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fetchListings } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

interface MapListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  location: string;
  priceLakhs: number;
  sizeSqft: number;
  plotType: string;
  imageUrl?: string;
  images?: string[];
  photos?: string[];
  latitude?: number;
  longitude?: number;
}

const DISTRICT_CENTERS: Record<string, [number, number]> = {
  Ariyalur: [79.0756, 11.1398],
  Chengalpattu: [79.9812, 12.6819],
  Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168],
  Cuddalore: [79.7583, 11.7447],
  Dharmapuri: [78.157, 12.1277],
  Dindigul: [77.9803, 10.3673],
  Erode: [77.7172, 11.341],
  Kallakurichi: [78.9647, 11.738],
  Kanchipuram: [79.7036, 12.8342],
  Kanniyakumari: [77.5385, 8.0883],
  Karur: [78.0824, 10.9601],
  Krishnagiri: [78.2207, 12.5186],
  Madurai: [78.1198, 9.9252],
  Mayiladuthurai: [79.655, 11.1035],
  Nagapattinam: [79.8449, 10.7656],
  Namakkal: [78.1674, 11.2194],
  Nilgiris: [76.695, 11.4916],
  Perambalur: [78.8781, 11.2333],
  Pudukkottai: [78.8214, 10.3797],
  Ramanathapuram: [78.8567, 9.3639],
  Ranipet: [79.3333, 12.9333],
  Salem: [78.146, 11.6643],
  Sivagangai: [78.4809, 9.847],
  Tenkasi: [77.3152, 8.959],
  Thanjavur: [79.1378, 10.7867],
  Theni: [77.4768, 10.0104],
  Thoothukudi: [78.1348, 8.7642],
  Tiruchirappalli: [78.6932, 10.7905],
  Tirunelveli: [77.7052, 8.7139],
  Tirupathur: [78.5686, 12.495],
  Tiruppur: [77.3411, 11.1085],
  Tiruvallur: [79.9089, 13.1439],
  Tiruvannamalai: [79.0747, 12.2253],
  Tiruvarur: [79.636, 10.7722],
  Vellore: [79.1333, 12.9165],
  Viluppuram: [79.4861, 11.9401],
  Virudhunagar: [77.9579, 9.586],
};

const DEFAULT_MAP_CENTER: [number, number] = [78.6569, 11.1271];
const DEFAULT_MAP_ZOOM = 6.2;
const CAMERA_EASING = (t: number) => 1 - Math.pow(1 - t, 3);

const normalizeText = (value?: string | number | null) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const isDistrictSearch = (query: string) => {
  if (!query) return false;
  return tamilNaduDistricts.some((district) => {
    const normalizedDistrict = normalizeText(district);
    return normalizedDistrict.includes(query) || query.includes(normalizedDistrict);
  });
};

const getListingCoordinates = (item: MapListing): [number, number] => {
  const fallback = DISTRICT_CENTERS[item.district] || [78.6569, 11.1271];
  const lng = typeof item.longitude === "number" && Number.isFinite(item.longitude) ? item.longitude : fallback[0];
  const lat = typeof item.latitude === "number" && Number.isFinite(item.latitude) ? item.latitude : fallback[1];
  return [lng, lat];
};

const hasExactCoordinates = (item: MapListing) =>
  typeof item.longitude === "number" &&
  Number.isFinite(item.longitude) &&
  typeof item.latitude === "number" &&
  Number.isFinite(item.latitude);

const getListingImage = (item: MapListing) => {
  const candidates = [item.imageUrl, ...(item.images || []), ...(item.photos || [])]
    .map((value) => resolveMediaUrl(value))
    .filter(Boolean) as string[];
  return candidates[0];
};

const toFeatureCollection = (items: MapListing[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: items.map((item) => {
    const [lng, lat] = getListingCoordinates(item);
    return {
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: {
        id: item._id,
        title: item.title,
        locality: item.locality,
        district: item.district,
        priceLakhs: item.priceLakhs,
        hasExactLocation: hasExactCoordinates(item),
      },
    };
  }),
});

const getBoundsForListings = (items: MapListing[]) => {
  const bounds = new mapboxgl.LngLatBounds();
  items.forEach((item) => {
    const [lng, lat] = getListingCoordinates(item);
    bounds.extend([lng, lat]);
  });
  return bounds;
};

const MapView = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const hasAutoFitRef = useRef(false);
  const [params, setParams] = useSearchParams();

  const [district, setDistrict] = useState(params.get("district") || "all");
  const [query, setQuery] = useState(params.get("q") || "");
  const [allListings, setAllListings] = useState<MapListing[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const plotIdParam = params.get("plotId");

  const listings = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    const normalizedDistrict = normalizeText(district);
    const districtDrivenSearch = isDistrictSearch(normalizedQuery);

    return allListings
      .filter((item) =>
        normalizedDistrict === "all" || districtDrivenSearch
          ? true
          : normalizeText(item.district) === normalizedDistrict
      )
      .filter((item) => {
        if (!normalizedQuery) return true;
        return [item.title, item.locality, item.district, item.location, item.plotType]
          .some((value) => normalizeText(value).includes(normalizedQuery));
      });
  }, [allListings, district, query]);

  const selectedListing = useMemo(
    () => listings.find((item) => item._id === selectedId) || null,
    [listings, selectedId]
  );

  useEffect(() => {
    const load = async () => {
      try {
        const rows = await fetchListings({ status: "approved", limit: 500 });
        setAllListings(Array.isArray(rows) ? rows : []);
      } catch (error) {
        console.error("Failed to load listings for map", error);
        setAllListings([]);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      minZoom: 5.6,
    });

    mapRef.current = map;
    popupRef.current = new mapboxgl.Popup({
      closeButton: true,
      closeOnClick: false,
      offset: 18,
      maxWidth: "290px",
    });
    popupRef.current.on("close", () => {
      setSelectedId(null);
    });

    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.on("load", () => {
      map.addSource("listing-points", { type: "geojson", data: toFeatureCollection([]) });
      map.addLayer({
        id: "listing-points-circle",
        type: "circle",
        source: "listing-points",
        paint: {
          "circle-color": [
            "case",
            ["boolean", ["get", "hasExactLocation"], false],
            "#f59e0b",
            "#94a3b8",
          ],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.8,
          "circle-radius": 7,
        },
      });

      map.on("click", "listing-points-circle", (event) => {
        const id = event.features?.[0]?.properties?.id;
        if (id) setSelectedId(String(id));
      });

      map.on("click", (event) => {
        const features = map.queryRenderedFeatures(event.point, {
          layers: ["listing-points-circle"],
        });
        if (!features.length) {
          setSelectedId(null);
        }
      });

      map.on("mouseenter", "listing-points-circle", () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", "listing-points-circle", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource("listing-points")) return;
    const source = map.getSource("listing-points") as mapboxgl.GeoJSONSource;
    source.setData(toFeatureCollection(listings));
  }, [listings]);

  useEffect(() => {
    if (!plotIdParam || listings.length === 0) return;
    const exists = listings.some((item) => item._id === plotIdParam);
    if (exists) setSelectedId(plotIdParam);
  }, [plotIdParam, listings]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("listing-points-circle")) return;

    map.setPaintProperty("listing-points-circle", "circle-radius", [
      "case",
      ["==", ["get", "id"], selectedId || ""],
      10,
      7,
    ]);
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || selectedId) return;

    if (listings.length === 0) {
      map.easeTo({
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
        duration: hasAutoFitRef.current ? 1400 : 0,
        essential: true,
        easing: CAMERA_EASING,
      });
      hasAutoFitRef.current = true;
      return;
    }

    if (listings.length === 1) {
      map.flyTo({
        center: getBoundsForListings(listings).getCenter(),
        zoom: 14,
        duration: hasAutoFitRef.current ? 1400 : 0,
        essential: true,
        curve: 1.3,
        speed: 0.8,
      });
      hasAutoFitRef.current = true;
      return;
    }

    map.fitBounds(getBoundsForListings(listings), {
      padding: { top: 120, right: 440, bottom: 80, left: 80 },
      maxZoom: 14,
      duration: hasAutoFitRef.current ? 1500 : 0,
      essential: true,
      linear: false,
      easing: CAMERA_EASING,
    });
    hasAutoFitRef.current = true;
  }, [listings, selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedListing) return;

    const [lng, lat] = getListingCoordinates(selectedListing);
    map.flyTo({
      center: [lng, lat],
      zoom: hasExactCoordinates(selectedListing) ? 14 : 11.8,
      duration: 1500,
      essential: true,
      curve: 1.35,
      speed: 0.75,
      offset: [-120, 0],
    });
  }, [selectedListing]);

  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;

    if (!selectedListing) {
      popup.remove();
      return;
    }

    const [lng, lat] = getListingCoordinates(selectedListing);
    const imageUrl = getListingImage(selectedListing);

    const root = document.createElement("div");
    root.className = "overflow-hidden rounded-2xl bg-white text-slate-900";

    if (imageUrl) {
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = selectedListing.title;
      image.className = "h-32 w-full object-cover";
      root.appendChild(image);
    }

    const content = document.createElement("div");
    content.className = "p-3";

    const title = document.createElement("p");
    title.className = "text-sm font-semibold";
    title.textContent = selectedListing.title;
    content.appendChild(title);

    const location = document.createElement("p");
    location.className = "mt-1 text-xs text-slate-500";
    location.textContent = `${selectedListing.locality}, ${selectedListing.district}`;
    content.appendChild(location);

    const details = document.createElement("p");
    details.className = "mt-2 text-xs text-slate-600";
    details.textContent = `${selectedListing.sizeSqft} sqft • Rs ${selectedListing.priceLakhs} L`;
    content.appendChild(details);

    const action = document.createElement("a");
    action.href = `/plot/${selectedListing._id}`;
    action.className =
      "mt-3 inline-flex items-center rounded-xl bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950 no-underline";
    action.textContent = "View Details";
    content.appendChild(action);

    root.appendChild(content);
    popup.setLngLat([lng, lat]).setDOMContent(root).addTo(map);
  }, [selectedListing]);

  const applySearch = () => {
    const next = new URLSearchParams();
    if (district !== "all") next.set("district", district);
    if (query.trim()) next.set("q", query.trim());
    setParams(next);
    setSelectedId(null);
  };

  return (
    <div
      className="relative flex bg-[#f4f4f4]"
      style={{ height: "calc(100vh - var(--header-height-active))" }}
    >
      <div className="relative flex-1">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-4 right-4 z-10 rounded-xl border border-slate-200 bg-white p-3 shadow-xl backdrop-blur md:right-auto"
        >
          <div className="grid gap-2 md:min-w-[760px] md:grid-cols-[1fr_220px_auto]">
            <div className="flex items-center gap-2 rounded-lg bg-[#f4f4f4] px-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, locality, district"
                className="border-0 bg-transparent text-foreground focus-visible:ring-0"
              />
            </div>
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger className="border-slate-200 bg-[#f4f4f4] text-foreground">
                <SelectValue placeholder="District" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">All Tamil Nadu Districts</SelectItem>
                {tamilNaduDistricts.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={applySearch} className="bg-amber-400 text-slate-950 hover:bg-amber-300">
              Search
            </Button>
          </div>
        </motion.div>

        <div ref={mapContainer} className="h-full w-full" />
      </div>

      <div className="flex w-[390px] max-w-[46vw] flex-col border-l border-slate-200 bg-white text-foreground shadow-xl">
        <div className="border-b border-slate-200 bg-white p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Layers className="h-4 w-4 text-amber-500" />
            Plots on Map
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {listings.length} approved listings shown on the map.
          </p>
        </div>

        <ScrollArea className="flex-1">
          <div className="space-y-3 p-4">
            {listings.map((plot) => (
              <div
                key={plot._id}
                className={`rounded-xl border p-3 transition-colors ${
                  selectedId === plot._id
                    ? "border-amber-400/70 bg-amber-400/10"
                    : "border-slate-200 hover:border-amber-400/50 hover:bg-slate-100"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="line-clamp-1 font-semibold">{plot.title}</p>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-700">
                    Rs {plot.priceLakhs} L
                  </span>
                </div>

                <p className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {plot.locality}, {plot.district}
                </p>

                <p className="mt-1 text-sm text-slate-700">
                  {plot.sizeSqft} sqft • {plot.plotType}
                </p>

                {!hasExactCoordinates(plot) && (
                  <p className="mt-1 text-xs text-amber-700">
                    Exact plot coordinates are missing, so this marker uses the district center.
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between">
                  <button
                    onClick={() => setSelectedId(plot._id)}
                    className="text-xs text-slate-700 hover:text-foreground"
                  >
                    Focus on map
                  </button>
                  <Link
                    to={`/plot/${plot._id}`}
                    className="inline-flex items-center gap-1 text-xs text-amber-700 hover:text-amber-800"
                  >
                    View Details <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}

            {listings.length === 0 && (
              <div className="p-6 text-center text-muted-foreground">
                No listings for this filter. Try another district or search.
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default MapView;
