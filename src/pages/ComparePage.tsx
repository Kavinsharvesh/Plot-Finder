import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, MapPin, Scale, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fetchListings } from "@/lib/api";
import { clearCompareIds, getCompareIds, getCompareLimit, getCompareUpdatedEventName, toggleCompareId } from "@/lib/compare";
import { getPlotPlaceholder, resolveMediaUrl } from "@/lib/media";
import { toast } from "sonner";

interface CompareListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  approvalType?: string;
  facing?: string;
  possessionStatus?: string;
  roadWidthFt?: number;
  amenities?: string[];
  imageUrl?: string;
  images?: string[];
  photos?: string[];
}

const possessionLabels: Record<string, string> = {
  ready_to_register: "Ready to Register",
  ready_to_construct: "Ready to Construct",
  under_development: "Under Development",
};

const ComparePage = () => {
  const navigate = useNavigate();
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [listings, setListings] = useState<CompareListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setCompareIds(getCompareIds());
    const syncCompare = (event: Event) => {
      const nextIds = (event as CustomEvent<string[]>).detail;
      setCompareIds(Array.isArray(nextIds) ? nextIds : getCompareIds());
    };
    window.addEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
    return () => window.removeEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
  }, []);

  useEffect(() => {
    const loadListings = async () => {
      setIsLoading(true);
      try {
        const rows = await fetchListings({ status: "approved", limit: 500 });
        const selected = Array.isArray(rows)
          ? compareIds
              .map((id) => rows.find((item) => item._id === id))
              .filter((item): item is CompareListing => Boolean(item))
          : [];
        setListings(selected);
      } catch (error) {
        console.error("Failed to load compare listings:", error);
        setListings([]);
      } finally {
        setIsLoading(false);
      }
    };

    void loadListings();
  }, [compareIds]);

  const comparisonRows = useMemo(
    () => [
      { label: "Price", values: listings.map((item) => `Rs ${item.priceLakhs} L`) },
      { label: "Area", values: listings.map((item) => `${item.sizeSqft.toLocaleString()} sqft`) },
      { label: "Price / sqft", values: listings.map((item) => `Rs ${(item.priceLakhs * 100000 / Math.max(item.sizeSqft, 1)).toFixed(0)}`) },
      { label: "Plot Type", values: listings.map((item) => item.plotType.replace(/_/g, " ")) },
      { label: "Approval", values: listings.map((item) => item.approvalType || "Not specified") },
      { label: "Facing", values: listings.map((item) => item.facing || "Not specified") },
      { label: "Possession", values: listings.map((item) => item.possessionStatus ? possessionLabels[item.possessionStatus] || item.possessionStatus : "Not specified") },
      { label: "Road Width", values: listings.map((item) => item.roadWidthFt ? `${item.roadWidthFt} ft` : "Not specified") },
      { label: "Amenities", values: listings.map((item) => item.amenities?.length ? item.amenities.slice(0, 4).join(", ") : "Not specified") },
    ],
    [listings]
  );

  const handleToggleCompare = (listingId: string) => {
    const result = toggleCompareId(listingId);
    if (result.limitReached) {
      toast.error(`Compare supports up to ${getCompareLimit()} listings.`);
      return;
    }
    setCompareIds(result.ids);
    toast.success(result.added ? "Added to compare" : "Removed from compare");
  };

  const handleClearCompare = () => {
    setCompareIds(clearCompareIds());
    toast.success("Compare list cleared");
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      <main className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-24 md:pt-28 pb-12">
        <section className="rounded-[32px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 px-6 py-8 text-white shadow-[0_24px_50px_-28px_rgba(15,23,42,0.65)] md:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-amber-300">Compare Plots</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">Shortlist plots side by side</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">
                Compare pricing, area, approval, facing, possession, and nearby fit before you contact the seller.
              </p>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10">
                <Link to="/buy">Add More Plots</Link>
              </Button>
              <Button variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10" onClick={handleClearCompare}>
                Clear All
              </Button>
            </div>
          </div>
        </section>

        {isLoading ? (
          <Card className="mt-6 border-slate-200 bg-white">
            <CardContent className="py-16 text-center text-muted-foreground">Loading compare shortlist...</CardContent>
          </Card>
        ) : listings.length === 0 ? (
          <Card className="mt-6 border-slate-200 bg-white">
            <CardContent className="py-16 text-center">
              <Scale className="mx-auto h-12 w-12 text-slate-400" />
              <h2 className="mt-4 text-2xl font-semibold">No plots in compare yet</h2>
              <p className="mt-2 text-muted-foreground">Add up to {getCompareLimit()} plots from Buy, saved properties, or plot details.</p>
              <Button className="mt-5 bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={() => navigate("/buy")}>
                Browse Plots
              </Button>
            </CardContent>
          </Card>
        ) : (
          <section className="mt-6 space-y-6">
            <div className="grid gap-4 lg:grid-cols-3">
              {listings.map((listing) => {
                const image = resolveMediaUrl(listing.imageUrl || listing.images?.[0] || listing.photos?.[0]) || getPlotPlaceholder(listing._id || listing.title);
                return (
                  <Card key={listing._id} className="overflow-hidden border-slate-200 bg-white">
                    <div className="h-52 bg-slate-200">
                      <img src={image} alt={listing.title} className="h-full w-full object-cover" />
                    </div>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-xl font-bold line-clamp-2">{listing.title}</h2>
                          <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5" />
                            {listing.locality}, {listing.district}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="rounded-full border border-slate-200 p-2 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          onClick={() => handleToggleCompare(listing._id)}
                          aria-label="Remove from compare"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex gap-2">
                        <Button className="flex-1 bg-amber-400 text-slate-950 hover:bg-amber-300" asChild>
                          <Link to={`/plot/${listing._id}`}>View Details</Link>
                        </Button>
                        <Button variant="outline" className="flex-1 border-slate-200" asChild>
                          <Link to={`/map?plotId=${listing._id}`}>Map View</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card className="overflow-hidden border-slate-200 bg-white">
              <CardContent className="p-0">
                <div className="grid grid-cols-[180px_repeat(3,minmax(0,1fr))]">
                  <div className="border-b border-r border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-600">
                    Attribute
                  </div>
                  {Array.from({ length: getCompareLimit() }).map((_, index) => (
                    <div key={index} className="border-b border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-600">
                      {listings[index] ? `Plot ${index + 1}` : <span className="text-slate-400">Empty slot</span>}
                    </div>
                  ))}

                  {comparisonRows.map((row) => (
                    <div key={row.label} className="contents">
                      <div className="border-r border-t border-slate-200 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-700">
                        {row.label}
                      </div>
                      {Array.from({ length: getCompareLimit() }).map((_, index) => (
                        <div key={`${row.label}-${index}`} className="border-t border-slate-200 px-4 py-4 text-sm text-slate-700">
                          {row.values[index] || <span className="text-slate-400">Add a plot</span>}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button variant="outline" className="border-slate-200" asChild>
                <Link to="/buy">
                  Continue Shortlisting <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ComparePage;
