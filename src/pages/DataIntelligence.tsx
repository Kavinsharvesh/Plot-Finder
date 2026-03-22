import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeIndianRupee,
  BarChart3,
  BrainCircuit,
  Building2,
  Compass,
  Flame,
  Layers3,
  MapPin,
  Radar,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchDataIntelligence, type DataIntelligenceResponse } from "@/lib/api";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const intelligenceSuites = [
  {
    icon: Radar,
    title: "Market Discovery",
    description: "See where listing velocity, pricing bands, and district concentration are rising together.",
  },
  {
    icon: BadgeIndianRupee,
    title: "Price Benchmarking",
    description: "Compare minimum, average, and premium ticket sizes before entering a micro-market.",
  },
  {
    icon: Compass,
    title: "Geo-Ready Decisions",
    description: "Pair intelligence with map-visible coordinates so teams can shortlist faster on-ground.",
  },
  {
    icon: BrainCircuit,
    title: "Buyer Intent Layer",
    description: "Translate district analytics into clearer discovery paths for buyers, sellers, and land teams.",
  },
];

const formatLakhs = (value?: number) => {
  if (value === undefined || value === null) return "--";
  return `INR ${value} L`;
};

const ENTRY_RANGE_FLOOR_LAKHS = 20;

const DataIntelligencePage = () => {
  const [data, setData] = useState<DataIntelligenceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = useState("all");

  useEffect(() => {
    let active = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchDataIntelligence({
          district: districtFilter === "all" ? undefined : districtFilter,
        });
        if (active) {
          setData(response);
        }
      } catch (err: unknown) {
        if (active) {
          setData(null);
          setError(err instanceof Error ? err.message : "Failed to load intelligence data");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [districtFilter]);

  const priceStatsData = useMemo(() => {
    if (!data?.priceStats) return [];
    return [
      { name: "Min", value: Math.max(data.priceStats.min || 0, ENTRY_RANGE_FLOOR_LAKHS) },
      { name: "Average", value: data.priceStats.avg },
      { name: "Premium", value: data.priceStats.max },
    ];
  }, [data]);

  const areaStatsData = useMemo(() => {
    if (!data?.areaStats) return [];
    return [
      { name: "Compact", value: data.areaStats.min },
      { name: "Typical", value: data.areaStats.avg },
      { name: "Large", value: data.areaStats.max },
    ];
  }, [data]);

  const topCities = data?.topCities || [];
  const topFacing = data?.facingDistribution?.slice(0, 4) || [];
  const topApprovals = data?.approvalDistribution?.slice(0, 4) || [];
  const topFeatures = data?.featureInsights?.slice(0, 8) || [];
  const districtComparison = data?.districtComparison?.slice(0, 6) || [];
  const emptyState = !isLoading && (!data || data.status === "empty" || !data.totalPlots);

  const highlightMetrics = useMemo(
    () => [
      {
        label: "Tracked Plots",
        value: isLoading ? "--" : data?.totalPlots ?? 0,
        tone: "text-white",
      },
      {
        label: "Average Ticket Size",
        value: isLoading ? "--" : `${data?.averagePrice ?? 0} L`,
        tone: "text-amber-300",
      },
      {
        label: "Most Active District",
        value: isLoading ? "--" : data?.mostCommonCity ?? "N/A",
        tone: "text-sky-300",
      },
    ],
    [data, isLoading]
  );

  return (
    <div className="min-h-screen bg-[#eef2f7] text-slate-950">
      <Header />

      <section className="relative overflow-hidden bg-[#08101d] pt-24 pb-14 text-white md:pt-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(14,165,233,0.18),_transparent_30%),radial-gradient(circle_at_left,_rgba(245,158,11,0.16),_transparent_28%)]" />
        <div className="container-custom relative space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end"
          >
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-[0.24em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Market Intelligence Engine
              </div>
              <div className="space-y-4">
                <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
                  Intelligence that feels like a product, not just a chart dump.
                </h1>
                <p className="max-w-2xl text-base leading-7 text-white/70 md:text-lg">
                  Pricing, district demand, approvals, and inventory signals are already flowing through the platform.
                  This page turns those signals into a decision layer for pricing, district selection, supply discovery,
                  and buyer targeting.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {highlightMetrics.map((metric) => (
                <div key={metric.label} className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">{metric.label}</p>
                  <p className={`mt-3 text-3xl font-bold ${metric.tone}`}>{metric.value}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {intelligenceSuites.map((suite, index) => (
              <motion.div
                key={suite.title}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * index, duration: 0.45 }}
                className="rounded-3xl border border-white/10 bg-white/[0.04] p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/8 text-amber-300">
                  <suite.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{suite.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/65">{suite.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="container-custom space-y-6">
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">District scope</p>
                <p className="text-sm text-muted-foreground">
                  Switch between Tamil Nadu-wide intelligence and a single district view.
                </p>
              </div>
              <div className="w-full md:w-[280px]">
                <Select value={districtFilter} onValueChange={setDistrictFilter}>
                  <SelectTrigger className="border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="all">All Districts</SelectItem>
                    {tamilNaduDistricts.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {error && (
            <Card className="border border-slate-200 bg-white shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">{error}</CardContent>
            </Card>
          )}

          {emptyState && (
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {data?.message || error || "No plot data available yet. Analytics will appear once listings are added."}
                </p>
              </CardContent>
            </Card>
          )}

          {!emptyState && (
            <>
              <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
                  <CardHeader className="border-b border-slate-100 bg-slate-50/80">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <BarChart3 className="h-5 w-5 text-amber-500" />
                      Price Intelligence Board
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Market entry, median comfort zone, and premium ceiling across active plots.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-6 p-6">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="rounded-2xl bg-slate-950 p-4 text-white">
                        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Entry Range</p>
                        <p className="mt-3 text-3xl font-bold">
                          {formatLakhs(Math.max(data?.priceStats?.min || 0, ENTRY_RANGE_FLOOR_LAKHS))}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-amber-50 p-4 text-slate-950">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Market Mean</p>
                        <p className="mt-3 text-3xl font-bold">{formatLakhs(data?.priceStats?.avg)}</p>
                      </div>
                      <div className="rounded-2xl bg-sky-50 p-4 text-slate-950">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Premium Edge</p>
                        <p className="mt-3 text-3xl font-bold">{formatLakhs(data?.priceStats?.max)}</p>
                      </div>
                    </div>
                    <div className="h-80 rounded-3xl border border-slate-100 bg-white p-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={priceStatsData}>
                          <XAxis dataKey="name" axisLine={false} tickLine={false} />
                          <YAxis axisLine={false} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="value" fill="#f59e0b" radius={[14, 14, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <Flame className="h-5 w-5 text-amber-500" />
                        Hotspot Snapshot
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 p-4">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Top District</p>
                          <p className="mt-3 text-2xl font-bold">{topCities[0]?.city || data?.mostCommonCity || "N/A"}</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {topCities[0]
                              ? `${topCities[0].count} listings | Avg ${formatLakhs(topCities[0].avgPriceLakhs)}`
                              : "Waiting for more signals"}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 p-4">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Typical Plot Size</p>
                          <p className="mt-3 text-2xl font-bold">{data?.areaStats?.avg ?? 0} sqft</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            Size band between {data?.areaStats?.min ?? 0} and {data?.areaStats?.max ?? 0} sqft
                          </p>
                        </div>
                      </div>

                      <div className="rounded-3xl bg-[#0b1220] p-5 text-white">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs uppercase tracking-[0.18em] text-white/45">Premium Listing Signal</p>
                            <h3 className="mt-3 text-xl font-semibold">
                              {data?.highestPricePlot?.title || "Highest value plot"}
                            </h3>
                            <p className="mt-2 text-sm text-white/65">
                              {data?.highestPricePlot?.district ||
                                data?.highestPricePlot?.locality ||
                                "District unavailable"}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-white/8 px-4 py-3 text-right">
                            <p className="text-xs uppercase tracking-[0.16em] text-white/45">Top Price</p>
                            <p className="mt-2 text-2xl font-bold">
                              {data?.highestPricePlot?.priceLakhs
                                ? formatLakhs(data.highestPricePlot.priceLakhs)
                                : data?.highestPricePlot?.price || "N/A"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <Layers3 className="h-5 w-5 text-sky-500" />
                        Area Mix
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-72 rounded-3xl border border-slate-100 bg-white p-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={areaStatsData}>
                            <XAxis dataKey="name" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip />
                            <Bar dataKey="value" fill="#0ea5e9" radius={[14, 14, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
                <Card className="border-slate-200 bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <MapPin className="h-5 w-5 text-amber-500" />
                      District Momentum
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Where listing depth and average ticket size are building visible momentum.
                    </p>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2">
                    {topCities.map((city, index) => (
                      <div
                        key={city.city}
                        className={`rounded-3xl border p-5 ${
                          index === 0 ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">District</p>
                            <h3 className="mt-2 text-xl font-semibold">{city.city}</h3>
                          </div>
                          <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
                            #{index + 1}
                          </div>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-white p-3">
                            <p className="text-xs text-slate-500">Listings</p>
                            <p className="mt-2 text-2xl font-bold">{city.count}</p>
                          </div>
                          <div className="rounded-2xl bg-white p-3">
                            <p className="text-xs text-slate-500">Avg Price</p>
                            <p className="mt-2 text-2xl font-bold">{city.avgPriceLakhs}L</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <Building2 className="h-5 w-5 text-amber-500" />
                        Compliance and Preference Signals
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-6 md:grid-cols-2">
                      <div>
                        <p className="mb-3 text-sm font-medium text-slate-600">Facing Distribution</p>
                        <div className="space-y-3">
                          {topFacing.map((item) => (
                            <div
                              key={item.label}
                              className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm"
                            >
                              <span>{item.label}</span>
                              <span className="font-semibold text-slate-700">{item.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-3 text-sm font-medium text-slate-600">Approval Distribution</p>
                        <div className="space-y-3">
                          {topApprovals.map((item) => (
                            <div
                              key={item.label}
                              className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm"
                            >
                              <span>{item.label}</span>
                              <span className="font-semibold text-slate-700">{item.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <TrendingUp className="h-5 w-5 text-sky-500" />
                        Feature Intelligence
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {topFeatures.map((feature) => (
                          <span
                            key={feature.label}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700"
                          >
                            {feature.label}
                            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500">
                              {feature.count}
                            </span>
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Building2 className="h-5 w-5 text-sky-500" />
                    District Comparison Board
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Compare listing depth, average price, and average area across top districts.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="h-80 rounded-3xl border border-slate-100 bg-white p-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={districtComparison}>
                        <XAxis dataKey="district" axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={60} />
                        <YAxis yAxisId="left" axisLine={false} tickLine={false} />
                        <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar yAxisId="left" dataKey="count" fill="#f59e0b" radius={[10, 10, 0, 0]} name="Listings" />
                        <Bar yAxisId="right" dataKey="avgPriceLakhs" fill="#0ea5e9" radius={[10, 10, 0, 0]} name="Avg Price (L)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <BarChart3 className="h-5 w-5 text-amber-500" />
                    Data Confidence Layer
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                  {[
                    { label: "Total plots", value: data?.totalPlots ?? 0 },
                    { label: "Average price", value: `${data?.averagePrice ?? 0} L` },
                    { label: "Market state", value: data?.status === "ok" ? "Healthy" : "Sparse" },
                    { label: "District view", value: data?.activeDistrict || "Tamil Nadu" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.label}</p>
                      <p className="mt-3 text-2xl font-bold text-slate-950">{item.value}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default DataIntelligencePage;
