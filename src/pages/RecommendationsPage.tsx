import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BrainCircuit, Filter, MapPin, RefreshCw, Sparkles, Target } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import RecommendationsMap from "@/components/RecommendationsMap";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchRecommendations, fetchTNPlots, type RecommendedTNPlot } from "@/lib/api";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const DISTRICT_CENTERS: Record<string, [number, number]> = {
  Chennai: [13.0827, 80.2707],
  Coimbatore: [11.0168, 76.9558],
  Madurai: [9.9252, 78.1198],
  Tiruchirappalli: [10.7905, 78.6932],
  Salem: [11.6643, 78.1460],
  Erode: [11.3410, 77.7172],
  Tiruppur: [11.1085, 77.3411],
  Vellore: [12.9165, 79.1333],
  Thanjavur: [10.7867, 79.1378],
  Dindigul: [10.3673, 77.9803]
};

const RecommendationsPage = () => {
  const [district, setDistrict] = useState("Coimbatore");
  const [priceLakhs, setPriceLakhs] = useState("60");
  const [sqft, setSqft] = useState("1500");
  const [minBudgetLakhs, setMinBudgetLakhs] = useState("");
  const [maxBudgetLakhs, setMaxBudgetLakhs] = useState("");
  const [minSqft, setMinSqft] = useState("");
  const [maxSqft, setMaxSqft] = useState("");
  const [radiusKm, setRadiusKm] = useState("15");
  const [source, setSource] = useState("all");
  const [k, setK] = useState("6");

  const [results, setResults] = useState<RecommendedTNPlot[]>([]);
  const [selectedPlotKey, setSelectedPlotKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const scoreSummary = useMemo(() => {
    if (results.length === 0) return null;
    const avg = results.reduce((sum, row) => sum + row.similarity_score, 0) / results.length;
    const avgSmart = results.reduce((sum, row) => sum + (row.match_score || row.similarity_score), 0) / results.length;
    return {
      avgPercent: (avg * 100).toFixed(1),
      avgSmartPercent: (avgSmart * 100).toFixed(1),
      topPercent: (results[0].similarity_score * 100).toFixed(1),
      topSmartPercent: ((results[0].match_score || results[0].similarity_score) * 100).toFixed(1),
    };
  }, [results]);

  const runRecommendation = async () => {
    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const parsedPrice = Number(priceLakhs);
      const parsedSqft = Number(sqft);
      const parsedK = Number(k);
      const parsedMinBudget = minBudgetLakhs.trim() ? Number(minBudgetLakhs) : undefined;
      const parsedMaxBudget = maxBudgetLakhs.trim() ? Number(maxBudgetLakhs) : undefined;
      const parsedMinSqft = minSqft.trim() ? Number(minSqft) : undefined;
      const parsedMaxSqft = maxSqft.trim() ? Number(maxSqft) : undefined;
      const parsedRadiusKm = radiusKm.trim() ? Number(radiusKm) : undefined;
      const districtCenter = DISTRICT_CENTERS[district];
      const inferredLat = districtCenter?.[0];
      const inferredLng = districtCenter?.[1];

      const response = await fetchRecommendations({
        city: district.toLowerCase(),
        price: Number.isFinite(parsedPrice) ? parsedPrice * 100000 : undefined,
        sqft: Number.isFinite(parsedSqft) ? parsedSqft : undefined,
        minPrice: Number.isFinite(parsedMinBudget as number) ? (parsedMinBudget as number) * 100000 : undefined,
        maxPrice: Number.isFinite(parsedMaxBudget as number) ? (parsedMaxBudget as number) * 100000 : undefined,
        minSqft: Number.isFinite(parsedMinSqft as number) ? parsedMinSqft : undefined,
        maxSqft: Number.isFinite(parsedMaxSqft as number) ? parsedMaxSqft : undefined,
        radiusKm: Number.isFinite(parsedRadiusKm as number) ? parsedRadiusKm : undefined,
        source: source === "all" ? undefined : source,
        lat: Number.isFinite(inferredLat as number) ? inferredLat : undefined,
        lng: Number.isFinite(inferredLng as number) ? inferredLng : undefined,
        k: Number.isInteger(parsedK) && parsedK > 0 ? parsedK : 6,
      });
      setResults(response);
      setSelectedPlotKey(response[0]?._id || (response[0] ? `${response[0].area}-${response[0].lat}-${response[0].lng}-0` : null));
    } catch (err: any) {
      setResults([]);
      setSelectedPlotKey(null);
      setError(err?.message || "Failed to fetch recommendations");
    } finally {
      setIsLoading(false);
    }
  };

  const syncCityAndRetry = async () => {
    setIsSyncing(true);
    setError(null);
    try {
      await fetchTNPlots(district.toLowerCase());
      await runRecommendation();
    } catch (err: any) {
      setError(err?.message || "Failed to sync city plots");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />

      <section className="pt-24 pb-10 bg-primary relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
        <div className="container-custom relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs text-accent mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              AI Ranking Engine
            </p>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
              Plot Recommendations
              <span className="text-accent"> Optimized for Your Intent</span>
            </h1>
            <p className="mt-4 text-white/80 text-lg">
              Tune your budget, size, and filters to get high-confidence land matches quickly.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8">
        <div className="container-custom grid gap-6 lg:grid-cols-[340px_1fr]">
          <Card className="border-slate-200 bg-white h-fit">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Filter className="w-5 h-5 text-accent" />
                Recommendation Inputs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">District</p>
                <Select value={district} onValueChange={setDistrict}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {tamilNaduDistricts.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Budget (L)</p>
                  <Input value={priceLakhs} onChange={(e) => setPriceLakhs(e.target.value)} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Area (sqft)</p>
                  <Input value={sqft} onChange={(e) => setSqft(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Min Budget (L)</p>
                  <Input value={minBudgetLakhs} onChange={(e) => setMinBudgetLakhs(e.target.value)} placeholder="40" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Max Budget (L)</p>
                  <Input value={maxBudgetLakhs} onChange={(e) => setMaxBudgetLakhs(e.target.value)} placeholder="90" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Min Area (sqft)</p>
                  <Input value={minSqft} onChange={(e) => setMinSqft(e.target.value)} placeholder="1000" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Max Area (sqft)</p>
                  <Input value={maxSqft} onChange={(e) => setMaxSqft(e.target.value)} placeholder="2400" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Radius (km)</p>
                  <Select value={radiusKm} onValueChange={setRadiusKm}>
                    <SelectTrigger className="border-slate-200 bg-[#f4f4f4]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 km</SelectItem>
                      <SelectItem value="10">10 km</SelectItem>
                      <SelectItem value="15">15 km</SelectItem>
                      <SelectItem value="25">25 km</SelectItem>
                      <SelectItem value="50">50 km</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Source</p>
                  <Select value={source} onValueChange={setSource}>
                    <SelectTrigger className="border-slate-200 bg-[#f4f4f4]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Sources</SelectItem>
                      <SelectItem value="approved_listings">Approved Listings</SelectItem>
                      <SelectItem value="atlas_seed">Seeded Market Data</SelectItem>
                      <SelectItem value="housing">Housing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Top results</p>
                <Select value={k} onValueChange={setK}>
                  <SelectTrigger className="border-slate-200 bg-[#f4f4f4]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="6">6</SelectItem>
                    <SelectItem value="8">8</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={runRecommendation} disabled={isLoading} className="w-full bg-amber-400 text-slate-950 hover:bg-amber-300">
                {isLoading ? "Generating..." : "Generate Recommendations"}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="grid md:grid-cols-3 gap-3">
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Results Returned</p>
                  <p className="text-3xl font-bold mt-1">{results.length}</p>
                </CardContent>
              </Card>
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Avg Similarity</p>
                  <p className="text-3xl font-bold mt-1">{scoreSummary ? `${scoreSummary.avgPercent}%` : "--"}</p>
                </CardContent>
              </Card>
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Top Smart Match</p>
                  <p className="text-3xl font-bold mt-1">{scoreSummary ? `${scoreSummary.topSmartPercent}%` : "--"}</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-slate-200 bg-white">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-accent" />
                  Recommendation Map
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Uses returned plot coordinates from Atlas
                </p>
              </CardHeader>
              <CardContent>
                {results.length > 0 ? (
                  <RecommendationsMap
                    city={district}
                    plots={results}
                    selectedPlotKey={selectedPlotKey}
                    onSelectPlot={setSelectedPlotKey}
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-muted-foreground bg-[#f4f4f4]">
                    Run recommendations to see matched plots on the map.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 text-accent" />
                  Ranked Matches
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {district} • Weighted KNN
                </p>
              </CardHeader>
              <CardContent>
                {!hasSearched && (
                  <p className="text-sm text-muted-foreground">Set your criteria and run recommendations.</p>
                )}

                {hasSearched && error && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                {hasSearched && !error && results.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center bg-[#f4f4f4]">
                    <p className="font-medium">No results in cached city data.</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Syncing can fetch fresh listings for this district.
                    </p>
                    <Button
                      onClick={syncCityAndRetry}
                      disabled={isSyncing}
                      className="mt-4 bg-primary text-white hover:bg-primary/90"
                    >
                      <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? "animate-spin" : ""}`} />
                      {isSyncing ? "Syncing..." : "Sync City Data & Retry"}
                    </Button>
                  </div>
                )}

                {results.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-3">
                    {results.map((plot, index) => (
                      <motion.div
                        key={plot._id || `${plot.area}-${index}`}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        onClick={() => setSelectedPlotKey(plot._id || `${plot.area}-${plot.lat}-${plot.lng}-${index}`)}
                        className={`rounded-xl border p-4 bg-gradient-to-br from-white to-slate-50 cursor-pointer transition-colors ${
                          selectedPlotKey === (plot._id || `${plot.area}-${plot.lat}-${plot.lng}-${index}`)
                            ? "border-amber-400 shadow-sm"
                            : "border-slate-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold line-clamp-1">{plot.area || "Plot Listing"}</p>
                          <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            {((plot.match_score || plot.similarity_score) * 100).toFixed(1)}%
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {plot.city}
                        </p>

                        <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                          <div className="rounded-lg bg-white border border-slate-200 p-2">
                            <p className="text-xs text-muted-foreground">Price</p>
                            <p className="font-semibold">Rs {Math.round((plot.price || 0) / 100000)} L</p>
                          </div>
                          <div className="rounded-lg bg-white border border-slate-200 p-2">
                            <p className="text-xs text-muted-foreground">Area</p>
                            <p className="font-semibold">{plot.area_sqft || 0} sqft</p>
                          </div>
                          <div className="rounded-lg bg-white border border-slate-200 p-2">
                            <p className="text-xs text-muted-foreground">Distance</p>
                            <p className="font-semibold">{plot.distance.toFixed(3)}</p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                          <Target className="w-3.5 h-3.5 text-accent" />
                          Smart score blends KNN similarity with budget, size, and geo fit.
                        </div>
                        {plot.geo_distance_km !== null && plot.geo_distance_km !== undefined && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Geo distance: {plot.geo_distance_km.toFixed(2)} km
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default RecommendationsPage;
