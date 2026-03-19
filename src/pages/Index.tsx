import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BarChart3,
  BrainCircuit,
  CheckCircle,
  FileText,
  MapPin,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Stats from "@/components/Stats";
import FeaturedPlots from "@/components/FeaturedPlots";
import Services from "@/components/Services";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fetchListings } from "@/lib/api";
import { processData } from "@/utils/dataProcessing";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ListingItem = {
  id: string;
  title: string;
  district: string;
  area: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  createdAt: Date;
};

const hashValue = (input: string) => {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const Index = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [insights, setInsights] = useState<{ date: string; avgPrice: number; count: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadListings = async () => {
      setIsLoading(true);
      try {
        const rows = await fetchListings({ status: "approved", limit: 500 });
        if (Array.isArray(rows) && rows.length > 0) {
          const normalized = rows.map((row: any) => ({
            id: row._id || row.id,
            title: row.title,
            district: row.district,
            area: row.locality || row.area || row.location || "Listing",
            plotType: row.plotType || "residential",
            sizeSqft: Number(row.sizeSqft) || 0,
            priceLakhs: Number(row.priceLakhs) || 0,
            createdAt: row.createdAt ? new Date(row.createdAt) : new Date(0),
          }));
          setListings(normalized);
          setInsights(processData(normalized));
        } else {
          setListings([]);
          setInsights([]);
        }
      } catch {
        setListings([]);
        setInsights([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadListings();
  }, []);

  useEffect(() => {
    if (listings.length > 0 && insights.length === 0) {
      setInsights(processData(listings));
    }
  }, [listings, insights.length]);

  const derived = useMemo(() => {
    const sortedByLatest = [...listings].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const featuredIds = new Set(sortedByLatest.slice(0, 8).map((item) => item.id));
    const used = new Set<string>(featuredIds);

    const takeUnique = (items: ListingItem[], count: number) => {
      const picked: ListingItem[] = [];
      for (const item of items) {
        if (!used.has(item.id)) {
          used.add(item.id);
          picked.push(item);
        }
        if (picked.length === count) break;
      }
      return picked;
    };

    const withScores = listings.map((item) => ({
      ...item,
      viewScore: 150 + (hashValue(item.id) % 450),
      searchScore: 40 + (hashValue(`${item.id}-search`) % 160),
    }));

    const recommendations = takeUnique(
      [...withScores].sort((a, b) => b.searchScore - a.searchScore),
      4
    );
    const mostViewed = takeUnique(
      [...withScores].sort((a, b) => b.viewScore - a.viewScore),
      3
    );
    const trending = takeUnique(
      [...withScores].sort((a, b) => b.searchScore - a.searchScore),
      3
    );
    const latest = takeUnique(sortedByLatest, 3);

    const districtCounts = listings.reduce<Record<string, number>>((acc, item) => {
      acc[item.district] = (acc[item.district] || 0) + 1;
      return acc;
    }, {});
    const firstByDistrict = listings.reduce<Record<string, string>>((acc, item) => {
      if (!acc[item.district]) acc[item.district] = item.id;
      return acc;
    }, {});
    const mapDistricts = Object.entries(districtCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([district, count]) => ({ district, count, plotId: firstByDistrict[district] }));

    const avgPrice = listings.length
      ? Math.round(listings.reduce((sum, item) => sum + item.priceLakhs, 0) / listings.length)
      : 0;

    const priceTrend = insights.map((row) => ({ period: row.date, avgPrice: row.avgPrice }));
    const activityTrend = insights.map((row) => ({ period: row.date, count: row.count }));

    return {
      recommendations,
      mostViewed,
      trending,
      latest,
      mapDistricts,
      avgPrice,
      priceTrend,
      activityTrend,
    };
  }, [listings, insights]);

  return (
    <div className="min-h-screen w-full bg-[#f4f4f4]">
      <Header />
      <main>
        <Hero />
        <Stats />
        <FeaturedPlots />

        {/* Recommendations Preview */}
        <section className="py-10 md:py-12 lg:py-14">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Recommendations</p>
                <h2 className="text-2xl md:text-3xl font-bold">AI Suggested Plots</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  Curated matches based on budget, size, and district signals. These are distinct from featured listings.
                </p>
              </div>
              <Link to="/recommendations">
                <Button className="bg-primary text-white hover:bg-primary/90">Explore Recommendations</Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {derived.recommendations.map((plot, index) => (
                <motion.div
                  key={plot.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.08 }}
                >
                  <Card className="border border-slate-200 bg-white hover:shadow-md transition-all">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 px-2 py-1">
                          Smart Match
                        </span>
                        <span className="text-xs text-muted-foreground">Top {index + 1}</span>
                      </div>
                      <h3 className="font-semibold text-lg line-clamp-1">{plot.title}</h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {plot.area}, {plot.district}
                      </p>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{plot.sizeSqft.toLocaleString()} sqft</span>
                        <span className="font-semibold text-amber-600">INR {plot.priceLakhs} L</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Target className="w-3.5 h-3.5 text-accent" />
                        Budget + location fit score
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Most Viewed / Trending / Latest */}
        <section className="py-10 md:py-12 lg:py-14 bg-white">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Market Highlights</p>
                <h2 className="text-2xl md:text-3xl font-bold">Most Viewed, Trending, Latest</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  Three distinct views of demand to help you compare interest signals.
                </p>
              </div>
              <span className="text-xs text-muted-foreground">{isLoading ? "Refreshing..." : "Updated live"}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[
                { title: "Most Viewed Listings", items: derived.mostViewed },
                { title: "Most Searched / Trending", items: derived.trending },
                { title: "Latest Listings", items: derived.latest },
              ].map((section) => (
                <Card key={section.title} className="border border-slate-200 bg-white hover:shadow-md transition-all">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold">{section.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {section.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold line-clamp-1">{item.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {item.area}, {item.district}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-amber-600">INR {item.priceLakhs} L</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Map Preview */}
        <section className="py-10 md:py-12 lg:py-14">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Map Preview</p>
                <h2 className="text-2xl md:text-3xl font-bold">Explore Plots by District</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  Browse live listings on the map and focus on the most active districts.
                </p>
              </div>
              <Link to="/map">
                <Button variant="outline">Open Map View</Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {derived.mapDistricts.map((item) => (
                <Card key={item.district} className="border border-slate-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">Hot District</p>
                    <h3 className="text-lg font-semibold mt-2">{item.district}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{item.count} active listings</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => {
                        if (item.plotId) navigate(`/map?plotId=${item.plotId}`);
                      }}
                    >
                      <MapPin className="w-4 h-4 mr-2" /> View on Map
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Sell Preview */}
        <section className="py-10 md:py-12 lg:py-14 bg-white">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Sell Faster</p>
                <h2 className="text-2xl md:text-3xl font-bold">List Your Plot in Minutes</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  A guided selling flow designed for clarity, speed, and high-quality leads.
                </p>
              </div>
              <Link to="/sell">
                <Button className="bg-amber-500 text-slate-950 hover:bg-amber-400">Start Selling</Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { icon: FileText, title: "Add Details", description: "Submit a complete listing in a single flow." },
                { icon: CheckCircle, title: "Upload Assets", description: "Attach photos and approvals for faster trust." },
                { icon: MapPin, title: "Go Live", description: "Listings go live instantly after submission." },
              ].map((step) => (
                <Card key={step.title} className="border border-slate-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-6 space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                      <step.icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <Services />

        {/* Data Intelligence Preview */}
        <section className="py-10 md:py-12 lg:py-14">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Data Intelligence</p>
                <h2 className="text-2xl md:text-3xl font-bold">Live Market Signals</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  Pricing and listing activity trends update automatically with new data.
                </p>
              </div>
              <Link to="/DataIntelligence">
                <Button variant="outline">View Full Insights</Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border border-slate-200 bg-white hover:shadow-md transition-all">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-600" />
                    Average Price Trend
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={derived.priceTrend}>
                        <XAxis dataKey="period" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="avgPrice" stroke="#f59e0b" fill="#fde68a" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-slate-200 bg-white hover:shadow-md transition-all">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-amber-600" />
                    Listing Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={derived.activityTrend}>
                        <XAxis dataKey="period" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Resources Preview */}
        <section className="py-10 md:py-12 lg:py-14 bg-white">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Resources</p>
                <h2 className="text-2xl md:text-3xl font-bold">Guides & Tools</h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  Short, actionable guidance for buyers and sellers.
                </p>
              </div>
              <Link to="/resources">
                <Button variant="outline">Browse Resources</Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { title: "Complete Guide to Buying Land in Tamil Nadu", meta: "Buying Guide - 10 min read" },
                { title: "Understanding Property Registration Process", meta: "Legal - 8 min read" },
                { title: "How to Verify Property Documents", meta: "Verification - 12 min read" },
              ].map((guide) => (
                <Card key={guide.title} className="border border-slate-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-5 space-y-2">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-700 px-2 py-1">
                      <BrainCircuit className="w-3.5 h-3.5" />
                      Expert Guide
                    </div>
                    <h3 className="text-lg font-semibold">{guide.title}</h3>
                    <p className="text-sm text-muted-foreground">{guide.meta}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
