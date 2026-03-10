import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, BrainCircuit, Flame, MapPin, Sparkles, TrendingUp } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchDataIntelligence, type DataIntelligenceResponse } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const DataIntelligencePage = () => {
  const [data, setData] = useState<DataIntelligenceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchDataIntelligence();
        if (active) setData(response);
      } catch (err: any) {
        if (active) setError(err?.message || "Failed to load intelligence data");
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const priceStatsData = useMemo(() => {
    if (!data?.priceStats) return [];
    return [
      { name: "Min", value: data.priceStats.min },
      { name: "Avg", value: data.priceStats.avg },
      { name: "Max", value: data.priceStats.max },
    ];
  }, [data]);

  const areaStatsData = useMemo(() => {
    if (!data?.areaStats) return [];
    return [
      { name: "Min", value: data.areaStats.min },
      { name: "Avg", value: data.areaStats.avg },
      { name: "Max", value: data.areaStats.max },
    ];
  }, [data]);

  const emptyState = !isLoading && (error || data?.status === "empty" || !data?.totalPlots);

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
              Data Intelligence
            </p>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
              Market Signals
              <span className="text-accent"> Powered by Live Listings</span>
            </h1>
            <p className="mt-4 text-white/80 text-lg">
              Monitor pricing, demand, and growth hotspots in one dashboard.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8">
        <div className="container-custom space-y-6">
          {emptyState && (
            <Card className="border-slate-200 bg-white">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {data?.message || error || "No plot data available yet. Analytics will appear once listings are added."}
                </p>
              </CardContent>
            </Card>
          )}

          {!emptyState && (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-3">
                <Card className="border-slate-200 bg-white">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Total Plots</p>
                    <p className="text-3xl font-bold mt-1">
                      {isLoading ? "--" : data?.totalPlots ?? 0}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 bg-white">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Avg Price (Lakhs)</p>
                    <p className="text-3xl font-bold mt-1">
                      {isLoading ? "--" : `INR ${data?.averagePrice ?? 0} L`}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 bg-white">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Avg Area (sqft)</p>
                    <p className="text-3xl font-bold mt-1">
                      {isLoading ? "--" : data?.averageAreaSize ?? 0}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 bg-white">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Most Common City</p>
                    <p className="text-3xl font-bold mt-1">
                      {isLoading ? "--" : data?.mostCommonCity ?? "N/A"}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 bg-white">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Highest Price Plot</p>
                    <p className="text-lg font-semibold mt-1 line-clamp-2">
                      {isLoading
                        ? "--"
                        : data?.highestPricePlot?.price ||
                        (data?.highestPricePlot?.priceLakhs ? `INR ${data.highestPricePlot.priceLakhs} L` : "N/A")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {data?.highestPricePlot?.district || data?.highestPricePlot?.locality || "City N/A"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-slate-200 bg-white">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    Price Analytics
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Min, average, and max price in lakhs</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={priceStatsData}>
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-muted-foreground">Min</p>
                      <p className="text-lg font-semibold mt-1">INR {data?.priceStats?.min ?? 0} L</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-muted-foreground">Average</p>
                      <p className="text-lg font-semibold mt-1">INR {data?.priceStats?.avg ?? 0} L</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-muted-foreground">Max</p>
                      <p className="text-lg font-semibold mt-1">INR {data?.priceStats?.max ?? 0} L</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <BrainCircuit className="w-5 h-5 text-accent" />
                      Top Cities By Listings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data?.topCities?.map(city => (
                      <div key={city.city} className="rounded-xl border border-slate-200 p-4 bg-gradient-to-br from-white to-slate-50">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold line-clamp-1">{city.city}</p>
                          <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            {city.count} listings
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          Avg INR {city.avgPriceLakhs} L
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-accent" />
                        Area Analytics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={areaStatsData}>
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="value" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-xs text-muted-foreground">Min</p>
                          <p className="text-lg font-semibold mt-1">{data?.areaStats?.min ?? 0} sqft</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-xs text-muted-foreground">Average</p>
                          <p className="text-lg font-semibold mt-1">{data?.areaStats?.avg ?? 0} sqft</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-xs text-muted-foreground">Max</p>
                          <p className="text-lg font-semibold mt-1">{data?.areaStats?.max ?? 0} sqft</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <Flame className="w-5 h-5 text-accent" />
                        Demand Insights
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {data?.topCities?.map(area => (
                          <span
                            key={area.city}
                            className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs text-accent"
                          >
                            {area.city}
                            <span className="text-slate-700">({area.count})</span>
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Card className="border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    Facing & Approval Insights
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Facing Distribution</p>
                    <div className="space-y-2">
                      {data?.facingDistribution?.map(item => (
                        <div key={item.label} className="flex items-center justify-between text-sm">
                          <span>{item.label}</span>
                          <span className="text-muted-foreground">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Approval Distribution</p>
                    <div className="space-y-2">
                      {data?.approvalDistribution?.map(item => (
                        <div key={item.label} className="flex items-center justify-between text-sm">
                          <span>{item.label}</span>
                          <span className="text-muted-foreground">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    Feature Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {data?.featureInsights?.map(feature => (
                      <span
                        key={feature.label}
                        className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs text-accent"
                      >
                        {feature.label}
                        <span className="text-slate-700">({feature.count})</span>
                      </span>
                    ))}
                  </div>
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
