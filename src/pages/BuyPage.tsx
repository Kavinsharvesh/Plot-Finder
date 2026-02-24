import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, MapPin, Filter, Grid3X3, List, Loader2, Home, Maximize2, DollarSign, RefreshCw, AlertCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { fetchProperties, triggerScrape, fetchScrapeStatus, type Property } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const BuyPage = () => {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyType, setPropertyType] = useState("all");
  const [sortBy, setSortBy] = useState("-scrapedAt");
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScraping, setIsScraping] = useState(false);
  const [hasData, setHasData] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { toast } = useToast();

  // Check if we have any data, and load it
  const loadProperties = async (page = 1) => {
    setIsLoading(true);
    try {
      const params: any = { page, limit: 24, sort: sortBy };
      if (searchQuery) params.search = searchQuery;
      if (propertyType && propertyType !== "all") params.propertyType = propertyType;

      const result = await fetchProperties(params);
      setProperties(result.properties);
      setTotalResults(result.pagination.total);
      setTotalPages(result.pagination.totalPages);
      setCurrentPage(result.pagination.page);
      setHasData(result.pagination.total > 0);
    } catch (error) {
      console.log("API unavailable, no properties to show");
      setProperties([]);
      setHasData(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, [sortBy]);

  const handleSearch = () => {
    loadProperties(1);
  };

  // Trigger a new scrape to get fresh data
  const handleScrape = async (location = "") => {
    setIsScraping(true);
    try {
      toast({ title: "🔍 Scraping started", description: `Fetching real-time property data${location ? ` for "${location}"` : ''}... This may take 1-2 minutes.` });

      const result = await triggerScrape({
        location: location || "Texas",
        maxItems: 20,
      });

      toast({
        title: "✅ Scrape complete!",
        description: `${result.saved} new properties found, ${result.updated} updated.`
      });

      // Reload properties
      await loadProperties(1);
    } catch (error: any) {
      toast({
        title: "Scrape failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsScraping(false);
    }
  };

  const formatPrice = (property: Property) => {
    if (property.priceFormatted) return property.priceFormatted;
    if (property.price) return `$${property.price.toLocaleString()}`;
    return "Price on request";
  };

  const formatSize = (property: Property) => {
    if (property.lotSizeAcres && property.lotSizeAcres >= 1) {
      return `${property.lotSizeAcres} acres`;
    }
    if (property.lotSizeSqft) return `${property.lotSizeSqft.toLocaleString()} sqft`;
    if (property.lotSize) return property.lotSize;
    if (property.livingArea) return `${property.livingArea.toLocaleString()} sqft`;
    return "";
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      land: "Land",
      residential: "Residential",
      commercial: "Commercial",
      farm: "Farm/Ranch",
      industrial: "Industrial",
      multi_family: "Multi-Family",
      other: "Other",
    };
    return labels[type] || type;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="pt-24 pb-12 bg-primary">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Find Your Perfect <span className="text-accent">Property</span>
            </h1>
            <p className="text-white/80 text-lg max-w-2xl mx-auto">
              Browse real-time property listings powered by live market data
            </p>
          </motion.div>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-4 md:p-6 shadow-xl max-w-4xl mx-auto"
          >
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 flex items-center gap-2 bg-slate-50 rounded-xl px-4">
                <Search className="w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by location, city, address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="border-0 bg-transparent focus-visible:ring-0"
                />
              </div>
              <Select value={propertyType} onValueChange={setPropertyType}>
                <SelectTrigger className="w-full md:w-40 bg-slate-50 border-0">
                  <SelectValue placeholder="Property Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="land">Land/Lots</SelectItem>
                  <SelectItem value="residential">Residential</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                  <SelectItem value="farm">Farm/Ranch</SelectItem>
                  <SelectItem value="industrial">Industrial</SelectItem>
                </SelectContent>
              </Select>
              <Button className="btn-gold" onClick={handleSearch}>
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Filters & Results */}
      <section className="py-12">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Available Properties</h2>
              <p className="text-muted-foreground">
                {isLoading ? "Loading..." : `${totalResults} properties found`}
                {hasData && <span className="text-green-600 ml-2 text-xs font-medium">● Live data</span>}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Scrape Button */}
              <Button
                variant="outline"
                className="gap-2 border-accent text-accent hover:bg-accent hover:text-primary"
                onClick={() => handleScrape(searchQuery || "")}
                disabled={isScraping}
              >
                <RefreshCw className={`w-4 h-4 ${isScraping ? 'animate-spin' : ''}`} />
                {isScraping ? 'Scraping...' : 'Fetch New Data'}
              </Button>
              <Select value={sortBy} onValueChange={(v) => { setSortBy(v); }}>
                <SelectTrigger className="w-36 bg-white border">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="-scrapedAt">Newest</SelectItem>
                  <SelectItem value="price">Price: Low → High</SelectItem>
                  <SelectItem value="-price">Price: High → Low</SelectItem>
                  <SelectItem value="-lotSizeSqft">Largest First</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2 rounded ${viewMode === "grid" ? "bg-white shadow" : ""}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 rounded ${viewMode === "list" ? "bg-white shadow" : ""}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-accent" />
              <span className="ml-3 text-muted-foreground">Loading properties...</span>
            </div>
          )}

          {/* Empty State — No data yet */}
          {!isLoading && !hasData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-accent" />
              </div>
              <h3 className="text-2xl font-bold mb-3">No Properties Yet</h3>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Click the button below to fetch real-time property listings from the market. This will scrape the latest available properties.
              </p>
              <Button
                className="btn-gold text-lg px-8 py-6"
                onClick={() => handleScrape("")}
                disabled={isScraping}
              >
                <RefreshCw className={`w-5 h-5 mr-2 ${isScraping ? 'animate-spin' : ''}`} />
                {isScraping ? 'Fetching Properties...' : 'Fetch Real-Time Properties'}
              </Button>
            </motion.div>
          )}

          {/* Results Grid */}
          {!isLoading && hasData && (
            <>
              <div className={`grid gap-6 ${viewMode === "grid" ? "md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
                {properties.map((property, index) => (
                  <motion.div
                    key={property._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 group h-full">
                      <div className="relative overflow-hidden">
                        {property.imageUrl ? (
                          <img
                            src={property.imageUrl}
                            alt={property.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-52 object-cover group-hover:scale-105 transition-transform duration-500"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&h=400&fit=crop";
                            }}
                          />
                        ) : (
                          <div className="w-full h-52 bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                            <Home className="w-12 h-12 text-slate-400" />
                          </div>
                        )}
                        <div className="absolute top-3 left-3 bg-accent text-primary px-3 py-1 rounded-full text-sm font-semibold">
                          {getTypeLabel(property.propertyType)}
                        </div>
                        {property.daysOnMarket && (
                          <div className="absolute top-3 right-3 bg-black/60 text-white px-2 py-1 rounded-full text-xs">
                            {property.daysOnMarket}d on market
                          </div>
                        )}
                      </div>
                      <CardContent className="p-5">
                        <h3 className="font-bold text-lg mb-1 line-clamp-1">{property.title}</h3>
                        <div className="flex items-center gap-2 text-muted-foreground mb-3">
                          <MapPin className="w-4 h-4 flex-shrink-0" />
                          <span className="text-sm line-clamp-1">
                            {property.city && property.state
                              ? `${property.city}, ${property.state}`
                              : property.address || 'Location not available'}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 mb-3 text-sm text-muted-foreground">
                          {formatSize(property) && (
                            <div className="flex items-center gap-1">
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>{formatSize(property)}</span>
                            </div>
                          )}
                          {property.latitude && property.longitude && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              <span>GPS ✓</span>
                            </div>
                          )}
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t">
                          <div>
                            <p className="text-2xl font-bold text-accent">{formatPrice(property)}</p>
                            {property.pricePerSqft && (
                              <p className="text-xs text-muted-foreground">${property.pricePerSqft}/sqft</p>
                            )}
                          </div>
                          {property.detailUrl ? (
                            <a href={property.detailUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" className="btn-gold">View Details</Button>
                            </a>
                          ) : (
                            <Button size="sm" className="btn-gold">View Details</Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-10">
                  <Button
                    variant="outline"
                    disabled={currentPage <= 1}
                    onClick={() => loadProperties(currentPage - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={currentPage >= totalPages}
                    onClick={() => loadProperties(currentPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BuyPage;
