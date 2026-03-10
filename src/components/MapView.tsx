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

const toFeatureCollection = (items: MapListing[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: items.map((item) => {
    const fallback = DISTRICT_CENTERS[item.district] || [78.6569, 11.1271];
    const lng = typeof item.longitude === "number" ? item.longitude : fallback[0];
    const lat = typeof item.latitude === "number" ? item.latitude : fallback[1];
    return {
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: {
        id: item._id,
        title: item.title,
        locality: item.locality,
        district: item.district,
        priceLakhs: item.priceLakhs,
      },
    };
  }),
});

const MapView = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [params, setParams] = useSearchParams();

  const [district, setDistrict] = useState(params.get("district") || "all");
  const [query, setQuery] = useState(params.get("q") || "");
  const [allListings, setAllListings] = useState<MapListing[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const listings = useMemo(() => {
    return allListings
      .filter((item) => (district === "all" ? true : item.district === district))
      .filter((item) => {
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        return [item.title, item.locality, item.district, item.location]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(q));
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
    load();
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;
    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center: [78.6569, 11.1271],
      zoom: 6.2,
      minZoom: 5.6,
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.on("load", () => {
      map.addSource("listing-points", { type: "geojson", data: toFeatureCollection([]) });
      map.addLayer({
        id: "listing-points-circle",
        type: "circle",
        source: "listing-points",
        paint: {
          "circle-color": "#f59e0b",
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.8,
          "circle-radius": 7,
        },
      });

      map.on("click", "listing-points-circle", (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (id) setSelectedId(String(id));
      });

      map.on("mouseenter", "listing-points-circle", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "listing-points-circle", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    return () => map.remove();
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource("listing-points")) return;
    const src = map.getSource("listing-points") as mapboxgl.GeoJSONSource;
    src.setData(toFeatureCollection(listings));
  }, [listings]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedListing) return;
    const fallback = DISTRICT_CENTERS[selectedListing.district] || [78.6569, 11.1271];
    const lng = typeof selectedListing.longitude === "number" ? selectedListing.longitude : fallback[0];
    const lat = typeof selectedListing.latitude === "number" ? selectedListing.latitude : fallback[1];
    map.flyTo({ center: [lng, lat], zoom: 14, duration: 1000 });
  }, [selectedListing]);

  const applySearch = () => {
    const next = new URLSearchParams();
    if (district !== "all") next.set("district", district);
    if (query.trim()) next.set("q", query.trim());
    setParams(next);
  };

  return (
    <div
      className="relative flex bg-[#f4f4f4]"
      style={{ height: "calc(100vh - var(--header-height-active))" }}
    >
      <div className="flex-1 relative">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-4 right-4 md:right-auto z-10 bg-white border border-slate-200 backdrop-blur rounded-xl p-3 shadow-xl"
        >
          <div className="grid md:grid-cols-[1fr_220px_auto] gap-2 md:min-w-[760px]">
            <div className="flex items-center gap-2 bg-[#f4f4f4] rounded-lg px-3">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, locality, district"
                className="border-0 bg-transparent focus-visible:ring-0 text-foreground"
              />
            </div>
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger className="bg-[#f4f4f4] border-slate-200 text-foreground">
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
            <Button onClick={applySearch} className="bg-amber-400 text-slate-950 hover:bg-amber-300">Search</Button>
          </div>
        </motion.div>

        <div ref={mapContainer} className="w-full h-full" />
      </div>

      <div className="w-[390px] max-w-[46vw] bg-white border-l border-slate-200 shadow-xl flex flex-col text-foreground">
        <div className="p-4 border-b border-slate-200 bg-white">
          <h3 className="font-semibold flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-300" />
            Plots on Map
          </h3>
          <p className="text-xs text-muted-foreground mt-1">{listings.length} approved listings with map location.</p>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {listings.map((plot) => (
              <div
                key={plot._id}
                className={`w-full text-left border rounded-xl p-3 transition-colors ${
                  selectedId === plot._id
                    ? "border-amber-400/70 bg-amber-400/10"
                    : "border-slate-200 hover:border-amber-400/50 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1 gap-2">
                  <p className="font-semibold line-clamp-1">{plot.title}</p>
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                    Rs {plot.priceLakhs} L
                  </span>
                </div>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {plot.locality}, {plot.district}
                </p>
                <p className="text-sm mt-1 text-slate-700">{plot.sizeSqft} sqft • {plot.plotType}</p>
                <div className="mt-2 flex items-center justify-between">
                  <button onClick={() => setSelectedId(plot._id)} className="text-xs text-slate-700 hover:text-foreground">
                    Focus on map
                  </button>
                  <Link to={`/plots/${plot._id}`} className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200">
                    View Details <ArrowRight className="w-3 h-3" />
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


