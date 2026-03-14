import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
  Tag,
  User,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { fetchListingById, isAuthenticated } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";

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
  images?: string[];
  photos?: string[];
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

const formatPlotType = (value?: string) =>
  String(value || "plot")
    .split("_")
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join(" ");

const PlotDetailsPage = () => {
  const { plotId } = useParams();
  const navigate = useNavigate();
  const loggedIn = isAuthenticated();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"photos" | "map">("photos");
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
    void load();
  }, [plotId]);

  const center = useMemo(() => {
    if (!listing) return [78.6569, 11.1271] as [number, number];
    const fallback = districtFallbackCenter[listing.district] || [78.6569, 11.1271];
    return [listing.longitude ?? fallback[0], listing.latitude ?? fallback[1]] as [number, number];
  }, [listing]);

  const galleryImages = useMemo(() => {
    if (!listing) return [];
    const candidates = [listing.imageUrl, ...(listing.images || []), ...(listing.photos || [])]
      .map((item) => resolveMediaUrl(item))
      .filter(Boolean) as string[];
    return Array.from(new Set(candidates));
  }, [listing]);

  useEffect(() => {
    setActiveImageIndex(0);
    setActiveTab("photos");
  }, [listing?._id]);

  useEffect(() => {
    if (!listing || activeTab !== "map" || !mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/satellite-streets-v12",
        center,
        zoom: 14,
      });
      map.addControl(new mapboxgl.NavigationControl(), "bottom-right");
      new mapboxgl.Marker({ color: "#f59e0b" }).setLngLat(center).addTo(map);
      mapRef.current = map;
      return;
    }

    mapRef.current.resize();
    mapRef.current.setCenter(center);
  }, [listing, center, activeTab]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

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
      <div className="min-h-screen bg-[#f6f3ed] text-foreground">
        <Header />
        <div className="container-custom pt-28">Loading listing details...</div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#f6f3ed] text-foreground">
        <Header />
        <div className="container-custom pt-28">
          <h1 className="text-3xl font-bold">Listing not found</h1>
          <Link to="/buy" className="text-amber-600 underline mt-3 inline-block">Back to Listings</Link>
        </div>
      </div>
    );
  }

  const heroImage =
    galleryImages[activeImageIndex] ||
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=800&fit=crop";

  return (
    <div className="min-h-screen bg-[#f6f3ed] text-slate-900">
      <Header />
      <section className="container-custom pt-24 pb-10">
        <div className="mb-4 text-sm text-slate-600">
          <Link to="/" className="hover:text-amber-700">Home</Link> /{" "}
          <Link to="/buy" className="hover:text-amber-700">Plots</Link> / {listing.district} / {listing.title}
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="space-y-5">
            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-4 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <div className="mb-4 flex gap-3">
                <button
                  type="button"
                  className={`rounded-2xl px-5 py-3 text-sm font-semibold transition-colors ${
                    activeTab === "photos" ? "bg-[#343330] text-white" : "border border-[#ddd5c7] bg-white text-slate-700"
                  }`}
                  onClick={() => setActiveTab("photos")}
                >
                  Photos
                </button>
                <button
                  type="button"
                  className={`rounded-2xl px-5 py-3 text-sm font-semibold transition-colors ${
                    activeTab === "map" ? "bg-[#343330] text-white" : "border border-[#ddd5c7] bg-white text-slate-700"
                  }`}
                  onClick={() => setActiveTab("map")}
                >
                  Map
                </button>
              </div>

              {activeTab === "photos" ? (
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-[24px] bg-[#ede7db]">
                    <img src={heroImage} alt={listing.title} className="h-[520px] w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent p-5">
                      <div className="flex items-end justify-between gap-4">
                        <div className="space-y-2 text-white">
                          <span className="inline-flex rounded-full bg-amber-400 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
                            {formatPlotType(listing.plotType)}
                          </span>
                          <p className="max-w-xl text-sm text-white/85">{listing.location}</p>
                        </div>
                        {galleryImages.length > 1 && (
                          <div className="rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
                            {activeImageIndex + 1} / {galleryImages.length}
                          </div>
                        )}
                      </div>
                    </div>

                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="absolute left-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white"
                          onClick={() => setActiveImageIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1))}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          className="absolute right-5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white"
                          onClick={() => setActiveImageIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1))}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {galleryImages.length > 1 && (
                    <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
                      {galleryImages.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          className={`overflow-hidden rounded-2xl border-2 transition-all ${
                            index === activeImageIndex ? "border-amber-400 shadow-lg" : "border-transparent opacity-80"
                          }`}
                          onClick={() => setActiveImageIndex(index)}
                        >
                          <img src={image} alt={`${listing.title} ${index + 1}`} className="h-24 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div ref={mapContainerRef} className="h-[520px] w-full overflow-hidden rounded-[24px]" />
                  <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">Plot Location</p>
                    <p className="mt-1">{listing.location}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)]">
              <h2 className="text-2xl font-bold">Overview</h2>
              <p className="mt-4 text-[15px] leading-7 text-slate-700">
                {listing.description || "No additional description provided for this plot."}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Area</p>
                  <p className="mt-2 text-lg font-semibold">{listing.sizeSqft} Sq.Ft</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Facing</p>
                  <p className="mt-2 text-lg font-semibold">{listing.facing}</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Approval</p>
                  <p className="mt-2 text-lg font-semibold">{listing.approvalType}</p>
                </div>
                <div className="rounded-2xl border border-[#e4dccf] bg-[#faf8f3] p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Possession</p>
                  <p className="mt-2 text-lg font-semibold">{possessionLabel[listing.possessionStatus]}</p>
                </div>
              </div>

              {(listing.amenities || []).length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold">Amenities</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(listing.amenities || []).map((item) => (
                      <span key={item} className="rounded-full border border-[#ddd5c7] bg-[#fffaf0] px-3 py-1.5 text-sm text-slate-700">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-[28px] border border-[#e6dfd2] bg-white p-6 shadow-[0_18px_45px_-30px_rgba(34,24,8,0.45)] xl:sticky xl:top-28">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-700">
                {listing.locality}, {listing.district}
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-tight text-slate-900">{listing.title}</h1>

              <div className="mt-5 rounded-[24px] border border-[#eadfcd] bg-[#fbf6ee] p-5">
                <p className="flex items-center gap-2 text-4xl font-bold text-slate-900">
                  <Tag className="h-6 w-6 text-amber-700" /> Rs {listing.priceLakhs} L
                </p>
                <p className="mt-2 text-sm text-slate-600">Verified listing price for this plot</p>
              </div>

              <div className="mt-5 space-y-4 border-y border-[#ece4d7] py-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <Ruler className="h-5 w-5" />
                    <span>Area</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{listing.sizeSqft} Sq.Ft</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <MapPin className="h-5 w-5" />
                    <span>Plot Type</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{formatPlotType(listing.plotType)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <ShieldCheck className="h-5 w-5" />
                    <span>Approval</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{listing.approvalType}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <CalendarClock className="h-5 w-5" />
                    <span>Possession</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{possessionLabel[listing.possessionStatus]}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-slate-600">
                    <User className="h-5 w-5" />
                    <span>Seller</span>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{listing.sellerName}</span>
                </div>
              </div>

              <div className="mt-5 grid gap-3">
                <Button variant="outline" className="h-12 rounded-2xl border-[#d9cfbf]" onClick={handleContact}>
                  View Number
                </Button>
                <Button className="h-12 rounded-2xl bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={handleContact}>
                  <Phone className="mr-2 h-4 w-4" /> Call Seller
                </Button>
              </div>

              {!loggedIn && (
                <p className="mt-3 text-xs text-slate-500">
                  Login is required before seller contact details are revealed.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default PlotDetailsPage;
