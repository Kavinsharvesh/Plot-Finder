import { motion, useInView } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Ruler } from "lucide-react";
import { tnSamplePlots } from "@/data/tnMarketplace";

const zones = ["All", "Residential", "Commercial", "Farm"];

const FeaturedPlots = () => {
  const [activeZone, setActiveZone] = useState("All");
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  const filtered = useMemo(() => {
    if (activeZone === "All") return tnSamplePlots;
    return tnSamplePlots.filter(
      (plot) => plot.plotType.toLowerCase() === activeZone.toLowerCase()
    );
  }, [activeZone]);

  const display = filtered.slice(0, 4);

  return (
    <section id="featured" className="py-20 md:py-28 bg-gradient-to-b from-white to-slate-50 relative overflow-hidden">
      <div className="absolute top-20 right-0 w-96 h-96 rounded-full bg-accent/5 blur-3xl" />

      <div className="container-custom relative">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {display.map((plot, index) => (
            <motion.div
              key={plot.id}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 + index * 0.08 }}
              className="card-premium overflow-hidden"
            >
              <img src={plot.image} alt={plot.title} className="h-52 w-full object-cover" />
              <div className="p-4 bg-white">
                <p className="text-sm font-semibold text-accent uppercase">{plot.plotType}</p>
                <h3 className="font-bold text-lg mt-1 line-clamp-1 text-foreground">{plot.title}</h3>
                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {plot.area}, {plot.district}
                </p>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <Ruler className="w-3.5 h-3.5" />
                  {plot.sizeSqft} Sq.Ft
                </p>
                <p className="text-2xl font-bold mt-3">Rs {plot.priceLakhs} L</p>
                <Link
                  to={`/plots/${plot.id}`}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-accent"
                >
                  View Details <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link to="/buy" className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90">
            View All Listings
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedPlots;

