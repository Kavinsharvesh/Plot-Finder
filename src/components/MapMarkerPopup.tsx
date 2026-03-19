import { AnimatePresence, motion } from "framer-motion";

interface MapMarkerPopupProps {
  visible: boolean;
  left: number;
  top: number;
  title: string;
  priceLakhs: number;
  areaSqft: number;
  distanceKm: number;
  matchPercent: number;
  location: string;
}

const MapMarkerPopup = ({
  visible,
  left,
  top,
  title,
  priceLakhs,
  areaSqft,
  distanceKm,
  matchPercent,
  location,
}: MapMarkerPopupProps) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          style={{ left, top }}
          className="pointer-events-none absolute z-50 w-[300px] max-w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-full rounded-3xl border border-slate-200 bg-white p-4 text-slate-950 shadow-[0_18px_48px_-20px_rgba(15,23,42,0.45)]"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-amber-600">Map Preview</p>
              <h4 className="mt-1 line-clamp-1 text-base font-semibold">{title}</h4>
            </div>
            <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              {matchPercent}%
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Price</p>
              <p className="mt-1 font-semibold">Rs {priceLakhs} L</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Area</p>
              <p className="mt-1 font-semibold">{areaSqft} sqft</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Distance</p>
              <p className="mt-1 font-semibold">{distanceKm.toFixed(2)} km</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Location</p>
              <p className="mt-1 line-clamp-2 font-semibold">{location}</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MapMarkerPopup;
