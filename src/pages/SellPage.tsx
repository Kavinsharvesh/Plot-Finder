import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, FileText, Loader2, ShieldCheck, X as XIcon } from "lucide-react";
import { motion } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  checkEmailExists,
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
import { isValidEmail } from "@/lib/validation";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const steps = [
  { icon: ShieldCheck, title: "Verify Seller", description: "Submit your seller documents for admin approval." },
  { icon: FileText, title: "Add Plot", description: "Approved seller accounts can submit full plot details." },
  { icon: CheckCircle, title: "Review & Publish", description: "Listings are reviewed by admin before going live." },
];

const plotTypeOptions = [
  { value: "residential", label: "Residential Plot" },
  { value: "commercial", label: "Commercial Plot" },
  { value: "agricultural", label: "Agricultural Land" },
  { value: "industrial", label: "Industrial Land" },
  { value: "villa_plot", label: "Villa Plot" },
  { value: "farm_land", label: "Farm Land" },
  { value: "gated_community_plot", label: "Gated Community Plot" },
  { value: "corner_plot", label: "Corner Plot" },
];

const approvalOptions = ["DTCP Approved", "CMDA Approved"] as const;
const normalizePhone = (value: string) => value.replace(/\D/g, "").slice(0, 10);
const isValidPhone = (value: string) => /^\d{10}$/.test(normalizePhone(value));

interface FormState {
  title: string;
  district: string;
  locality: string;
  location: string;
  landmark: string;
  postalCode: string;
  latitude: string;
  longitude: string;
  plotType: string;
  approval: string;
  sizeSqft: string;
  priceLakhs: string;
  description: string;
  sellerName: string;
  sellerPhone: string;
  sellerEmail: string;
}

interface ListingItem {
  _id: string;
  title: string;
  district: string;
  locality: string;
  sizeSqft: number;
  priceLakhs: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

type SellerAccessStatus = "idle" | "not_found" | "pending" | "approved" | "rejected";

const buildInitialForm = (): FormState => {
  const user = getStoredUser();
  return {
    title: "",
    district: "",
    locality: "",
    location: "",
    landmark: "",
    postalCode: "",
    latitude: "",
    longitude: "",
    plotType: "",
    approval: "",
    sizeSqft: "",
    priceLakhs: "",
    description: "",
    sellerName: user?.name || "",
    sellerPhone: user?.phone || "",
    sellerEmail: user?.email || "",
  };
};

const SellPage = () => {
  const loggedIn = isAuthenticated();
  const user = getStoredUser();
  const canManageListings = loggedIn && (user?.role === "seller" || user?.role === "admin");
  const { toast } = useToast();
  const [sellerView, setSellerView] = useState<"add" | "manage">("add");
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [myListings, setMyListings] = useState<ListingItem[]>([]);
  const [formData, setFormData] = useState<FormState>(buildInitialForm());
  const [coverPhoto, setCoverPhoto] = useState<File | null>(null);
  const [plotPhotos, setPlotPhotos] = useState<File[]>([]);
  const [approvalDocument, setApprovalDocument] = useState<File | null>(null);
  const [sellerRequest, setSellerRequest] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    idType: "aadhar",
  });
  const [sellerPhoto, setSellerPhoto] = useState<File | null>(null);
  const [governmentId, setGovernmentId] = useState<File | null>(null);
  const [isSubmittingSellerRequest, setIsSubmittingSellerRequest] = useState(false);
  const [sellerAccessStatus, setSellerAccessStatus] = useState<SellerAccessStatus>("idle");
  const [sellerReviewNote, setSellerReviewNote] = useState("");
  const [sellerRequestEmailExists, setSellerRequestEmailExists] = useState<boolean | null>(null);
  const [sellerRequestEmailHint, setSellerRequestEmailHint] = useState("");
  const [listingEmailExists, setListingEmailExists] = useState<boolean | null>(null);
  const [listingEmailHint, setListingEmailHint] = useState("");

  const coverPreview = useMemo(
    () => (coverPhoto ? URL.createObjectURL(coverPhoto) : null),
    [coverPhoto]
  );
  const photoPreviews = useMemo(
    () => plotPhotos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [plotPhotos]
  );

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      photoPreviews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [coverPreview, photoPreviews]);

  const loadMyListings = async () => {
    if (!canManageListings) return;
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
    void loadMyListings();
  }, [canManageListings]);

  useEffect(() => {
    setSellerRequest((prev) => ({
      ...prev,
      name: user?.name || prev.name,
      email: user?.email || prev.email,
      phone: user?.phone || prev.phone,
    }));
  }, [user?.email, user?.name, user?.phone]);

  useEffect(() => {
    if (canManageListings) {
      setSellerAccessStatus("approved");
      setSellerReviewNote("");
      return;
    }

    const email = sellerRequest.email.trim();
    const phone = sellerRequest.phone.trim();
    if (!email || !phone) {
      setSellerAccessStatus("idle");
      setSellerReviewNote("");
      return;
    }

    let active = true;
    const loadSellerStatus = async () => {
      try {
        const result = await checkSellerEligibility({ email, phone });
        if (!active) return;
        setSellerAccessStatus(result.status || "not_found");
        setSellerReviewNote(result.reviewNote || "");
      } catch {
        if (!active) return;
        setSellerAccessStatus("idle");
        setSellerReviewNote("");
      }
    };

    void loadSellerStatus();
    return () => {
      active = false;
    };
  }, [canManageListings, sellerRequest.email, sellerRequest.phone]);

  const resetForm = () => {
    setEditingListingId(null);
    setFormData(buildInitialForm());
    setCoverPhoto(null);
    setPlotPhotos([]);
    setApprovalDocument(null);
  };

  const startEditListing = async (id: string) => {
    try {
      const listing = await fetchListingById(id);
      setFormData((prev) => ({
        ...prev,
        title: listing.title || "",
        district: listing.district || "",
        locality: listing.locality || "",
        location: listing.location || "",
        landmark: listing.landmark || "",
        postalCode: listing.postalCode || "",
        latitude: listing.latitude ? String(listing.latitude) : "",
        longitude: listing.longitude ? String(listing.longitude) : "",
        plotType: listing.plotType || "",
        approval: listing.approval || listing.approvalType || "",
        sizeSqft: listing.sizeSqft ? String(listing.sizeSqft) : "",
        priceLakhs: listing.priceLakhs ? String(listing.priceLakhs) : "",
        description: listing.description || "",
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

  const handleDeleteListing = async (id: string) => {
    if (!confirm("Delete this plot listing?")) return;
    try {
      await deleteMyListing(id);
      setMyListings((prev) => prev.filter((item) => item._id !== id));
      if (editingListingId === id) resetForm();
      toast({ title: "Listing removed" });
    } catch (error: any) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canManageListings) {
      toast({
        title: "Seller approval required",
        description: "Complete seller verification and login with an approved seller account before submitting listings.",
        variant: "destructive",
      });
      return;
    }

    const required = [
      formData.title,
      formData.district,
      formData.locality,
      formData.location,
      formData.landmark,
      formData.postalCode,
      formData.latitude,
      formData.longitude,
      formData.plotType,
      formData.approval,
      formData.sizeSqft,
      formData.priceLakhs,
      formData.description,
      formData.sellerName,
      formData.sellerPhone,
      formData.sellerEmail,
    ];

    if (required.some((value) => !value.trim())) {
      toast({ title: "Missing Required Fields", description: "Please complete all required fields.", variant: "destructive" });
      return;
    }

    if (!editingListingId && !coverPhoto) {
      toast({ title: "Cover Photo Required", description: "Upload the main plot photo.", variant: "destructive" });
      return;
    }

    if (!editingListingId && !approvalDocument) {
      toast({ title: "Approval PDF Required", description: "Upload an approved layout PDF.", variant: "destructive" });
      return;
    }

    if (listingEmailExists === false) {
      toast({ title: "Mail does not exist", description: "Please use an existing registered email address.", variant: "destructive" });
      return;
    }

    const normalizedPhone = formData.sellerPhone.replace(/\D/g, "").replace(/^91(\d{10})$/, "$1");
    const email = formData.sellerEmail.trim().toLowerCase();
    if (!isValidEmail(email)) {
      toast({ title: "Invalid Email", description: "Seller email must be a valid email address.", variant: "destructive" });
      return;
    }
    if (!isValidPhone(normalizedPhone)) {
      toast({ title: "Invalid Phone", description: "Seller phone must be exactly 10 digits.", variant: "destructive" });
      return;
    }
    const latitude = formData.latitude.trim() ? Number(formData.latitude) : undefined;
    const longitude = formData.longitude.trim() ? Number(formData.longitude) : undefined;
    const payload = {
      title: formData.title.trim(),
      district: formData.district.trim(),
      locality: formData.locality.trim(),
      location: formData.location.trim(),
      landmark: formData.landmark.trim(),
      postalCode: formData.postalCode.trim(),
      latitude,
      longitude,
      plotType: formData.plotType.trim(),
      approval: formData.approval.trim(),
      size: `${Number(formData.sizeSqft)} sqft`,
      sizeSqft: Number(formData.sizeSqft),
      price: `Rs ${Number(formData.priceLakhs)} Lakhs`,
      priceLakhs: Number(formData.priceLakhs),
      isNegotiable: false,
      facing: "East",
      approvalType: formData.approval.trim(),
      ownershipType: "owner" as const,
      possessionStatus: "ready_to_register" as const,
      amenities: [],
      description: formData.description.trim(),
      sellerName: formData.sellerName.trim(),
      sellerPhone: normalizedPhone,
      sellerEmail: email,
    };

    setIsLoading(true);
    try {
      if (editingListingId) {
        await updateMyListing(editingListingId, payload);
        toast({ title: "Listing Updated", description: "Your plot details were updated." });
      } else {
        const result = await createListing(payload, {
          coverPhoto: coverPhoto!,
          photos: plotPhotos,
          approvalDocument: approvalDocument!,
        });
        toast({ title: "Listing Submitted", description: result.message || "Your listing is now awaiting admin approval." });
      }
      resetForm();
      await loadMyListings();
    } catch (error: any) {
      toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSellerRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sellerRequest.name.trim() || !sellerRequest.email.trim() || !sellerRequest.phone.trim()) {
      toast({ title: "Missing details", description: "Enter your name, email, and phone number.", variant: "destructive" });
      return;
    }
    if (!isValidEmail(sellerRequest.email)) {
      toast({ title: "Invalid Email", description: "Enter a valid email address.", variant: "destructive" });
      return;
    }
    if (!isValidPhone(sellerRequest.phone)) {
      toast({ title: "Invalid Phone", description: "Phone number must be exactly 10 digits.", variant: "destructive" });
      return;
    }

    if (!sellerPhoto || !governmentId) {
      toast({ title: "Documents required", description: "Upload your seller photo and government ID.", variant: "destructive" });
      return;
    }

    if (sellerRequestEmailExists === false) {
      toast({ title: "Mail does not exist", description: "Please create a user account first, then request seller approval.", variant: "destructive" });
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
        { sellerPhoto, governmentId }
      );
      setSellerAccessStatus("pending");
      setSellerReviewNote("");
      setSellerPhoto(null);
      setGovernmentId(null);
      toast({
        title: "Seller verification submitted",
        description: result?.message || "Your request has been sent to admin for approval.",
      });
    } catch (error: any) {
      toast({ title: "Verification failed", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingSellerRequest(false);
    }
  };

  const sellerStatusTone =
    sellerAccessStatus === "approved"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : sellerAccessStatus === "pending"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : sellerAccessStatus === "rejected"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-slate-200 bg-slate-50 text-slate-700";

  const sellerStatusLabel =
    sellerAccessStatus === "approved"
      ? "Seller approved"
      : sellerAccessStatus === "pending"
      ? "Approval pending"
      : sellerAccessStatus === "rejected"
      ? "Verification rejected"
      : sellerAccessStatus === "not_found"
      ? "No verification on file"
      : "Seller verification";

  const validateExistingEmail = async (
    email: string,
    setExists: (value: boolean | null) => void,
    setHint: (value: string) => void
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setExists(null);
      setHint("");
      return;
    }

    try {
      const result = await checkEmailExists(normalizedEmail);
      setExists(result.exists);
      setHint(result.message);
    } catch (error: any) {
      setExists(null);
      setHint(error.message || "Could not verify email right now");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <section className="pt-20 md:pt-24 pb-16 bg-primary">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Sell With <span className="text-accent">Verified Access</span>
            </h1>
            <p className="text-white/80 text-lg mb-8">
              Restore the professional seller flow: verify identity, wait for admin approval, then publish listings through a trusted seller workspace.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 mt-12">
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
                  <ArrowRight className="hidden md:block absolute top-1/2 -right-3 -translate-y-1/2 text-white/30 w-6 h-6" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto space-y-8">
            {!canManageListings && (
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">Seller Access & Approval</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`inline-flex rounded-full border px-3 py-1 text-sm font-medium ${sellerStatusTone}`}>
                    {sellerStatusLabel}
                  </div>
                  <p className="text-muted-foreground">
                    Only seller accounts need admin approval to submit and manage plot listings. Buyer login does not require admin approval.
                  </p>
                  {sellerAccessStatus === "pending" && (
                    <p className="text-sm text-amber-700">
                      Your seller request is under admin review. We’ll unlock seller access after approval.
                    </p>
                  )}
                  {sellerAccessStatus === "approved" && (
                    <p className="text-sm text-emerald-700">
                      Seller approval is active for this email and phone. Log in with your existing approved account to access the seller workspace.
                    </p>
                  )}
                  {sellerAccessStatus === "rejected" && (
                    <p className="text-sm text-red-700">
                      Your seller verification was rejected{sellerReviewNote ? `: ${sellerReviewNote}` : "."}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button asChild>
                      <Link to="/login?redirect=%2Fsell&intent=seller-login">Seller Login</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {!canManageListings && (
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">Request Seller Approval</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSellerRequestSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <Input
                        placeholder="Full name *"
                        value={sellerRequest.name}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, name: e.target.value }))}
                        disabled={isSubmittingSellerRequest}
                      />
                      <Input
                        placeholder="Email address *"
                        type="email"
                        value={sellerRequest.email}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, email: e.target.value }))}
                        onBlur={() => void validateExistingEmail(sellerRequest.email, setSellerRequestEmailExists, setSellerRequestEmailHint)}
                        disabled={isSubmittingSellerRequest}
                      />
                      <div className="md:col-span-2">
                        {sellerRequestEmailHint && (
                          <p className={`text-sm ${sellerRequestEmailExists === false ? "text-red-600" : "text-muted-foreground"}`}>
                            {sellerRequestEmailHint}
                          </p>
                        )}
                      </div>
                      <Input
                        placeholder="Phone number *"
                        value={sellerRequest.phone}
                        onChange={(e) => setSellerRequest((prev) => ({ ...prev, phone: normalizePhone(e.target.value) }))}
                        inputMode="numeric"
                        maxLength={10}
                        disabled={isSubmittingSellerRequest}
                      />
                      <Select value={sellerRequest.idType} onValueChange={(value) => setSellerRequest((prev) => ({ ...prev, idType: value }))} disabled={isSubmittingSellerRequest}>
                        <SelectTrigger>
                          <SelectValue placeholder="ID type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="aadhar">Aadhar</SelectItem>
                          <SelectItem value="pan">PAN</SelectItem>
                          <SelectItem value="driving_license">Driving License</SelectItem>
                          <SelectItem value="passport">Passport</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2">Seller photo *</label>
                        <Input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp"
                          onChange={(e) => setSellerPhoto(e.target.files?.[0] || null)}
                          disabled={isSubmittingSellerRequest}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2">Government ID *</label>
                        <Input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
                          onChange={(e) => setGovernmentId(e.target.files?.[0] || null)}
                          disabled={isSubmittingSellerRequest}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Admin will review your identity documents before enabling seller login and listing access.
                    </p>
                    <Button type="submit" className="w-full btn-gold text-lg py-6" disabled={isSubmittingSellerRequest}>
                      {isSubmittingSellerRequest ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Sending Request...
                        </>
                      ) : (
                        "Submit Seller Verification"
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {canManageListings && (
              <div className="flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h2 className="text-2xl font-bold">Your Plot Workspace</h2>
                  <p className="text-muted-foreground">Submit new listings for admin review or manage your seller inventory.</p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant={sellerView === "add" ? "default" : "outline"} onClick={() => setSellerView("add")}>
                    {editingListingId ? "Edit Plot" : "Add Plot"}
                  </Button>
                  <Button type="button" variant={sellerView === "manage" ? "default" : "outline"} onClick={() => setSellerView("manage")}>
                    Manage My Plots
                  </Button>
                </div>
              </div>
            )}

            {canManageListings && sellerView === "add" && (
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">{editingListingId ? "Edit Plot Listing" : "Add Plot Listing"}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <Input placeholder="Property title *" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} disabled={isLoading} />
                      <Select value={formData.district} onValueChange={(value) => setFormData({ ...formData, district: value })} disabled={isLoading}>
                        <SelectTrigger>
                          <SelectValue placeholder="District *" />
                        </SelectTrigger>
                        <SelectContent>
                          {tamilNaduDistricts.map((district) => (
                            <SelectItem key={district} value={district}>
                              {district}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input placeholder="Locality / Area *" value={formData.locality} onChange={(e) => setFormData({ ...formData, locality: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Full address *" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Nearby landmark *" value={formData.landmark} onChange={(e) => setFormData({ ...formData, landmark: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Postal code / PIN *" value={formData.postalCode} onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Latitude * (exact map pin)" value={formData.latitude} onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Longitude * (exact map pin)" value={formData.longitude} onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} disabled={isLoading} />
                      <div className="md:col-span-2">
                        <p className="text-sm text-muted-foreground">
                          Get these from Google Maps: right-click a spot on the desktop map and select the coordinates shown at the top of the menu, or long-press an area on mobile to drop a pin and view the latitude and longitude in the bottom panel.
                        </p>
                      </div>
                      <Select value={formData.plotType} onValueChange={(value) => setFormData({ ...formData, plotType: value })} disabled={isLoading}>
                        <SelectTrigger>
                          <SelectValue placeholder="Plot type *" />
                        </SelectTrigger>
                        <SelectContent>
                          {plotTypeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={formData.approval} onValueChange={(value) => setFormData({ ...formData, approval: value })} disabled={isLoading}>
                        <SelectTrigger>
                          <SelectValue placeholder="Approval Type *" />
                        </SelectTrigger>
                        <SelectContent>
                          {approvalOptions.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input type="number" min="1" placeholder="Plot size (sqft) *" value={formData.sizeSqft} onChange={(e) => setFormData({ ...formData, sizeSqft: e.target.value })} disabled={isLoading} />
                      <Input type="number" min="0" placeholder="Expected price (Lakhs) *" value={formData.priceLakhs} onChange={(e) => setFormData({ ...formData, priceLakhs: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Seller name *" value={formData.sellerName} onChange={(e) => setFormData({ ...formData, sellerName: e.target.value })} disabled={isLoading} />
                      <Input placeholder="Seller phone *" value={formData.sellerPhone} onChange={(e) => setFormData({ ...formData, sellerPhone: normalizePhone(e.target.value) })} inputMode="numeric" maxLength={10} disabled={isLoading} />
                      <Input placeholder="Seller email *" value={formData.sellerEmail} onChange={(e) => setFormData({ ...formData, sellerEmail: e.target.value })} disabled={isLoading} />
                      <div className="md:col-span-2">
                        <button
                          type="button"
                          className="text-sm text-muted-foreground underline underline-offset-4"
                          onClick={() => void validateExistingEmail(formData.sellerEmail, setListingEmailExists, setListingEmailHint)}
                          disabled={isLoading}
                        >
                          Check whether this mail exists
                        </button>
                        {listingEmailHint && (
                          <p className={`mt-1 text-sm ${listingEmailExists === false ? "text-red-600" : "text-muted-foreground"}`}>
                            {listingEmailHint}
                          </p>
                        )}
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2">Main Plot Photo *</label>
                        <Input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={(e) => setCoverPhoto(e.target.files?.[0] || null)} disabled={isLoading} />
                        <p className="text-xs text-muted-foreground mt-1">This photo will be shown first on the buy page.</p>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2">More Plot Photos</label>
                        <Input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" multiple onChange={(e) => setPlotPhotos(Array.from(e.target.files || []).slice(0, 10))} disabled={isLoading} />
                        <p className="text-xs text-muted-foreground mt-1">These photos will appear in the plot details slider.</p>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2">Approved Layout PDF *</label>
                        <Input type="file" accept="application/pdf" onChange={(e) => setApprovalDocument(e.target.files?.[0] || null)} disabled={isLoading} />
                      </div>
                      <div className="md:col-span-2">
                        <Textarea placeholder="Detailed description *" rows={4} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} disabled={isLoading} />
                      </div>
                    </div>

                    {(coverPreview || photoPreviews.length > 0) && (
                      <div className="space-y-3">
                        {coverPreview && (
                          <div>
                            <p className="text-sm font-medium mb-2">Main Photo Preview</p>
                            <div className="relative rounded-xl overflow-hidden border aspect-[16/9] max-w-md">
                              <img src={coverPreview} alt="Main plot preview" className="w-full h-full object-cover" />
                              <button type="button" className="absolute top-1 right-1 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center" onClick={() => setCoverPhoto(null)}>
                                <XIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                        {photoPreviews.length > 0 && (
                          <>
                            <p className="text-sm font-medium">Gallery Photo Previews</p>
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                        {photoPreviews.map((item, idx) => (
                          <div key={`${item.file.name}-${idx}`} className="relative group rounded-xl overflow-hidden border aspect-[4/3]">
                            <img src={item.url} alt={`Selected ${idx + 1}`} className="w-full h-full object-cover" />
                            <button type="button" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center" onClick={() => setPlotPhotos((prev) => prev.filter((_, i) => i !== idx))}>
                              <XIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                          </>
                        )}
                      </div>
                    )}

                    <Button type="submit" className="w-full btn-gold text-lg py-6" disabled={isLoading}>
                      {isLoading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" />{editingListingId ? "Updating Listing..." : "Submitting Listing..."}</> : editingListingId ? "Update Plot Listing" : "Submit For Admin Approval"}
                    </Button>
                    {editingListingId && <Button type="button" variant="outline" className="w-full" onClick={resetForm}>Cancel Edit</Button>}
                  </form>
                </CardContent>
              </Card>
            )}

            {canManageListings && sellerView === "manage" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Your Submitted Listings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {isLoadingListings && <p className="text-sm text-muted-foreground">Loading your listings...</p>}
                  {!isLoadingListings && myListings.length === 0 && <p className="text-sm text-muted-foreground">No listings submitted yet.</p>}
                  {myListings.map((listing) => (
                    <div key={listing._id} className="border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{listing.title}</p>
                        <p className="text-sm text-muted-foreground">{listing.locality}, {listing.district} | {listing.sizeSqft} sqft | Rs {listing.priceLakhs} Lakhs</p>
                        <p className="text-xs text-muted-foreground">Submitted on {new Date(listing.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={listing.status === "approved" ? "default" : listing.status === "rejected" ? "destructive" : "secondary"}>{listing.status}</Badge>
                        <Button type="button" variant="outline" size="sm" onClick={() => startEditListing(listing._id)}>Edit</Button>
                        <Button type="button" variant="outline" size="sm" className="text-red-600 border-red-300" onClick={() => handleDeleteListing(listing._id)}>Remove</Button>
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

