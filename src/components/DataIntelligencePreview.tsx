import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BarChart3, BrainCircuit, MapPin, Sparkles, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { fetchDataIntelligence, type DataIntelligenceResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";

const previewCards = [
  {
    icon: TrendingUp,
    title: "Price Radar",
    description: "Track district-level pricing movement, supply bands, and premium clusters.",
  },
  {
    icon: BrainCircuit,
    title: "Demand Signals",
    description: "See where active inventory, approvals, and buyer-fit opportunities are converging.",
  },
  {
    icon: MapPin,
    title: "Location Intelligence",
    description: "Turn every district into a map-first shortlist with geo-ready listing coordinates.",
  },
];

const DataIntelligencePreview = () => {
  const [data, setData] = useState<DataIntelligenceResponse | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetchDataIntelligence();
        if (active) {
          setData(response);
        }
      } catch {
        if (active) {
          setData(null);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const topCity = data?.topCities?.[0];

  return (
    <section className="py-20 md:py-28 bg-[#0b1220] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.14),_transparent_28%),radial-gradient(circle_at_bottom_left,_rgba(14,165,233,0.16),_transparent_30%)]" />
      <div className="absolute top-0 left-0 right-0 h-px bg-white/10" />

      <div className="container-custom relative space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end"
        >
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-[0.24em] text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Data Intelligence
            </div>
            <div className="space-y-4">
              <h2 className="max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
                A market intelligence layer that belongs on the home page.
              </h2>
              <p className="max-w-2xl text-base text-white/70 md:text-lg">
                Pricing, district demand, approvals, and inventory signals are already flowing through the platform.
                This section brings that intelligence forward so buyers and sellers see the market pulse immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/data-intelligence">
                <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-semibold">
                  Explore Intelligence
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/recommendations">
                <Button
                  variant="outline"
                  className="border-white/10 bg-white/5 text-white/90 transition-colors duration-200 hover:border-white/15 hover:bg-white/[0.08] hover:text-white"
                >
                  Open Recommendations
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Tracked Plots</p>
              <p className="mt-3 text-4xl font-bold">{data?.totalPlots ?? "--"}</p>
              <p className="mt-2 text-sm text-white/60">Live inventory intelligence powering the dashboard.</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Top District</p>
              <p className="mt-3 text-2xl font-bold">{topCity?.city || data?.mostCommonCity || "--"}</p>
              <p className="mt-2 text-sm text-white/60">
                {topCity ? `${topCity.count} listings • Avg INR ${topCity.avgPriceLakhs} L` : "Waiting for market data"}
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Avg Ticket Size</p>
              <p className="mt-3 text-4xl font-bold">{data?.averagePrice ? `${data.averagePrice}L` : "--"}</p>
              <p className="mt-2 text-sm text-white/60">A fast benchmark for buyers entering the market.</p>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-3">
          {previewCards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rounded-3xl border border-white/10 bg-white/[0.04] p-6"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold">{card.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/65">{card.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default DataIntelligencePreview;
