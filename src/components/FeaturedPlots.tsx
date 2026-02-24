import { useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { MapPin, ArrowRight, Loader2, Home, Maximize2 } from "lucide-react";
import { Link } from "react-router-dom";
import { fetchFeaturedProperties, type Property } from "@/lib/api";

const zones = ["All", "Land", "Residential", "Commercial", "Farm"];

const FeaturedPlots = () => {
  const [activeZone, setActiveZone] = useState("All");
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchFeaturedProperties(8);
        setProperties(data);
      } catch {
        // API unavailable — show empty state
        setProperties([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  // Filter by zone
  const filteredProperties = activeZone === "All"
    ? properties
    : properties.filter(p => {
      const type = p.propertyType?.toLowerCase() || '';
      const zone = activeZone.toLowerCase();
      if (zone === 'farm') return type === 'farm';
      return type === zone;
    });

  const displayProperties = filteredProperties.slice(0, 4);

  const formatPrice = (p: Property) => {
    if (p.priceFormatted) return p.priceFormatted;
    if (p.price) return `$${p.price.toLocaleString()}`;
    return "Price on request";
  };

  if (!isLoading && properties.length === 0) {
    return (
      <section id="featured" className="py-20 bg-slate-100">
        <div className="container-custom">
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="bg-white rounded-3xl p-8 md:p-12 shadow-elevated text-center"
          >
            <h2 className="section-title mb-4">Hot Properties</h2>
            <p className="section-subtitle mb-6">
              No properties loaded yet. Visit the Buy page and click "Fetch New Data" to load real-time listings.
            </p>
            <Link to="/buy">
              <button className="btn-gold px-8 py-3 rounded-xl font-semibold inline-flex items-center gap-2">
                Browse Properties
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section id="featured" className="py-20 bg-slate-100">
      <div className="container-custom">
        {/* Header Card */}
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="bg-white rounded-3xl p-8 md:p-12 shadow-elevated mb-10"
        >
          <h2 className="section-title mb-4">Hot Properties on the Market</h2>
          <p className="section-subtitle">
            Explore the latest real estate listings with real-time pricing and verified data
            from live market sources. Find your next investment opportunity today.
          </p>
        </motion.div>

        {/* Zone Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-wrap gap-3 mb-10"
        >
          {zones.map((zone) => (
            <button
              key={zone}
              onClick={() => setActiveZone(zone)}
              className={`zone-tab ${activeZone === zone ? "zone-tab-active" : "bg-white hover:bg-slate-50"
                }`}
            >
              {zone}
            </button>
          ))}
        </motion.div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
            <span className="ml-3 text-muted-foreground">Loading featured properties...</span>
          </div>
        )}

        {/* Properties Grid */}
        {!isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayProperties.map((property, index) => (
              <motion.div
                key={property._id}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                className="card-elevated overflow-hidden group cursor-pointer"
              >
                {/* Image Container */}
                <div className="relative h-56 overflow-hidden">
                  <span className="plot-rank">{index + 1}</span>
                  {property.imageUrl ? (
                    <img
                      src={property.imageUrl}
                      alt={property.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&h=400&fit=crop";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                      <Home className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                {/* Info */}
                <div className="p-5">
                  <h3 className="font-bold text-lg text-foreground mb-2 group-hover:text-accent transition-colors line-clamp-1">
                    {property.title}
                  </h3>
                  <div className="flex items-center gap-1 text-muted-foreground text-sm mb-2">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    <span className="line-clamp-1">
                      {property.city && property.state
                        ? `${property.city}, ${property.state}`
                        : property.address || 'Location available'}
                    </span>
                  </div>
                  {property.lotSize && (
                    <div className="flex items-center gap-1 text-muted-foreground text-xs mb-2">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>{property.lotSize}</span>
                    </div>
                  )}
                  <p className="font-bold text-foreground text-lg">{formatPrice(property)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* View More */}
        {!isLoading && displayProperties.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={isInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="text-center mt-10"
          >
            <Link
              to="/buy"
              className="inline-flex items-center gap-2 text-foreground font-semibold hover:text-accent transition-colors group"
            >
              View All Properties
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default FeaturedPlots;
