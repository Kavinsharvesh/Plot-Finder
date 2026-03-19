import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, Flame, MapPin, TrendingUp } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchListings } from "@/lib/api";
import { processData } from "@/utils/dataProcessing";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ListingItem = {
  id: string;
  district: string;
  plotType: string;
  priceLakhs: number;
  createdAt: Date;
};

const PRICE_BUCKETS = [
  { label: "0-20L", min: 0, max: 20 },
  { label: "20-40L", min: 20, max: 40 },
  { label: "40-60L", min: 40, max: 60 },
  { label: "60L+", min: 60, max: Infinity },
];

const TYPE_COLORS = ["#f59e0b", "#0ea5e9", "#10b981", "#a855f7", "#f97316"];

const DataIntelligencePage = () => {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [chartData, setChartData] = useState<{ date: string; avgPrice: number; count: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const rows = await fetchListings({ status: "approved", limit: 1000 });
        if (!active) return;
        if (Array.isArray(rows) && rows.length > 0) {
          const normalized = rows.map((row: any) => ({
            id: row._id || row.id,
            district: row.district,
            plotType: row.plotType || "residential",
            priceLakhs: Number(row.priceLakhs) || 0,
            createdAt: row.createdAt,
          }));
          setListings(
            normalized.map((row) => ({
              ...row,
              createdAt: row.createdAt ? new Date(row.createdAt) : new Date(0),
            }))
          );
          setChartData(processData(normalized));
        } else {
          setListings([]);
          setChartData([]);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || "Failed to load intelligence data");
          setListings([]);
          setChartData([]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (listings.length > 0) setIsLoading(false);
  }, [listings]);

  const analytics = useMemo(() => {
    const today = new Date();
    const start = new Date();
    start.setDate(today.getDate() - 29);

    const filtered = listings.filter((item) => {
      const time = item.createdAt.getTime();
      if (!Number.isFinite(time)) return false;
      return time >= start.getTime() && time <= today.getTime();
    });

    const districtDistribution = Object.entries(
      filtered.reduce<Record<string, number>>((acc, item) => {
        acc[item.district] = (acc[item.district] || 0) + 1;
        return acc;
      }, {})
    )
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const typeDistribution = Object.entries(
      filtered.reduce<Record<string, number>>((acc, item) => {
        acc[item.plotType] = (acc[item.plotType] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    const priceRanges = PRICE_BUCKETS.map((bucket) => ({
      range: bucket.label,
      count: filtered.filter((item) => item.priceLakhs >= bucket.min && item.priceLakhs < bucket.max).length,
    }));

    return { districtDistribution, typeDistribution, priceRanges };
  }, [listings]);

  const emptyState = !isLoading && listings.length === 0;

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />

      <section className="bg-gradient-to-b from-[#0f172a] to-[#020617] pt-20 md:pt-24 pb-10 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
              Market Signals
              <span className="text-accent"> Powered by Live Listings</span>
            </h1>
            <p className="mt-4 text-white/80 text-lg">
              Track pricing, demand, and listing velocity with real-time analytics.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-10 md:py-12 lg:py-14">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 space-y-6">
          {error && (
            <Card className="border border-slate-200 bg-white">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                {error}
              </CardContent>
            </Card>
          )}

          {emptyState && (
            <Card className="border border-slate-200 bg-white">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No listings available yet. Analytics will populate as new plots are added.
              </CardContent>
            </Card>
          )}

          {!emptyState && (
            <>
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-amber-600" />
                      Price Trend Graph
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis />
                          <Tooltip />
                          <Line type="monotone" dataKey="avgPrice" stroke="#f59e0b" strokeWidth={3} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Flame className="w-5 h-5 text-amber-600" />
                      Market Activity Graph
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis />
                          <Tooltip />
                          <Area type="monotone" dataKey="count" stroke="#0f172a" fill="#cbd5f5" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-amber-600" />
                      Listings Distribution by District
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.districtDistribution}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="district" tick={{ fontSize: 10 }} />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-amber-600" />
                      Property Type Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.typeDistribution}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={50}
                            outerRadius={90}
                            paddingAngle={4}
                          >
                            {analytics.typeDistribution.map((entry, index) => (
                              <Cell key={entry.name} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-600" />
                    Price Range Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.priceRanges}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="range" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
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


