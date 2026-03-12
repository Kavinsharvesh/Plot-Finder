import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, FileText, CheckCircle, ArrowRight, Loader2, Building2, Phone, User, Mail, IndianRupee, Ruler, ShieldCheck, X as XIcon } from "lucide-react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  checkSellerEligibility,
  createListing,
  deleteMyListing,
  fetchListingById,
  fetchMyListings,
  getStoredUser,
  isAuthenticated,
  submitSellerApplication,
  updateMyListing,
} from "@/lib/api";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const steps = [
  { icon: FileText, title: "Submit Complete Details", description: "Provide legal, location, size and pricing details." },
  { icon: CheckCircle, title: "Verification", description: "Listing is reviewed before public visibility." },
  { icon: MapPin, title: "Listing Goes Live", description: "Approved plots are shown to serious buyers." },
];

type OwnershipType = "owner" | "agent" | "builder";
type PossessionStatus = "ready_to_register" | "ready_to_construct" | "under_development";
type FacingOption =
  | "north"
  | "south"
  | "east"
  | "west"
  | "north_east"
  | "north_west"
  | "south_east"
  | "south_west";

interface FormState {
  title: string;
  district: string;
  locality: string;
  location: string;
  latitude: string;
  longitude: string;
  imageUrl: string;
  landmark: string;
  plotType: string;
  sizeSqft: string;
  sizeCent: string;
  roadWidthFt: string;
  facing: FacingOption;
  approvalType: string;
  possessionStatus: PossessionStatus;
  ownershipType: OwnershipType;
  priceLakhs: string;
  isNegotiable: boolean;
  description: string;
  amenitiesText: string;
  sellerName: string;
  sellerPhone: string;
  sellerEmail: string;
}

interface ListingItem {
  _id: string;
  title: string;
  district: string;
  locality: string;
  plotType: string;
  sizeSqft: number;
  priceLakhs: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface SellerRequestState {
  name: string;
  email: string;
  phone: string;
  idType: string;
}

const buildInitialForm = (): FormState => {
  const user = getStoredUser();
  return {
    title: "",
    district: "",
    locality: "",
    location: "",
    latitude: "",
    longitude: "",
    imageUrl: "",
    landmark: "",
    plotType: "",
    sizeSqft: "",
    sizeCent: "",
    roadWidthFt: "",
    facing: "east",
    approvalType: "",
    possessionStatus: "ready_to_register",
    ownershipType: "owner",
    priceLakhs: "",
    isNegotiable: false,
    description: "",
    amenitiesText: "",
    sellerName: user?.name || "",
    sellerPhone: user?.phone || "",
    sellerEmail: user?.email || "",
  };
};

const SellPage = () => {
  const loggedIn = isAuthenticated();
  const { toast } = useToast();
  const storedUser = getStoredUser();
  const isSellerUser = storedUser?.role === "seller" || storedUser?.role === "admin";
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [myListings, setMyListings] = useState<ListingItem[]>([]);
  const [sellerView, setSellerView] = useState<"add" | "manage">("add");
  const [editingListingId, setEditingListingId] = useState<string | null>(null);

  const [sellerOption, setSellerOption] = useState<"new" | "signup">("new");
  const [isSubmittingSellerRequest, setIsSubmittingSellerRequest] = useState(false);
  const [sellerRequest, setSellerRequest] = useState<SellerRequestState>({
    name: "",
    email: "",
    phone: "",
    idType: "Aadhaar",
  });
  const [sellerPhoto, setSellerPhoto] = useState<File | null>(null);
  const [governmentIdFile, setGovernmentIdFile] = useState<File | null>(null);

  const [formData, setFormData] = useState<FormState>(buildInitialForm());
  const [plotPhotos, setPlotPhotos] = useState<File[]>([]);
  const [approvalDocument, setApprovalDocument] = useState<File | null>(null);

  const requiredMissing = useMemo(() => {
    const requiredKeys: Array<keyof FormState> = [
      "title",
      "district",
      "locality",
      "location",
      "plotType",
      "sizeSqft",
      "facing",
      "approvalType",
      "priceLakhs",
      "description",
      "sellerName",
      "sellerPhone",
    ];
    return requiredKeys.some((key) => {
      const value = formData[key];
      return typeof value === "string" ? value.trim() === "" : false;
    });
  }, [formData]);

  const pricePerSqft = useMemo(() => {
    const size = Number(formData.sizeSqft);
    const lakhs = Number(formData.priceLakhs);
    if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(lakhs) || lakhs <= 0) return null;
    return Math.round((lakhs * 100000) / size);
  }, [formData.sizeSqft, formData.priceLakhs]);

  const photoPreviews = useMemo(
    () => plotPhotos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [plotPhotos]
  );

  useEffect(() => {
    return () => {
      photoPreviews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [photoPreviews]);

  const loadMyListings = async () => {
    if (!loggedIn || !isSellerUser) return;
    setIsLoadingListings(true);
    try {
      const listings = await fetchMyListings();
      setMyListings(Array.isArray(listings) ? listings : []);
    } catch (error: any) {
      toast({ title: "Could not load your listings", description: error.message, variant: "destructive" });
    } finally {
      setIsLoadingListings(false);
    }
  };

  useEffect(() => {
    loadMyListings();
  }, [loggedIn, isSellerUser]);

  const handleSellerRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerRequest.name.trim() || !sellerRequest.email.trim() || !sellerRequest.phone.trim()) {
      toast({ title: "Missing details", description: "Please fill name, email and phone.", variant: "destructive" });
      return;
    }
    if (!sellerPhoto || !governmentIdFile) {
      toast({ title: "Documents required", description: "Upload seller photo and government ID.", variant: "destructive" });
      return;
    }
    setIsSubmittingSellerRequest(true);
    try {
      const result = await submitSellerApplication(
        {
          name: sellerRequest.name.trim(),
          email: sellerRequest.email.trim(),
          phone: sellerRequest.phone.trim(),
          idType: sellerRequest.idType.trim(),
        },
        {
          sellerPhoto,
          governmentId: governmentIdFile,
        }
      );
      toast({ title: "Seller Request Submitted", description: result.message });
      setSellerRequest({ name: "", email: "", phone: "", idType: "Aadhaar" });
      setSellerPhoto(null);
      setGovernmentIdFile(null);
      setSellerOption("signup");
    } catch (error: any) {
      toast({ title: "Request Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingSellerRequest(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    if (!confirm("Delete this plot listing?")) return;
    try {
      await deleteMyListing(id);
      toast({ title: "Listing removed" });
      setMyListings((prev) => prev.filter((item) => item._id !== id));
      if (editingListingId === id) {
        setEditingListingId(null);
        setFormData(buildInitialForm());
      }
    } catch (error: any) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    }
  };

  const startEditListing = async (id: string) => {
    try {
      const listing = await fetchListingById(id);
      const mapFacing = (value: string): FacingOption => {
        const key = value.toLowerCase().replace(/\s+/g, "_") as FacingOption;
        const allowed: FacingOption[] = ["north", "south", "east", "west", "north_east", "north_west", "south_east", "south_west"];
        return allowed.includes(key) ? key : "east";
      };
      setFormData((prev) => ({
        ...prev,
        title: listing.title || "",
        district: listing.district || "",
        locality: listing.locality || "",
        location: listing.location || "",
        latitude: listing.latitude ? String(listing.latitude) : "",
        longitude: listing.longitude ? String(listing.longitude) : "",
        imageUrl: listing.imageUrl || "",
        landmark: listing.landmark || "",
        plotType: listing.plotType || "",
        sizeSqft: listing.sizeSqft ? String(listing.sizeSqft) : "",
        sizeCent: listing.sizeCent ? String(listing.sizeCent) : "",
        roadWidthFt: listing.roadWidthFt ? String(listing.roadWidthFt) : "",
        facing: mapFacing(listing.facing || "east"),
        approvalType: listing.approvalType || "",
        possessionStatus: listing.possessionStatus || "ready_to_register",
        ownershipType: listing.ownershipType || "owner",
        priceLakhs: listing.priceLakhs ? String(listing.priceLakhs) : "",
        isNegotiable: Boolean(listing.isNegotiable),
        description: listing.description || "",
        amenitiesText: Array.isArray(listing.amenities) ? listing.amenities.join(", ") : "",
        sellerName: listing.sellerName || prev.sellerName,
        sellerPhone: listing.sellerPhone || prev.sellerPhone,
        sellerEmail: listing.sellerEmail || prev.sellerEmail,
      }));
      setEditingListingId(id);
      setSellerView("add");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error: any) {
      toast({ title: "Failed to open listing", description: error.message, variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!loggedIn) {
      toast({
        title: "Login Required",
        description: "Please login before submitting your plot listing.",
        variant: "destructive",
      });
      return;
    }

    if (requiredMissing) {
      toast({ title: "Missing Required Fields", description: "Please complete all required fields.", variant: "destructive" });
      return;
    }

    if (!editingListingId && plotPhotos.length === 0) {
      toast({ title: "Photos Required", description: "Upload at least one plot photo.", variant: "destructive" });
      return;
    }

    if (!editingListingId && !approvalDocument) {
      toast({ title: "Approval PDF Required", description: "Upload an approved layout PDF.", variant: "destructive" });
      return;
    }

    const sizeSqft = Number(formData.sizeSqft);
    const sizeCent = formData.sizeCent.trim() ? Number(formData.sizeCent) : undefined;
    const roadWidthFt = formData.roadWidthFt.trim() ? Number(formData.roadWidthFt) : undefined;
    const latitude = formData.latitude.trim() ? Number(formData.latitude) : undefined;
    const longitude = formData.longitude.trim() ? Number(formData.longitude) : undefined;
    const priceLakhs = Number(formData.priceLakhs);
    const normalizedPhone = formData.sellerPhone.replace(/\D/g, "").replace(/^91(\d{10})$/, "$1");
    const phoneValid = /^[6-9]\d{9}$/.test(normalizedPhone);
    const email = formData.sellerEmail.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!Number.isFinite(sizeSqft) || sizeSqft <= 0 || !Number.isFinite(priceLakhs) || priceLakhs < 0) {
      toast({ title: "Invalid Numeric Values", description: "Check size and price values.", variant: "destructive" });
      return;
    }
    if (!phoneValid) {
      toast({ title: "Invalid Seller Phone", description: "Use a valid 10-digit mobile number.", variant: "destructive" });
      return;
    }
    if (!emailValid) {
      toast({ title: "Invalid Seller Email", description: "Enter your registered seller email address.", variant: "destructive" });
      return;
    }
    if (formData.description.trim().length < 30) {
      toast({ title: "Description Too Short", description: "Please add at least 30 characters.", variant: "destructive" });
      return;
    }
    if (
      (latitude !== undefined && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== undefined && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      toast({ title: "Invalid Coordinates", description: "Latitude/Longitude values are out of range.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const amenities = formData.amenitiesText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const payload = {
        title: formData.title.trim(),
        location: formData.location.trim(),
        latitude,
        longitude,
        imageUrl: formData.imageUrl.trim() || undefined,
        locality: formData.locality.trim(),
        district: formData.district,
        plotType: formData.plotType,
        size: `${sizeSqft} sqft${sizeCent ? ` (${sizeCent} cent)` : ""}`,
        sizeSqft,
        sizeCent,
        price: `Rs ${priceLakhs} Lakhs`,
        priceLakhs,
        isNegotiable: formData.isNegotiable,
        facing: formData.facing.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        approvalType: formData.approvalType.trim(),
        ownershipType: formData.ownershipType,
        roadWidthFt,
        possessionStatus: formData.possessionStatus,
        landmark: formData.landmark.trim(),
        amenities,
        description: formData.description.trim(),
        sellerName: formData.sellerName.trim(),
        sellerPhone: normalizedPhone,
        sellerEmail: formData.sellerEmail.trim(),
      };

      if (editingListingId) {
        await updateMyListing(editingListingId, payload);
        toast({ title: "Listing Updated", description: "Your plot details were updated." });
        setEditingListingId(null);
      } else {
        const result = await createListing(payload, {
          photos: plotPhotos,
          approvalDocument: approvalDocument!,
        });
        toast({ title: "Listing Submitted", description: result.message });
      }
      setFormData(buildInitialForm());
      setPlotPhotos([]);
      setApprovalDocument(null);
      await loadMyListings();
    } catch (error: any) {
      toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const statusVariant = (status: ListingItem["status"]) => {
    if (status === "approved") return "default";
    if (status === "rejected") return "destructive";
    return "secondary";
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <section className="pt-24 pb-16 bg-primary">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              List Your Plot <span className="text-accent">Professionally</span>
            </h1>
            <p className="text-white/80 text-lg mb-8">
              Add complete listing details once and get matched with relevant buyers.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid md:grid-cols-3 gap-6 mt-12"
          >
            {steps.map((step, index) => (
              <div key={index} className="relative">
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
                  <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                    <step.icon className="w-8 h-8 text-accent" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                  <p className="text-white/70">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2 text-white/30 w-6 h-6" />
                )}
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-custom">
          <div className="max-w-5xl mx-auto space-y-8">
            {!loggedIn && (
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">Seller Onboarding</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant={sellerOption === "new" ? "default" : "outline"}
                      className={sellerOption === "new" ? "bg-primary text-white" : ""}
                      onClick={() => setSellerOption("new")}
                    >
                      New Seller Request
                    </Button>
                    <Button
                      type="button"
                      variant={sellerOption === "signup" ? "default" : "outline"}
                      className={sellerOption === "signup" ? "bg-primary text-white" : ""}
                      onClick={() => setSellerOption("signup")}
                    >
                      Approved Seller Signup/Login
                    </Button>
                  </div>

                  {sellerOption === "new" && (
                    <form onSubmit={handleSellerRequestSubmit} className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <Input
                          placeholder="Seller Name *"
                          value={sellerRequest.name}
                          onChange={(e) => setSellerRequest((prev) => ({ ...prev, name: e.target.value }))}
                          disabled={isSubmittingSellerRequest}
                        />
                        <Input
                          type="email"
                          placeholder="Email *"
                          value={sellerRequest.email}
                          onChange={(e) => setSellerRequest((prev) => ({ ...prev, email: e.target.value }))}
                          disabled={isSubmittingSellerRequest}
                        />
                        <Input
                          placeholder="Phone *"
                          value={sellerRequest.phone}
                          onChange={(e) => setSellerRequest((prev) => ({ ...prev, phone: e.target.value }))}
                          disabled={isSubmittingSellerRequest}
                        />
                        <Input
                          placeholder="Government ID Type (Aadhaar/PAN/Passport)"
                          value={sellerRequest.idType}
                          onChange={(e) => setSellerRequest((prev) => ({ ...prev, idType: e.target.value }))}
                          disabled={isSubmittingSellerRequest}
                        />
                        <div>
                          <label className="block text-sm font-medium mb-2">Seller Photo *</label>
                          <Input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            onChange={(e) => setSellerPhoto(e.target.files?.[0] || null)}
                            disabled={isSubmittingSellerRequest}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Government ID Document *</label>
                          <Input
                            type="file"
                            accept="application/pdf,image/jpeg,image/jpg,image/png,image/webp"
                            onChange={(e) => setGovernmentIdFile(e.target.files?.[0] || null)}
                            disabled={isSubmittingSellerRequest}
                          />
                        </div>
                      </div>
                      <Button type="submit" className="bg-primary text-white hover:bg-primary/90" disabled={isSubmittingSellerRequest}>
                        {isSubmittingSellerRequest ? "Submitting..." : "Submit for Admin Verification"}
                      </Button>
                    </form>
                  )}

                  {sellerOption === "signup" && (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Signup is allowed only after admin approves your seller request.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button asChild className="bg-primary text-white hover:bg-primary/90">
                          <Link to="/login?intent=seller-signup&redirect=%2Fsell">Seller Signup</Link>
                        </Button>
                        <Button asChild variant="outline">
                          <Link to="/login?intent=seller-login&redirect=%2Fsell">Existing Seller Login</Link>
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {loggedIn && !isSellerUser && (
              <Card className="border-amber-300 bg-amber-50">
                <CardHeader>
                  <CardTitle className="text-xl">Seller Approval Required</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-slate-700">
                    Your account is not approved as a seller yet. Submit seller verification details and wait for admin approval.
                  </p>
                  <form onSubmit={handleSellerRequestSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <Input
                        placeholder="Seller Name *"
                        value={sellerRequest.name || storedUser?.name || ""}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, name: e.target.value }))}
                      />
                      <Input
                        type="email"
                        placeholder="Email *"
                        value={sellerRequest.email || storedUser?.email || ""}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, email: e.target.value }))}
                      />
                      <Input
                        placeholder="Phone *"
                        value={sellerRequest.phone || storedUser?.phone || ""}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, phone: e.target.value }))}
                      />
                      <Input
                        placeholder="Government ID Type"
                        value={sellerRequest.idType}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, idType: e.target.value }))}
                      />
                      <Input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => setSellerPhoto(e.target.files?.[0] || null)}
                      />
                      <Input
                        type="file"
                        accept="application/pdf,image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => setGovernmentIdFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <Button type="submit" className="bg-primary text-white hover:bg-primary/90" disabled={isSubmittingSellerRequest}>
                      {isSubmittingSellerRequest ? "Submitting..." : "Submit Seller Verification"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {loggedIn && isSellerUser && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={sellerView === "add" ? "default" : "outline"}
                  className={sellerView === "add" ? "bg-primary text-white" : ""}
                  onClick={() => setSellerView("add")}
                >
                  {editingListingId ? "Edit Plot" : "Add Plot"}
                </Button>
                <Button
                  type="button"
                  variant={sellerView === "manage" ? "default" : "outline"}
                  className={sellerView === "manage" ? "bg-primary text-white" : ""}
                  onClick={() => setSellerView("manage")}
                >
                  Manage My Plots
                </Button>
              </div>
            )}

            {loggedIn && isSellerUser && sellerView === "add" && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="shadow-xl">
                <CardHeader>
                    <CardTitle className="text-2xl">{editingListingId ? "Edit Plot Listing" : "Add Plot Listing"}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Building2 className="w-5 h-5" />
                        Property Basics
                      </h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        <Input
                          placeholder="Property title * (e.g. DTCP Approved Corner Plot near Bus Stand)"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          maxLength={90}
                          disabled={isLoading}
                        />
                        <Select
                          value={formData.district}
                          onValueChange={(value) => setFormData({ ...formData, district: value })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="District *" /></SelectTrigger>
                          <SelectContent>
                            {tamilNaduDistricts.map((name) => (
                              <SelectItem key={name} value={name}>{name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="Locality / Area *"
                          value={formData.locality}
                          onChange={(e) => setFormData({ ...formData, locality: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          placeholder="Full address *"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          placeholder="Landmark (optional)"
                          value={formData.landmark}
                          onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          placeholder="Image URL (optional, or use uploader below)"
                          value={formData.imageUrl}
                          onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                          disabled={isLoading}
                        />
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium mb-2">Plot Photos *</label>
                          <Input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            multiple
                            onChange={(e) => {
                              const nextFiles = Array.from(e.target.files || []).slice(0, 10);
                              setPlotPhotos(nextFiles);
                            }}
                            disabled={isLoading}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Upload clear site images. JPG, PNG, or WEBP. Up to 10 photos.
                          </p>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium mb-2">Approved Layout PDF *</label>
                          <Input
                            type="file"
                            accept="application/pdf"
                            onChange={(e) => setApprovalDocument(e.target.files?.[0] || null)}
                            disabled={isLoading}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Upload the government/authority approved layout document as PDF.
                          </p>
                        </div>
                        <Select
                          value={formData.plotType}
                          onValueChange={(value) => setFormData({ ...formData, plotType: value })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="Plot type *" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="residential">Residential</SelectItem>
                            <SelectItem value="commercial">Commercial</SelectItem>
                            <SelectItem value="agricultural">Agricultural</SelectItem>
                            <SelectItem value="industrial">Industrial</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {photoPreviews.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                          {photoPreviews.map((item, idx) => (
                            <div key={`${item.file.name}-${idx}`} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                              <img src={item.url} alt={`Selected ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                onClick={() => setPlotPhotos((prev) => prev.filter((_, i) => i !== idx))}
                              >
                                <XIcon className="w-3.5 h-3.5" />
                              </button>
                              {idx === 0 && (
                                <span className="absolute bottom-1 left-1 text-[10px] font-semibold bg-amber-400 text-slate-900 px-1.5 py-0.5 rounded">
                                  Cover
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Ruler className="w-5 h-5" />
                        Size and Legal Details
                      </h3>
                      <div className="grid md:grid-cols-3 gap-4">
                        <Input
                          type="number"
                          min="1"
                          placeholder="Plot size (sqft) *"
                          value={formData.sizeSqft}
                          onChange={(e) => setFormData({ ...formData, sizeSqft: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Plot size (cent)"
                          value={formData.sizeCent}
                          onChange={(e) => setFormData({ ...formData, sizeCent: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          type="number"
                          min="0"
                          placeholder="Road width (ft)"
                          value={formData.roadWidthFt}
                          onChange={(e) => setFormData({ ...formData, roadWidthFt: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          type="number"
                          step="0.000001"
                          placeholder="Latitude (optional)"
                          value={formData.latitude}
                          onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          type="number"
                          step="0.000001"
                          placeholder="Longitude (optional)"
                          value={formData.longitude}
                          onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                          disabled={isLoading}
                        />
                        <Select
                          value={formData.facing}
                          onValueChange={(value) => setFormData({ ...formData, facing: value as FacingOption })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="Facing *" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="north">North</SelectItem>
                            <SelectItem value="south">South</SelectItem>
                            <SelectItem value="east">East</SelectItem>
                            <SelectItem value="west">West</SelectItem>
                            <SelectItem value="north_east">North-East</SelectItem>
                            <SelectItem value="north_west">North-West</SelectItem>
                            <SelectItem value="south_east">South-East</SelectItem>
                            <SelectItem value="south_west">South-West</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                          value={formData.approvalType}
                          onValueChange={(value) => setFormData({ ...formData, approvalType: value })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="Approval type *" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DTCP Approved">DTCP Approved</SelectItem>
                            <SelectItem value="CMDA Approved">CMDA Approved</SelectItem>
                            <SelectItem value="RERA Registered">RERA Registered</SelectItem>
                            <SelectItem value="Panchayat Approved">Panchayat Approved</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                          value={formData.possessionStatus}
                          onValueChange={(value) => setFormData({ ...formData, possessionStatus: value as PossessionStatus })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="Possession status *" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ready_to_register">Ready to Register</SelectItem>
                            <SelectItem value="ready_to_construct">Ready to Construct</SelectItem>
                            <SelectItem value="under_development">Under Development</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                          value={formData.ownershipType}
                          onValueChange={(value) => setFormData({ ...formData, ownershipType: value as OwnershipType })}
                          disabled={isLoading}
                        >
                          <SelectTrigger><SelectValue placeholder="You are *" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="owner">Owner</SelectItem>
                            <SelectItem value="agent">Agent</SelectItem>
                            <SelectItem value="builder">Builder</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <IndianRupee className="w-5 h-5" />
                        Pricing and Description
                      </h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Expected price (Lakhs) *"
                          value={formData.priceLakhs}
                          onChange={(e) => setFormData({ ...formData, priceLakhs: e.target.value })}
                          disabled={isLoading}
                        />
                        <label className="flex items-center gap-2 text-sm border rounded-md px-3">
                          <input
                            type="checkbox"
                            checked={formData.isNegotiable}
                            onChange={(e) => setFormData({ ...formData, isNegotiable: e.target.checked })}
                            disabled={isLoading}
                          />
                          Price is negotiable
                        </label>
                      </div>
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        Estimated price per sqft:{" "}
                        <span className="font-semibold">
                          {pricePerSqft ? `Rs ${pricePerSqft.toLocaleString("en-IN")}` : "--"}
                        </span>
                      </div>
                      <Input
                        placeholder="Amenities (comma separated: blacktop road, street lights, water line)"
                        value={formData.amenitiesText}
                        onChange={(e) => setFormData({ ...formData, amenitiesText: e.target.value })}
                        disabled={isLoading}
                      />
                      <Textarea
                        placeholder="Detailed description *"
                        rows={4}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        disabled={isLoading}
                      />
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5" />
                        Seller Contact
                      </h3>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="relative">
                          <User className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            placeholder="Seller name *"
                            value={formData.sellerName}
                            onChange={(e) => setFormData({ ...formData, sellerName: e.target.value })}
                            disabled={isLoading}
                          />
                        </div>
                        <div className="relative">
                          <Phone className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            placeholder="Seller phone *"
                            inputMode="numeric"
                            maxLength={14}
                            value={formData.sellerPhone}
                            onChange={(e) => setFormData({ ...formData, sellerPhone: e.target.value })}
                            disabled={isLoading}
                          />
                        </div>
                        <div className="relative">
                          <Mail className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            placeholder="Seller email *"
                            value={formData.sellerEmail}
                            onChange={(e) => setFormData({ ...formData, sellerEmail: e.target.value })}
                            disabled={isLoading}
                          />
                        </div>
                      </div>
                    </div>

                    <Button type="submit" className="w-full btn-gold text-lg py-6" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            {editingListingId ? "Updating Listing..." : "Submitting Listing..."}
                        </>
                      ) : (
                          editingListingId ? "Update Plot Listing" : "Submit Plot Listing"
                      )}
                    </Button>
                    {editingListingId && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          setEditingListingId(null);
                          setFormData(buildInitialForm());
                          setPlotPhotos([]);
                          setApprovalDocument(null);
                        }}
                      >
                        Cancel Edit
                      </Button>
                    )}
                  </form>
                </CardContent>
              </Card>
              </motion.div>
            )}

            {loggedIn && isSellerUser && sellerView === "manage" && (
              <Card>
              <CardHeader>
                  <CardTitle className="text-xl">Your Submitted Listings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoadingListings && <p className="text-sm text-muted-foreground">Loading your listings...</p>}
                {!isLoadingListings && myListings.length === 0 && (
                  <p className="text-sm text-muted-foreground">No listings submitted yet.</p>
                )}
                {myListings.map((listing) => (
                  <div key={listing._id} className="border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{listing.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {listing.locality}, {listing.district} | {listing.sizeSqft} sqft | Rs {listing.priceLakhs} Lakhs
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Submitted on {new Date(listing.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant(listing.status)}>{listing.status}</Badge>
                      <Button type="button" variant="outline" size="sm" onClick={() => startEditListing(listing._id)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="text-red-600 border-red-300" onClick={() => handleDeleteListing(listing._id)}>
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default SellPage;
