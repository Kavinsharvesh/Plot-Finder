import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { RecommendedTNPlot } from "@/lib/api";

interface PlotCardProps {
  plot: RecommendedTNPlot;
  index: number;
  isHighlighted: boolean;
  onSelect: (plotKey: string) => void;
}

const getPlotKey = (plot: RecommendedTNPlot, index: number) =>
  plot._id || `${plot.area}-${plot.lat}-${plot.lng}-${index}`;

const PlotCard = ({ plot, index, isHighlighted, onSelect }: PlotCardProps) => {
  const navigate = useNavigate();
  const plotKey = getPlotKey(plot, index);
  const priceLakhs = Math.round((plot.price || 0) / 100000);
  const matchPercent = Math.round((plot.match_score || plot.similarity_score) * 100);
  const location = [plot.city, plot.area].filter(Boolean).join(", ");

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      className="h-full"
      onClick={() => onSelect(plotKey)}
    >
      <Card
        className={`group h-full overflow-hidden border bg-white transition-all duration-300 ${
          isHighlighted
            ? "border-amber-400 shadow-[0_20px_42px_-22px_rgba(245,158,11,0.45)]"
            : "border-slate-200 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.3)]"
        } hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_22px_48px_-26px_rgba(15,23,42,0.38)]`}
      >
        <CardContent className="h-full p-0">
          <div className="flex h-full flex-col">
            <div className="relative min-h-[208px] overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.22),_transparent_32%),radial-gradient(circle_at_left,_rgba(56,189,248,0.16),_transparent_30%)]" />
              <div className="relative flex h-full flex-col justify-between p-5 text-white">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-400/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-100">
                    Smart Match
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">
                    Top {index + 1}
                  </span>
                </div>

                <div className="space-y-3">
                  <h3 className="line-clamp-2 text-[1.05rem] font-semibold leading-tight md:text-[1.15rem]">
                    {plot.area || "Recommended Plot"}
                  </h3>
                  <p className="flex items-center gap-2 text-sm text-white/72">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {plot.city}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">Price</p>
                    <p className="mt-2 text-3xl font-bold leading-none">Rs {priceLakhs} L</p>
                  </div>
                  <div className="rounded-2xl bg-black/20 px-3 py-2 text-right backdrop-blur-sm">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">Match</p>
                    <p className="mt-1 text-lg font-semibold text-amber-300">{matchPercent}%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex h-full min-h-0 flex-col justify-between gap-5 p-5">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">Area</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{plot.area_sqft || 0} sqft</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">Distance</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{plot.distance.toFixed(2)} km</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">Source</p>
                    <p className="mt-2 truncate text-base font-semibold text-slate-950">{plot.source || "Atlas"}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">Location</p>
                  <p className="text-sm leading-6 text-slate-600">{location}</p>
                  <p className="line-clamp-2 text-sm leading-6 text-slate-500">
                    {`${plot.area || "Recommended plot"} in ${plot.city || "Tamil Nadu"} - matched to your budget and location`}
                  </p>
                </div>

                {!!plot.reason_tags?.length && (
                  <div className="flex flex-wrap gap-2">
                    {plot.reason_tags.map((reason) => (
                      <span
                        key={reason}
                        className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800"
                      >
                        {reason}
                      </span>
                    ))}
                  </div>
                )}

                {plot.score_breakdown && (
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      Similarity
                      <p className="mt-1 text-sm font-semibold text-slate-950">{plot.score_breakdown.similarity}%</p>
                    </div>
                    {plot.score_breakdown.price_fit !== null && (
                      <div className="rounded-2xl bg-slate-50 p-3">
                        Budget Fit
                        <p className="mt-1 text-sm font-semibold text-slate-950">{plot.score_breakdown.price_fit}%</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  className="group rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-200 hover:scale-[1.05] hover:shadow-amber-400/35 hover:ring-2 hover:ring-amber-400/50 active:scale-[0.97]"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigate(`/plot/${plot._id || plotKey}`);
                  }}
                >
                  <span>View Details</span>
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>

                <button
                  type="button"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 transition-colors hover:text-slate-900"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(plotKey);
                  }}
                >
                  Highlight on map
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.article>
  );
};

export default PlotCard;
