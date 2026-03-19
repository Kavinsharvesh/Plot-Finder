import { useEffect, useMemo, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { RecommendedTNPlot } from "@/lib/api";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

const CITY_CENTERS: Record<string, [number, number]> = {
  chennai: [80.2707, 13.0827],
  coimbatore: [76.9558, 11.0168],
};

const getPlotKey = (plot: RecommendedTNPlot, index: number) =>
  plot._id || `${plot.area}-${plot.lat}-${plot.lng}-${index}`;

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
      score: Number(((plot.match_score || plot.similarity_score) * 100).toFixed(1)),
    },
  })),
});

interface RecommendationsMapProps {
  city: string;
  plots: RecommendedTNPlot[];
  selectedPlotKey: string | null;
  onSelectPlot: (plotKey: string) => void;
}

const RecommendationsMap = ({
  city,
  plots,
  selectedPlotKey,
  onSelectPlot,
}: RecommendationsMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);

  const featureCollection = useMemo(() => toFeatureCollection(plots), [plots]);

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
    popupRef.current = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
    });

    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.on("load", () => {
      map.addSource("recommendation-points", {
        type: "geojson",
        data: featureCollection,
      });

      map.addLayer({
        id: "recommendation-points-circle",
        type: "circle",
        source: "recommendation-points",
        paint: {
          "circle-color": [
            "case",
            ["==", ["get", "id"], selectedPlotKey || ""],
            "#0f172a",
            "#f59e0b",
          ],
          "circle-radius": [
            "case",
            ["==", ["get", "id"], selectedPlotKey || ""],
            10,
            7,
          ],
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
        if (!feature || !popupRef.current) return;

        const coordinates = (feature.geometry as GeoJSON.Point).coordinates.slice() as [number, number];
        const area = String(feature.properties?.area || "Recommended Plot");
        const cityLabel = String(feature.properties?.city || "");
        const priceLakhs = String(feature.properties?.priceLakhs || "--");
        const areaSqft = String(feature.properties?.areaSqft || "--");
        const score = String(feature.properties?.score || "--");

        popupRef.current
          .setLngLat(coordinates)
          .setHTML(
            `<div style="padding:4px 6px;min-width:180px">
              <strong>${area}</strong>
              <div style="font-size:12px;margin-top:4px">${cityLabel}</div>
              <div style="font-size:12px;margin-top:6px">Rs ${priceLakhs} L • ${areaSqft} sqft</div>
              <div style="font-size:12px;margin-top:4px">Match ${score}%</div>
            </div>`
          )
          .addTo(map);
      });

      map.on("mouseleave", "recommendation-points-circle", () => {
        map.getCanvas().style.cursor = "";
        popupRef.current?.remove();
      });
    });

    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [city, featureCollection, onSelectPlot, selectedPlotKey]);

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
      "#f59e0b",
    ]);
    map.setPaintProperty("recommendation-points-circle", "circle-radius", [
      "case",
      ["==", ["get", "id"], selectedPlotKey || ""],
      10,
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
  }, [plots, selectedPlotKey]);

  if (!mapboxgl.accessToken) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-muted-foreground">
        Map preview is unavailable because `VITE_MAPBOX_TOKEN` is not configured.
      </div>
    );
  }

  return <div ref={containerRef} className="h-[420px] w-full rounded-xl overflow-hidden" />;
};

export default RecommendationsMap;
