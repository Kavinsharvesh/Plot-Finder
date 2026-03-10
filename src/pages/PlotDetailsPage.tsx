import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin, Phone, Tag, CalendarClock, Ruler, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { fetchListingById, isAuthenticated } from "@/lib/api";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

interface ListingDetail {
  _id: string;
  title: string;
  district: string;
  locality: string;
  location: string;
  latitude?: number;
  longitude?: number;
  imageUrl?: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  facing: string;
  approvalType: string;
  possessionStatus: "ready_to_register" | "ready_to_construct" | "under_development";
  amenities?: string[];
  description?: string;
  sellerName: string;
  sellerPhone: string;
}

const possessionLabel: Record<ListingDetail["possessionStatus"], string> = {
  ready_to_register: "Ready to Register",
  ready_to_construct: "Ready to Construct",
  under_development: "Under Development",
};

const districtFallbackCenter: Record<string, [number, number]> = {
  Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168],
  Madurai: [78.1198, 9.9252],
  Tiruchirappalli: [78.6932, 10.7905],
};

const PlotDetailsPage = () => {
  const { plotId } = useParams();
  const navigate = useNavigate();
  const loggedIn = isAuthenticated();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      if (!plotId) return;
      setLoading(true);
      try {
        const data = await fetchListingById(plotId);
        setListing(data);
      } catch (error) {
        console.error("Failed to load listing details", error);
        setListing(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [plotId]);

  const center = useMemo(() => {
    if (!listing) return [78.6569, 11.1271] as [number, number];
    const fallback = districtFallbackCenter[listing.district] || [78.6569, 11.1271];
    return [listing.longitude ?? fallback[0], listing.latitude ?? fallback[1]] as [number, number];
  }, [listing]);

  useEffect(() => {
    if (!listing || !mapContainerRef.current || mapRef.current) return;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center,
      zoom: 14,
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    new mapboxgl.Marker({ color: "#f59e0b" }).setLngLat(center).addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [listing, center]);

  const handleContact = () => {
    if (!listing) return;
    if (!loggedIn) {
      const redirect = encodeURIComponent(`/plots/${listing._id}`);
      navigate(`/login?redirect=${redirect}&intent=plot-view`);
      return;
    }
    window.location.href = `tel:${listing.sellerPhone}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f4f4] text-foreground">
        <Header />
        <div className="container-custom pt-28">Loading listing details...</div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#f4f4f4] text-foreground">
        <Header />
        <div className="container-custom pt-28">
          <h1 className="text-3xl font-bold">Listing not found</h1>
          <Link to="/buy" className="text-amber-300 underline mt-3 inline-block">Back to Listings</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      <section className="container-custom pt-24 pb-8">
        <div className="text-sm text-muted-foreground mb-3">
          Home / Plots in {listing.district} / {listing.locality} / {listing.title}
        </div>

        <div className="grid lg:grid-cols-[1fr_420px] gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <img
              src={listing.imageUrl || "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=800&fit=crop"}
              alt={listing.title}
              className="w-full h-[420px] object-cover rounded-xl"
            />
            <div className="mt-4 relative">
              <div ref={mapContainerRef} className="w-full h-[360px] rounded-xl overflow-hidden" />
              <div className="absolute left-3 top-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <p className="font-semibold">Map Location</p>
                <p>{listing.locality}, {listing.district}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xl text-slate-700">{listing.locality}, {listing.district}</p>
              <h1 className="text-4xl font-bold leading-tight mt-2">{listing.title}</h1>
              <div className="mt-4 border border-slate-200 rounded-xl p-4">
                <p className="text-4xl font-bold flex items-center gap-2 text-amber-300">
                  <Tag className="w-6 h-6" /> Rs {listing.priceLakhs} L
                </p>
                <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                  <div className="flex items-center gap-2"><Ruler className="w-4 h-4" /> {listing.sizeSqft} Sq.Ft</div>
                  <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {listing.plotType}</div>
                  {listing.approvalType && (
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" /> {listing.approvalType}
                    </div>
                  )}
                  <div className="flex items-center gap-2"><CalendarClock className="w-4 h-4" /> {possessionLabel[listing.possessionStatus]}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <Button variant="outline" className="border-slate-200" onClick={handleContact}>View Number</Button>
                <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={handleContact}>
                  <Phone className="w-4 h-4 mr-1" /> Call Seller
                </Button>
              </div>
              {!loggedIn && (
                <p className="text-xs text-amber-300 mt-2">
                  Login required to reveal seller number.
                </p>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-2xl font-bold mb-3">Property Details</h2>
              <div className="flex flex-wrap gap-2 mb-4">
                {(listing.amenities || []).map((item) => (
                  <span key={item} className="text-sm px-3 py-1 rounded-full border border-slate-200 bg-slate-100">
                    {item}
                  </span>
                ))}
              </div>
              <p className="text-slate-700">{listing.description || "No additional description provided."}</p>
              <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-muted-foreground">Facing</p>
                  <p className="font-semibold">{listing.facing}</p>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-muted-foreground">Seller</p>
                  <p className="font-semibold">{listing.sellerName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default PlotDetailsPage;


