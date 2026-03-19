import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { RecommendedTNPlot } from "@/lib/api";
import MapMarkerPopup from "@/components/MapMarkerPopup";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

const CITY_CENTERS: Record<string, [number, number]> = {
  chennai: [80.2707, 13.0827],
  coimbatore: [76.9558, 11.0168],
};

const getPlotKey = (plot: RecommendedTNPlot, index: number) =>
  plot._id || `${plot.area}-${plot.lat}-${plot.lng}-${index}`;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const toFeatureCollection = (plots: RecommendedTNPlot[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: plots.map((plot, index) => ({
    type: "Feature",
    geometry: {
      type: "Point",
      coordinates: [plot.lng, plot.lat],
    },
    properties: {
      id: getPlotKey(plot, index),
      area: plot.area,
      city: plot.city,
      priceLakhs: Math.round((plot.price || 0) / 100000),
      areaSqft: plot.area_sqft,
      distanceKm: plot.distance,
      score: Number(((plot.match_score || plot.similarity_score) * 100).toFixed(1)),
    },
  })),
});

interface RecommendationsMapProps {
  city: string;
  plots: RecommendedTNPlot[];
  selectedPlotKey: string | null;
  hoveredPlotKey: string | null;
  onSelectPlot: (plotKey: string) => void;
  onHoverPlot: (plotKey: string | null) => void;
}

type PopupState = {
  visible: boolean;
  left: number;
  top: number;
  title: string;
  priceLakhs: number;
  areaSqft: number;
  distanceKm: number;
  matchPercent: number;
  location: string;
};

const RecommendationsMap = ({
  city,
  plots,
  selectedPlotKey,
  hoveredPlotKey,
  onSelectPlot,
  onHoverPlot,
}: RecommendationsMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const hoveredPlotKeyRef = useRef<string | null>(hoveredPlotKey);
  const plotsRef = useRef(plots);
  const [popup, setPopup] = useState<PopupState | null>(null);

  const featureCollection = useMemo(() => toFeatureCollection(plots), [plots]);

  useEffect(() => {
    plotsRef.current = plots;
  }, [plots]);

  const hidePopup = useCallback(() => setPopup(null), []);

  const positionPopup = useCallback((plotKey: string | null) => {
    if (!plotKey || !mapRef.current || !containerRef.current) {
      hidePopup();
      return;
    }

    const currentPlots = plotsRef.current;
    const index = currentPlots.findIndex((plot, plotIndex) => getPlotKey(plot, plotIndex) === plotKey);
    if (index === -1) {
      hidePopup();
      return;
    }

    const plot = currentPlots[index];
    const point = mapRef.current.project([plot.lng, plot.lat]);
    const width = 300;
    const height = 176;
    const margin = 12;
    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;

    const left = clamp(point.x, margin + width / 2, containerWidth - margin - width / 2);
    let top = point.y - height - 18;
    if (top < margin) {
      top = point.y + 18;
    }
    top = clamp(top, margin, containerHeight - margin - height);

    setPopup({
      visible: true,
      left,
      top,
      title: plot.area || plot.city || "Recommended Plot",
      priceLakhs: Math.round((plot.price || 0) / 100000),
      areaSqft: plot.area_sqft || 0,
      distanceKm: plot.distance,
      matchPercent: Number(((plot.match_score || plot.similarity_score) * 100).toFixed(1)),
      location: [plot.city, plot.area].filter(Boolean).join(", "),
    });
  }, [hidePopup]);

  useEffect(() => {
    hoveredPlotKeyRef.current = hoveredPlotKey;
    positionPopup(hoveredPlotKey);
  }, [hoveredPlotKey, positionPopup, plots]);

  useEffect(() => {
    if (!containerRef.current || !mapboxgl.accessToken) return;

    const fallbackCenter = CITY_CENTERS[city.toLowerCase()] || [78.6569, 11.1271];

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: fallbackCenter,
      zoom: 10,
    });

    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    const syncPopup = () => positionPopup(hoveredPlotKeyRef.current);
    const initialFeatureCollection = toFeatureCollection(plotsRef.current);

    map.on("load", () => {
      map.addSource("recommendation-points", {
        type: "geojson",
        data: initialFeatureCollection,
      });

      map.addLayer({
        id: "recommendation-points-circle",
        type: "circle",
        source: "recommendation-points",
        paint: {
          "circle-color": "#f59e0b",
          "circle-radius": 7,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
        },
      });

      map.on("click", "recommendation-points-circle", (event) => {
        const feature = event.features?.[0];
        const plotKey = feature?.properties?.id;
        if (plotKey) {
          onSelectPlot(String(plotKey));
        }
      });

      map.on("mouseenter", "recommendation-points-circle", (event) => {
        map.getCanvas().style.cursor = "pointer";
        const feature = event.features?.[0];
        const plotKey = feature?.properties?.id ? String(feature.properties.id) : null;
        onHoverPlot(plotKey);
        positionPopup(plotKey);
      });

      map.on("mousemove", "recommendation-points-circle", () => {
        syncPopup();
      });

      map.on("mouseleave", "recommendation-points-circle", () => {
        map.getCanvas().style.cursor = "";
        onHoverPlot(null);
        hidePopup();
      });

      map.on("move", syncPopup);
      map.on("zoom", syncPopup);
      map.on("resize", syncPopup);
    });

    return () => {
      hidePopup();
      map.remove();
      mapRef.current = null;
    };
  }, [city, onSelectPlot, onHoverPlot, positionPopup, hidePopup]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource("recommendation-points")) return;

    const source = map.getSource("recommendation-points") as mapboxgl.GeoJSONSource;
    source.setData(featureCollection);

    if (plots.length === 0) return;

    if (plots.length === 1) {
      map.flyTo({
        center: [plots[0].lng, plots[0].lat],
        zoom: 13,
        essential: true,
      });
      return;
    }

    const bounds = new mapboxgl.LngLatBounds();
    plots.forEach((plot) => bounds.extend([plot.lng, plot.lat]));
    map.fitBounds(bounds, {
      padding: 48,
      maxZoom: 13,
      duration: 700,
    });
  }, [featureCollection, plots]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("recommendation-points-circle")) return;

    map.setPaintProperty("recommendation-points-circle", "circle-color", [
      "case",
      ["==", ["get", "id"], selectedPlotKey || ""],
      "#0f172a",
      ["==", ["get", "id"], hoveredPlotKey || ""],
      "#f59e0b",
      "#f59e0b",
    ]);
    map.setPaintProperty("recommendation-points-circle", "circle-radius", [
      "case",
      ["==", ["get", "id"], selectedPlotKey || ""],
      10,
      ["==", ["get", "id"], hoveredPlotKey || ""],
      9,
      7,
    ]);

    if (!selectedPlotKey) return;
    const selectedPlotIndex = plots.findIndex((plot, index) => getPlotKey(plot, index) === selectedPlotKey);
    if (selectedPlotIndex === -1) return;

    const selectedPlot = plots[selectedPlotIndex];
    map.flyTo({
      center: [selectedPlot.lng, selectedPlot.lat],
      zoom: 13,
      essential: true,
    });
  }, [plots, selectedPlotKey, hoveredPlotKey]);

  if (!mapboxgl.accessToken) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-muted-foreground">
        Map preview is unavailable because `VITE_MAPBOX_TOKEN` is not configured.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative h-[420px] w-full overflow-hidden rounded-xl">
      <MapMarkerPopup
        visible={Boolean(popup?.visible)}
        left={popup?.left || 0}
        top={popup?.top || 0}
        title={popup?.title || ""}
        priceLakhs={popup?.priceLakhs || 0}
        areaSqft={popup?.areaSqft || 0}
        distanceKm={popup?.distanceKm || 0}
        matchPercent={popup?.matchPercent || 0}
        location={popup?.location || ""}
      />
    </div>
  );
};

export default RecommendationsMap;
