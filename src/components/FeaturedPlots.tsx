import { motion, useInView } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, ArrowRight, Ruler, Loader2 } from "lucide-react";
import { tnSamplePlots } from "@/data/tnMarketplace";
import { fetchLegacyPlots, fetchListings, type LegacyPlotLocation } from "@/lib/api";
import { getPlotPlaceholder, resolveMediaUrl } from "@/lib/media";

const zones = ["All", "Residential", "Commercial", "Agricultural", "Farm"];

interface APIListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  imageUrl?: string;
  images?: string[];
  status: string;
}

interface LegacyPlotCard {
  _id: string;
  name: string;
  district: string;
  village?: string;
  taluk?: string;
  plots: Array<{
    plotNo: number;
    sqft: number;
    cent: number;
    status: "available" | "sold" | "reserved";
    price?: string;
  }>;
}

// Normalize both API and local data to a common shape
interface DisplayPlot {
  id: string;
  title: string;
  district: string;
  area: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  image?: string;
  source: "api" | "local";
}

const FeaturedPlots = () => {
  const navigate = useNavigate();
  const [activeZone, setActiveZone] = useState("All");
  const [apiPlots, setApiPlots] = useState<DisplayPlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  // Fetch approved listings from API
  useEffect(() => {
    const load = async () => {
      try {
        const [listings, legacyPlots] = await Promise.all([
          fetchListings({ status: "approved", limit: 20 }),
          fetchLegacyPlots({ limit: 20 }),
        ]);

        const listingCards = Array.isArray(listings)
          ? listings.map((l: APIListing) => ({
              id: l._id,
              title: l.title,
              district: l.district,
              area: l.locality,
              plotType: l.plotType,
              sizeSqft: l.sizeSqft,
              priceLakhs: l.priceLakhs,
              image:
                l.imageUrl
                  ? resolveMediaUrl(l.imageUrl)
                  : l.images && l.images.length > 0
                  ? resolveMediaUrl(l.images[0])
                  : undefined,
              source: "api" as const,
            }))
          : [];

        const legacyCards = Array.isArray(legacyPlots)
          ? legacyPlots
              .map((plot: LegacyPlotLocation | LegacyPlotCard) => {
                const availablePlot = plot.plots?.find((item) => item.status === "available") || plot.plots?.[0];
                if (!availablePlot) return null;

                const parsedPrice = Number(String(availablePlot.price || "").replace(/[^\d.]/g, ""));
                return {
                  id: plot._id,
                  title: plot.name,
                  district: plot.district,
                  area: plot.village || plot.taluk || plot.district,
                  plotType: "residential",
                  sizeSqft: availablePlot.sqft,
                  priceLakhs: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : Math.round(availablePlot.cent * 12),
                  source: "api" as const,
                };
              })
              .filter(Boolean) as DisplayPlot[]
          : [];

        const mergedById = new Map<string, DisplayPlot>();
        [...listingCards, ...legacyCards].forEach((plot) => mergedById.set(plot.id, plot));
        setApiPlots(Array.from(mergedById.values()));
      } catch (err) {
        console.warn("Could not fetch API listings for featured section, using local data");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  // Local fallback data
  const localPlots: DisplayPlot[] = useMemo(
    () =>
      tnSamplePlots.slice(0, 8).map((plot) => ({
        id: plot.id,
        title: plot.title,
        district: plot.district,
        area: plot.area,
        plotType: plot.plotType,
        sizeSqft: plot.sizeSqft,
        priceLakhs: plot.priceLakhs,
        image: plot.image,
        source: "local" as const,
      })),
    []
  );

  // Merge: API plots first, pad with local data to reach at least 8
  const allPlots = useMemo(() => {
    const merged = [...apiPlots];
    const neededFromLocal = Math.max(0, 8 - merged.length);
    if (neededFromLocal > 0) {
      merged.push(...localPlots.slice(0, neededFromLocal));
    }
    return merged;
  }, [apiPlots, localPlots]);

  // Filter by zone
  const filtered = useMemo(() => {
    if (activeZone === "All") return allPlots;
    return allPlots.filter(
      (plot) => plot.plotType.toLowerCase() === activeZone.toLowerCase()
    );
  }, [activeZone, allPlots]);

  const display = filtered.slice(0, 8);

  return (
    <section id="featured" className="py-20 md:py-28 bg-gradient-to-b from-white to-slate-50 relative overflow-hidden">
      <div className="absolute top-20 right-0 w-96 h-96 rounded-full bg-accent/5 blur-3xl" />

      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 relative">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="section-title mb-3 text-foreground">Hot Selling Plot Layouts in Tamil Nadu</h2>
          <p className="section-subtitle mx-auto text-muted-foreground">
            Verified plot listings with map-ready segmented inventory and seller contact support.
          </p>
          {apiPlots.length > 0 && (
            <span className="inline-flex items-center gap-1 mt-3 text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {apiPlots.length} live listing{apiPlots.length !== 1 ? "s" : ""} from real sellers
            </span>
          )}
        </motion.div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {zones.map((zone) => (
            <button
              key={zone}
              className={`zone-tab text-sm ${activeZone === zone ? "zone-tab-active" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"}`}
              onClick={() => setActiveZone(zone)}
            >
              {zone}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {display.map((plot, index) => (
              <motion.div
                key={plot.id}
                initial={{ opacity: 0, y: 20 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.2 + index * 0.08 }}
                className="card-premium group overflow-hidden cursor-pointer"
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/plot/${plot.id}`)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navigate(`/plot/${plot.id}`);
                  }
                }}
              >
                {/* Image */}
                <div className="h-52 w-full bg-gradient-to-br from-slate-200 to-slate-300 relative overflow-hidden">
                  {plot.image ? (
                    <img
                      src={plot.image}
                      alt={plot.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getPlotPlaceholder(plot.id || plot.title);
                      }}
                    />
                  ) : (
                    <img
                      src={getPlotPlaceholder(plot.id || plot.title)}
                      alt={plot.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  {/* API badge */}
                  {plot.source === "api" && (
                    <span className="absolute top-2 right-2 text-[10px] font-semibold bg-emerald-500 text-white px-2 py-0.5 rounded-full shadow-sm">
                      LIVE
                    </span>
                  )}
                  {/* Plot type badge */}
                  <span className="absolute top-2 left-2 text-[10px] font-semibold bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full capitalize">
                    {plot.plotType}
                  </span>
                </div>

                {/* Details */}
                <div className="p-4 bg-white">
                  <h3 className="font-bold text-lg mt-1 line-clamp-1 text-foreground">{plot.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {plot.area}, {plot.district}
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <Ruler className="w-3.5 h-3.5" />
                    {plot.sizeSqft.toLocaleString()} Sq.Ft
                  </p>
                  <p className="text-2xl font-bold mt-3">
                    ₹{plot.priceLakhs} <span className="text-sm text-muted-foreground font-normal">Lakhs</span>
                  </p>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      navigate(`/plot/${plot.id}`);
                    }}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition-colors hover:text-accent"
                  >
                    View Details <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {display.length === 0 && !isLoading && (
          <p className="text-center text-muted-foreground py-12">
            No plots found in this category. Try "All" to see all listings.
          </p>
        )}

        <div className="text-center mt-10">
          <Link to="/buy" className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90 transition-colors">
            View All Listings
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedPlots;
