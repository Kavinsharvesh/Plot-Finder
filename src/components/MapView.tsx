import { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import "mapbox-gl/dist/mapbox-gl.css";
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Search, Pencil, Trash2, Save, Info, ChevronRight, X, ZoomIn, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { io } from "socket.io-client";
import PlotDetailPanel from "@/components/PlotDetailPanel";
import { PlotLocation, PlotDetail, getAvailablePlotsCount } from "@/data/plotsData";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";
const socket = io(); // Connects to the same host, proxied by Vite to :5000

interface DrawnPolygon {
  id: string;
  name: string;
  area: number;
  coordinates: number[][][];
}

// District name mapping to match GeoJSON property names
const districtNameMap: Record<string, string[]> = {
  ariyalur: ["Ariyalur"],
  chengalpattu: ["Chengalpattu", "Kancheepuram"],
  chennai: ["Chennai", "Chennai City"],
  coimbatore: ["Coimbatore"],
  cuddalore: ["Cuddalore"],
  dharmapuri: ["Dharmapuri"],
  dindigul: ["Dindigul"],
  erode: ["Erode"],
  kallakurichi: ["Kallakurichi", "Viluppuram"],
  kanchipuram: ["Kancheepuram", "Kanchipuram"],
  kanniyakumari: ["Kanniyakumari", "Kanyakumari"],
  karur: ["Karur"],
  krishnagiri: ["Krishnagiri"],
  madurai: ["Madurai"],
  mayiladuthurai: ["Mayiladuthurai", "Nagapattinam"],
  nagapattinam: ["Nagapattinam"],
  namakkal: ["Namakkal"],
  nilgiris: ["The Nilgiris", "Nilgiris"],
  perambalur: ["Perambalur"],
  pudukkottai: ["Pudukkottai"],
  ramanathapuram: ["Ramanathapuram"],
  ranipet: ["Ranipet", "Vellore"],
  salem: ["Salem"],
  sivagangai: ["Sivagangai"],
  tenkasi: ["Tenkasi", "Tirunelveli Kattabo"],
  thanjavur: ["Thanjavur"],
  theni: ["Theni"],
  thoothukudi: ["Thoothukudi", "Tuticorin"],
  tiruchirappalli: ["Tiruchchirappalli", "Tiruchirappalli", "Trichy"],
  tirunelveli: ["Tirunelveli Kattabo", "Tirunelveli"],
  tirupathur: ["Tirupathur", "Vellore"],
  tiruppur: ["Tiruppur", "Tirupur"],
  tiruvallur: ["Tiruvallur"],
  tiruvannamalai: ["Tiruvannamalai"],
  tiruvarur: ["Tiruvarur"],
  vellore: ["Vellore"],
  viluppuram: ["Viluppuram"],
  virudhunagar: ["Virudhunagar"],
};

interface MapViewProps {
  initialCity?: string;
}

const MapView = ({ initialCity }: MapViewProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const sidebarMapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const sidebarMap = useRef<mapboxgl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialCity || "");
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<PlotLocation | null>(null);
  const [selectedPlotForDraw, setSelectedPlotForDraw] = useState<PlotDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [districtsData, setDistrictsData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [drawnPolygons, setDrawnPolygons] = useState<DrawnPolygon[]>([]);
  const [apiPlots, setApiPlots] = useState<any[]>([]);
  const [isScraping, setIsScraping] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const searchExecuted = useRef(false);

  const calculatePolygonArea = (coordinates: number[][][]): number => {
    const coords = coordinates[0];
    let area = 0;
    for (let i = 0; i < coords.length - 1; i++) {
      area += coords[i][0] * coords[i + 1][1];
      area -= coords[i + 1][0] * coords[i][1];
    }
    return Math.abs(area / 2) * 111320 * 111320;
  };

  const formatArea = (sqMeters: number): string => {
    if (sqMeters > 10000) {
      return `${(sqMeters / 10000).toFixed(2)} hectares`;
    }
    return `${sqMeters.toFixed(0)} sq.m`;
  };

  const searchDistrict = useCallback(async (query?: string) => {
    const input = (query || searchQuery).trim().toLowerCase();
    if (!input || !map.current || !districtsData) return;

    const possibleNames = districtNameMap[input] || [input];

    const matchedFeature = districtsData.features.find((f) => {
      const props = f.properties;
      const geoName = props?.NAME_2 || props?.NAME_1 || props?.district || props?.name || "";
      return possibleNames.some(name =>
        geoName.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(geoName.toLowerCase())
      );
    });

    if (matchedFeature) {
      const filteredData: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: [matchedFeature]
      };

      const highlightSource = map.current.getSource("district-highlight") as mapboxgl.GeoJSONSource;
      if (highlightSource) {
        highlightSource.setData(filteredData);
      }

      // 1. Fetch from Real-time API
      setIsScraping(true);
      setApiError(null);
      try {
        const res = await fetch(`/api/tn-plots?city=${input}`);

        if (!res.ok) {
          let errorMsg = `Server error (${res.status})`;
          try {
            const errData = await res.json();
            if (errData.error) errorMsg = errData.error;
          } catch {
            // Response body wasn't valid JSON
          }
          console.error("API Error:", errorMsg);
          setApiError(errorMsg);
          setApiPlots([]);
          return;
        }

        const text = await res.text();
        if (!text) {
          setApiError("Empty response from server");
          setApiPlots([]);
          return;
        }

        let data;
        try {
          data = JSON.parse(text);
        } catch {
          setApiError("Invalid response from server");
          setApiPlots([]);
          return;
        }

        if (data.error) {
          console.error("API Error:", data.error);
          setApiError(data.error);
          setApiPlots([]);
          return;
        }

        if (Array.isArray(data)) {
          setApiPlots(data);
          const features = data.map((plot, idx) => ({
            type: "Feature" as const,
            geometry: { type: "Point" as const, coordinates: [plot.lng, plot.lat] },
            properties: {
              id: plot._id || `plot-${idx}`,
              name: plot.area,
              price: plot.price,
              source: plot.source,
            },
          }));

          const areasSource = map.current.getSource("areas") as mapboxgl.GeoJSONSource;
          if (areasSource) {
            areasSource.setData({ type: "FeatureCollection", features });
          }
        }
      } catch (err: any) {
        console.error("Fetch API error:", err);
        setApiError(err.message || "Failed to fetch plots from server");
        setApiPlots([]);
      } finally {
        setIsScraping(false);
      }

      // 2. Also listen for Socket updates for this city
      socket.emit("citySelected", input);

      setSelectedDistrict(input);
      setSearchQuery(input);
      setSelectedLocation(null);
      setSelectedPlotForDraw(null);

      const bounds = new mapboxgl.LngLatBounds();

      const processCoords = (coords: number[] | number[][] | number[][][]) => {
        if (typeof coords[0] === "number") {
          bounds.extend(coords as [number, number]);
        } else {
          (coords as (number[] | number[][])[]).forEach(processCoords);
        }
      };

      if ("coordinates" in matchedFeature.geometry) {
        processCoords(matchedFeature.geometry.coordinates as number[] | number[][] | number[][][]);
      }

      map.current.fitBounds(bounds, { padding: 50, maxZoom: 11, duration: 1500 });
    } else {
      console.log(`District "${input}" not found in GeoJSON`);
    }
  }, [searchQuery, districtsData]);

  // Initialize sidebar map when a plot is selected for drawing
  useEffect(() => {
    if (!selectedPlotForDraw || !selectedLocation || !sidebarMapContainer.current) return;

    // Clean up existing sidebar map
    if (sidebarMap.current) {
      sidebarMap.current.remove();
      sidebarMap.current = null;
    }
    if (draw.current) {
      draw.current = null;
    }

    // Create sidebar map centered on the selected location
    sidebarMap.current = new mapboxgl.Map({
      container: sidebarMapContainer.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center: selectedLocation.coords,
      zoom: 17,
    });

    // Initialize Draw control on sidebar map
    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {},
      defaultMode: 'simple_select',
      styles: [
        {
          id: 'gl-draw-polygon-fill',
          type: 'fill',
          filter: ['all', ['==', '$type', 'Polygon']],
          paint: {
            'fill-color': '#f59e0b',
            'fill-opacity': 0.4
          }
        },
        {
          id: 'gl-draw-polygon-stroke',
          type: 'line',
          filter: ['all', ['==', '$type', 'Polygon']],
          paint: {
            'line-color': '#f59e0b',
            'line-width': 3
          }
        },
        {
          id: 'gl-draw-polygon-midpoint',
          type: 'circle',
          filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']],
          paint: {
            'circle-radius': 4,
            'circle-color': '#f59e0b'
          }
        },
        {
          id: 'gl-draw-polygon-vertex',
          type: 'circle',
          filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'vertex']],
          paint: {
            'circle-radius': 6,
            'circle-color': '#ffffff',
            'circle-stroke-color': '#f59e0b',
            'circle-stroke-width': 2
          }
        }
      ]
    });

    sidebarMap.current.addControl(draw.current);
    sidebarMap.current.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

    // Handle draw events on sidebar map
    sidebarMap.current.on("draw.create", (e: { features: GeoJSON.Feature[] }) => {
      const features = e.features;
      features.forEach((feature: GeoJSON.Feature) => {
        if (feature.geometry.type === "Polygon") {
          const coords = (feature.geometry as GeoJSON.Polygon).coordinates;
          const area = calculatePolygonArea(coords);
          const newPolygon: DrawnPolygon = {
            id: feature.id as string,
            name: `Plot ${drawnPolygons.length + 1}`,
            area: area,
            coordinates: coords
          };
          setDrawnPolygons(prev => [...prev, newPolygon]);
        }
      });
    });

    sidebarMap.current.on("draw.delete", (e: { features: GeoJSON.Feature[] }) => {
      const deletedIds = e.features.map((f: GeoJSON.Feature) => f.id);
      setDrawnPolygons(prev => prev.filter(p => !deletedIds.includes(p.id)));
    });

    return () => {
      if (sidebarMap.current) {
        sidebarMap.current.remove();
        sidebarMap.current = null;
      }
    };
  }, [selectedPlotForDraw, selectedLocation]);

  // Main map initialization
  useEffect(() => {
    if (!mapContainer.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [78.6, 11.1],
      zoom: 6,
      minZoom: 6,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.current.on("load", async () => {
      setIsLoading(false);

      try {
        const res = await fetch("/TamilNadu.geojson");
        const data = await res.json();
        setDistrictsData(data);

        // Add base layer for all districts (subtle gray)
        map.current?.addSource("districts-base", {
          type: "geojson",
          data: data,
        });

        map.current?.addLayer({
          id: "district-base-fill",
          type: "fill",
          source: "districts-base",
          paint: {
            "fill-color": "#94a3b8",
            "fill-opacity": 0.15,
          },
        });

        map.current?.addLayer({
          id: "district-base-border",
          type: "line",
          source: "districts-base",
          paint: {
            "line-color": "#64748b",
            "line-width": 1,
            "line-opacity": 0.5,
          },
        });

        // Add highlight layer for selected district only
        map.current?.addSource("district-highlight", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });

        map.current?.addLayer({
          id: "district-highlight-fill",
          type: "fill",
          source: "district-highlight",
          paint: {
            "fill-color": "#166534",
            "fill-opacity": 0.5,
          },
        });

        map.current?.addLayer({
          id: "district-highlight-border",
          type: "line",
          source: "district-highlight",
          paint: {
            "line-color": "#14532d",
            "line-width": 3,
          },
        });

        // Add areas source for red dots
        map.current?.addSource("areas", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });

        map.current?.addLayer({
          id: "areas-markers",
          type: "circle",
          source: "areas",
          paint: {
            "circle-radius": 10,
            "circle-color": "#dc2626",
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 3,
          },
        });

        // Click handler for red dots
        map.current?.on("click", "areas-markers", (e) => {
          if (!e.features || e.features.length === 0) return;

          const feature = e.features[0];
          const props = feature.properties;
          const locationId = props?.id;

          // Find the location in apiPlots
          if (selectedDistrict) {
            const plot = apiPlots.find(p => p._id === locationId);
            if (plot) {
              const sqft = plot.area_sqft || 0;
              const cent = parseFloat((sqft / 435.6).toFixed(2));

              const mockLocation: PlotLocation = {
                id: plot._id,
                name: plot.area,
                coords: [plot.lng, plot.lat],
                district: plot.city,
                taluk: "",
                village: "",
                rsfNo: "",
                totalArea: { sqft, cent },
                roadWidth: "Not specified",
                commonPurpose: { sqft: 0, cent: 0 },
                plots: [{
                  plotNo: 1,
                  sqft,
                  cent,
                  status: "available",
                  price: plot.price ? `₹${plot.price.toLocaleString()}` : "Price on request"
                }]
              };
              setSelectedLocation(mockLocation);
              setSelectedPlotForDraw(null);
              setDrawnPolygons([]);
              setIsDrawMode(false);
            }
          }
        });

        // Change cursor on hover
        map.current?.on("mouseenter", "areas-markers", () => {
          if (map.current) map.current.getCanvas().style.cursor = "pointer";
        });

        map.current?.on("mouseleave", "areas-markers", () => {
          if (map.current) map.current.getCanvas().style.cursor = "";
        });

      } catch (error) {
        console.error("Error loading GeoJSON:", error);
      }
    });
  }, []);

  // Update markers when apiPlots changes
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;

    const features = apiPlots.map((plot: any, idx: number) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [plot.lng, plot.lat] },
      properties: {
        id: plot._id || `plot-${idx}`,
        name: plot.area,
        price: plot.price,
        source: plot.source,
      },
    }));

    const areasSource = map.current.getSource("areas") as mapboxgl.GeoJSONSource;
    if (areasSource) {
      areasSource.setData({ type: "FeatureCollection", features });
    }
  }, [apiPlots]);

  // Main map cleanup
  useEffect(() => {
    return () => {
      map.current?.remove();
    };
  }, []);

  // Handle Socket updates
  useEffect(() => {
    socket.on("plotData", (data) => {
      if (Array.isArray(data) && data.length > 0) {
        setApiPlots(data);
      }
    });
    return () => {
      socket.off("plotData");
    };
  }, []);

  // Execute initial search after districts data is loaded
  useEffect(() => {
    if (initialCity && districtsData && !searchExecuted.current) {
      searchExecuted.current = true;
      setTimeout(() => {
        searchDistrict(initialCity);
      }, 300);
    }
  }, [initialCity, districtsData, searchDistrict]);

  const toggleDrawMode = () => {
    if (!draw.current || !sidebarMap.current) return;

    if (isDrawMode) {
      draw.current.changeMode('simple_select');
    } else {
      draw.current.changeMode('draw_polygon');
    }
    setIsDrawMode(!isDrawMode);
  };

  const clearAllDrawings = () => {
    if (!draw.current) return;
    draw.current.deleteAll();
    setDrawnPolygons([]);
  };

  const closePlotView = () => {
    setSelectedLocation(null);
    setSelectedPlotForDraw(null);
    setDrawnPolygons([]);
    setIsDrawMode(false);
  };

  const handlePlotSelect = (plot: PlotDetail) => {
    setSelectedPlotForDraw(plot);
  };

  return (
    <div className="relative h-[calc(100vh-80px)] flex">
      {/* Map Container */}
      <div className="flex-1 relative">
        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-4 z-10 flex gap-2"
        >
          <div className="flex items-center gap-2 bg-white rounded-xl px-4 shadow-lg">
            <Search className="w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search district (e.g., Chennai, Coimbatore)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchDistrict()}
              className="border-0 focus-visible:ring-0 w-72"
            />
          </div>
          <Button onClick={() => searchDistrict()} className="btn-gold">
            Search
          </Button>
        </motion.div>

        {/* Map */}
        <div ref={mapContainer} className="w-full h-full" />

        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-20">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-muted-foreground">Loading map...</p>
            </div>
          </div>
        )}
      </div>

      {/* Sidebar */}
      <motion.div
        initial={{ x: 320 }}
        animate={{ x: 0 }}
        className="w-96 h-full bg-white shadow-2xl z-10 flex flex-col"
      >
        <ScrollArea className="flex-1">
          <AnimatePresence mode="wait">
            {selectedLocation ? (
              /* Plot Location Detail View */
              <PlotDetailPanel
                location={selectedLocation}
                onClose={closePlotView}
                onPlotSelect={handlePlotSelect}
              />
            ) : selectedPlotForDraw ? (
              /* Individual Plot Draw View */
              <motion.div
                key="plot-draw"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-full"
              >
                {/* Header */}
                <div className="p-4 border-b flex items-center justify-between bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg">Plot {selectedPlotForDraw.plotNo}</h2>
                      <p className="text-sm text-muted-foreground">
                        {selectedPlotForDraw.sqft.toLocaleString()} sq.ft ({selectedPlotForDraw.cent} cent)
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={closePlotView}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Mini Map for Drawing */}
                <div className="p-4 border-b">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <ZoomIn className="w-4 h-4 text-accent" />
                      Draw Your Plot Area
                    </h3>
                  </div>
                  <div
                    ref={sidebarMapContainer}
                    className="w-full h-64 rounded-xl overflow-hidden border-2 border-slate-200"
                  />
                </div>

                {/* Draw Controls */}
                <div className="p-4 space-y-3">
                  <Button
                    onClick={toggleDrawMode}
                    className={`w-full ${isDrawMode ? "bg-accent text-primary" : ""}`}
                    variant={isDrawMode ? "default" : "outline"}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    {isDrawMode ? "Drawing Mode Active" : "Start Drawing Polygon"}
                  </Button>

                  {drawnPolygons.length > 0 && (
                    <Button
                      onClick={clearAllDrawings}
                      variant="outline"
                      className="w-full text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Clear Drawings
                    </Button>
                  )}

                  {/* Instructions */}
                  <div className="bg-slate-50 rounded-xl p-4">
                    <h4 className="font-semibold mb-2 flex items-center gap-2 text-sm">
                      <Info className="w-4 h-4 text-accent" />
                      How to Draw
                    </h4>
                    <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                      <li>Click "Start Drawing Polygon"</li>
                      <li>Click on the map to add points</li>
                      <li>Double-click to complete the shape</li>
                    </ol>
                  </div>

                  {/* Drawn Polygons List */}
                  {drawnPolygons.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm">Your Marked Areas ({drawnPolygons.length})</h4>
                      {drawnPolygons.map((polygon) => (
                        <motion.div
                          key={polygon.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-accent/10 border border-accent/20 rounded-lg p-3"
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <h5 className="font-semibold text-accent text-sm">{polygon.name}</h5>
                              <p className="text-xs text-muted-foreground">
                                Area: ~{formatArea(polygon.area)}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {drawnPolygons.length > 0 && (
                    <Button className="w-full btn-gold">
                      <Save className="w-4 h-4 mr-2" />
                      Save & Get Quote
                    </Button>
                  )}
                </div>
              </motion.div>
            ) : (
              /* District Info View */
              <motion.div
                key="district-info"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-6"
              >
                {selectedDistrict ? (
                  <>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-12 h-12 rounded-xl bg-green-600/10 flex items-center justify-center">
                        <MapPin className="w-6 h-6 text-green-600" />
                      </div>
                      <div>
                        <h2 className="font-bold text-xl capitalize">{selectedDistrict}</h2>
                        <p className="text-sm text-muted-foreground">District, Tamil Nadu</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 mb-4">
                      <p className="text-sm text-muted-foreground mb-1">Status</p>
                      <p className="font-semibold text-green-600 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        District Selected
                      </p>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
                      <h4 className="font-semibold text-red-700 flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-red-600" />
                        Available Plot Layouts
                      </h4>
                      <p className="text-sm text-red-600">
                        Click on the red dots on the map to view plot layout details.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-semibold text-lg">Layouts in {selectedDistrict}</h3>
                      {isScraping && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse p-4 bg-slate-50 rounded-xl mb-4">
                          <RefreshCw className="w-4 h-4 animate-spin text-accent" />
                          <span>Searching for real-time plot listings... This may take a few seconds.</span>
                        </div>
                      )}
                      {apiError && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-sm text-red-600">
                          <p className="font-semibold flex items-center gap-2 mb-1">
                            <Info className="w-4 h-4" />
                            Connection Error
                          </p>
                          {apiError}. Check if the backend is running and API keys are valid.
                        </div>
                      )}
                      {apiPlots.map((plot, index) => (
                        <div
                          key={plot._id || index}
                          className="bg-slate-50 rounded-xl p-4 hover:bg-slate-100 transition-colors cursor-pointer border-2 border-transparent hover:border-accent/30"
                          onClick={() => {
                            map.current?.flyTo({
                              center: [plot.lng, plot.lat],
                              zoom: 16,
                              duration: 1500
                            });
                            // Create a temporary "location" object for consistent display
                            const sqft = plot.area_sqft || 0;
                            const cent = parseFloat((sqft / 435.6).toFixed(2));
                            const mockLocation: PlotLocation = {
                              id: plot._id,
                              name: plot.area,
                              coords: [plot.lng, plot.lat],
                              district: plot.city,
                              taluk: "",
                              village: "",
                              rsfNo: "",
                              totalArea: { sqft, cent },
                              roadWidth: "Not specified",
                              commonPurpose: { sqft: 0, cent: 0 },
                              plots: [{
                                plotNo: 1,
                                sqft,
                                cent,
                                status: "available",
                                price: plot.price ? `₹${plot.price.toLocaleString()}` : "Price on request"
                              }]
                            };
                            setSelectedLocation(mockLocation);
                          }}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-red-600" />
                              <h4 className="font-semibold">{plot.area}</h4>
                            </div>
                            <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                              Available
                            </span>
                          </div>
                          <div className="flex justify-between items-center mt-1">
                            <p className="text-accent font-bold text-sm">
                              ₹{plot.price?.toLocaleString() || "Price on request"}
                            </p>
                            {plot.area_sqft > 0 && (
                              <p className="text-xs font-medium text-slate-600">
                                {plot.area_sqft} sqft
                              </p>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Source: {plot.source}
                          </p>
                        </div>
                      ))}
                      {!isScraping && apiPlots.length === 0 && (
                        <p className="text-muted-foreground text-sm">No plot data available for this district yet.</p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Info className="w-12 h-12 text-muted-foreground/30 mb-4" />
                    <h3 className="font-semibold mb-2">No District Selected</h3>
                    <p className="text-muted-foreground text-sm">
                      Search for a district to view available plots
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </ScrollArea>

        {/* Legend */}
        <div className="p-4 border-t bg-slate-50">
          <h3 className="font-semibold text-sm mb-3">Map Legend</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 rounded bg-green-600/50 border-2 border-green-800" />
              <span className="text-xs text-muted-foreground">Selected District</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow" />
              <span className="text-xs text-muted-foreground">Available Plots (Click to view)</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 rounded bg-amber-500/30 border-2 border-amber-500" />
              <span className="text-xs text-muted-foreground">Your Drawn Areas</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MapView;
