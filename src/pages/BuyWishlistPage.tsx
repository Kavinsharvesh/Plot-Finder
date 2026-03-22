import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MapPin, Scale } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fetchFavorites, isAuthenticated, toggleFavorite } from "@/lib/api";
import { getCompareIds, getCompareLimit, getCompareUpdatedEventName, toggleCompareId } from "@/lib/compare";
import { getPlotPlaceholder, resolveMediaUrl } from "@/lib/media";
import { toast } from "sonner";

interface WishlistListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  approvalType?: string;
  imageUrl?: string;
  images?: string[];
  photos?: string[];
}

const BuyWishlistPage = () => {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<WishlistListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login?redirect=/buy/wishlist");
      return;
    }

    const load = async () => {
      setIsLoading(true);
      try {
        const rows = await fetchFavorites();
        setFavorites(Array.isArray(rows) ? rows : []);
      } catch (error) {
        console.error("Failed to load wishlist:", error);
        setFavorites([]);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [navigate]);

  useEffect(() => {
    setCompareIds(getCompareIds());
    const syncCompare = (event: Event) => {
      const nextIds = (event as CustomEvent<string[]>).detail;
      setCompareIds(Array.isArray(nextIds) ? nextIds : getCompareIds());
    };
    window.addEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
    return () => window.removeEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
  }, []);

  const handleToggleFavorite = async (listingId: string) => {
    try {
      await toggleFavorite(listingId);
      setFavorites((current) => current.filter((item) => item._id !== listingId));
      toast.success("Removed from wishlist");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update wishlist");
    }
  };

  const handleToggleCompare = (listingId: string) => {
    const result = toggleCompareId(listingId);
    if (result.limitReached) {
      toast.error(`Compare supports up to ${getCompareLimit()} listings.`);
      return;
    }
    setCompareIds(result.ids);
    toast.success(result.added ? "Added to compare" : "Removed from compare");
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />

      <section className="bg-gradient-to-b from-[#0f172a] to-[#020617] pt-24 md:pt-28 pb-10">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-amber-200">Buy Section</p>
              <h1 className="mt-3 text-3xl md:text-5xl font-bold text-white">My Wishlist</h1>
              <p className="mt-3 max-w-2xl text-sm md:text-base text-white/70">
                Your saved plots live here so you can review, compare, and return to the best options quickly.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10" asChild>
                <Link to="/buy">Back to Buy</Link>
              </Button>
              <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" asChild>
                <Link to="/compare">Open Compare</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-10">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <div className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:underline">Home</Link> / <Link to="/buy" className="hover:underline">Buy</Link> / Wishlist
          </div>

          {isLoading ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="py-16 text-center text-muted-foreground">Loading saved plots...</CardContent>
            </Card>
          ) : favorites.length === 0 ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="py-16 text-center">
                <Heart className="mx-auto h-12 w-12 text-slate-400" />
                <h2 className="mt-4 text-2xl font-semibold">No saved plots yet</h2>
                <p className="mt-2 text-muted-foreground">Save listings from Buy and they will appear here.</p>
                <Button className="mt-5 bg-amber-400 text-slate-950 hover:bg-amber-300" asChild>
                  <Link to="/buy">Browse Plots</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {favorites.map((listing) => {
                const image = resolveMediaUrl(listing.imageUrl || listing.images?.[0] || listing.photos?.[0]) || getPlotPlaceholder(listing._id || listing.title);
                const inCompare = compareIds.includes(listing._id);
                return (
                  <Card key={listing._id} className="overflow-hidden border-slate-200 bg-white">
                    <div className="h-48 bg-slate-200">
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
                        <div className="text-right">
                          <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Price</p>
                          <p className="mt-1 text-2xl font-bold text-amber-600">Rs {listing.priceLakhs} L</p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                        <div className="rounded-2xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Area</p>
                          <p className="mt-1 font-semibold">{listing.sizeSqft} sqft</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Type</p>
                          <p className="mt-1 font-semibold capitalize">{listing.plotType.replace(/_/g, " ")}</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Approval</p>
                          <p className="mt-1 font-semibold line-clamp-1">{listing.approvalType || "N/A"}</p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <Button variant="outline" className="border-slate-200" asChild>
                          <Link to={`/plot/${listing._id}`}>View Details</Link>
                        </Button>
                        <Button variant="outline" className="border-slate-200" onClick={() => navigate(`/map?plotId=${listing._id}`)}>
                          View on Map
                        </Button>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          className="border-slate-200"
                          onClick={() => handleToggleCompare(listing._id)}
                        >
                          <Scale className="mr-2 h-4 w-4" />
                          {inCompare ? "Remove Compare" : "Add Compare"}
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => void handleToggleFavorite(listing._id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BuyWishlistPage;
