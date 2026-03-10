import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, FileText, CheckCircle, ArrowRight, Loader2, Building2, Phone, User, Mail, IndianRupee, Ruler, ShieldCheck, ImagePlus, X as XIcon, Upload } from "lucide-react";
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
import { createListing, fetchMyListings, getStoredUser, isAuthenticated, uploadImages } from "@/lib/api";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const steps = [
  { icon: FileText, title: "Submit Complete Details", description: "Provide legal, location, size and pricing details." },
  { icon: CheckCircle, title: "Verification", description: "Listing is reviewed before public visibility." },
  { icon: MapPin, title: "Listing Goes Live", description: "Approved plots are shown to serious buyers." },
];

type OwnershipType = "owner" | "agent" | "builder";
type PossessionStatus = "ready_to_register" | "ready_to_construct" | "under_development";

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
  facing: string;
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
    facing: "",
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
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [myListings, setMyListings] = useState<ListingItem[]>([]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [formData, setFormData] = useState<FormState>(buildInitialForm());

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

  const loadMyListings = async () => {
    if (!loggedIn) return;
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
  }, []);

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

    const sizeSqft = Number(formData.sizeSqft);
    const sizeCent = formData.sizeCent.trim() ? Number(formData.sizeCent) : undefined;
    const roadWidthFt = formData.roadWidthFt.trim() ? Number(formData.roadWidthFt) : undefined;
    const latitude = formData.latitude.trim() ? Number(formData.latitude) : undefined;
    const longitude = formData.longitude.trim() ? Number(formData.longitude) : undefined;
    const priceLakhs = Number(formData.priceLakhs);

    if (!Number.isFinite(sizeSqft) || sizeSqft <= 0 || !Number.isFinite(priceLakhs) || priceLakhs < 0) {
      toast({ title: "Invalid Numeric Values", description: "Check size and price values.", variant: "destructive" });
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
        imageUrl: uploadedImages[0] || formData.imageUrl.trim() || undefined,
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
        locality: formData.locality.trim(),
        district: formData.district,
        plotType: formData.plotType,
        size: `${sizeSqft} sqft${sizeCent ? ` (${sizeCent} cent)` : ""}`,
        sizeSqft,
        sizeCent,
        price: `Rs ${priceLakhs} Lakhs`,
        priceLakhs,
        isNegotiable: formData.isNegotiable,
        facing: formData.facing.trim(),
        approvalType: formData.approvalType.trim(),
        ownershipType: formData.ownershipType,
        roadWidthFt,
        possessionStatus: formData.possessionStatus,
        landmark: formData.landmark.trim(),
        amenities,
        description: formData.description.trim(),
        sellerName: formData.sellerName.trim(),
        sellerPhone: formData.sellerPhone.trim(),
        sellerEmail: formData.sellerEmail.trim(),
      };

      const result = await createListing(payload);
      toast({ title: "Listing Submitted", description: result.message });
      setFormData(buildInitialForm());
      setUploadedImages([]);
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
              <Card className="border-amber-300 bg-amber-50">
                <CardContent className="py-4 flex flex-wrap gap-3 items-center justify-between">
                  <p className="text-sm">
                    Please login to publish your listing and track status.
                  </p>
                  <Button asChild className="bg-primary text-white hover:bg-primary/90">
                    <Link to="/login?redirect=%2Fsell">Login to Continue</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="shadow-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">Add Plot Listing</CardTitle>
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
                          placeholder="Property title *"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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

                      {/* Image Upload Section */}
                      <div className="mt-4">
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          <ImagePlus className="w-4 h-4 inline mr-1" />
                          Property Photos (up to 10 images, 5MB each)
                        </label>
                        <div
                          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                            dragActive
                              ? "border-amber-400 bg-amber-50"
                              : "border-slate-300 hover:border-amber-400/50 hover:bg-slate-50"
                          }`}
                          onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
                          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); }}
                          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          onDrop={async (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragActive(false);
                            const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
                            if (files.length === 0) return;
                            if (uploadedImages.length + files.length > 10) {
                              toast({ title: "Too many images", description: "Maximum 10 images allowed.", variant: "destructive" });
                              return;
                            }
                            setIsUploading(true);
                            try {
                              const result = await uploadImages(files);
                              setUploadedImages(prev => [...prev, ...result.urls]);
                              toast({ title: `${result.urls.length} image(s) uploaded` });
                            } catch (err: any) {
                              toast({ title: "Upload failed", description: err.message, variant: "destructive" });
                            } finally {
                              setIsUploading(false);
                            }
                          }}
                          onClick={() => document.getElementById('plot-image-input')?.click()}
                        >
                          <input
                            id="plot-image-input"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            className="hidden"
                            onChange={async (e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length === 0) return;
                              if (uploadedImages.length + files.length > 10) {
                                toast({ title: "Too many images", description: "Maximum 10 images allowed.", variant: "destructive" });
                                return;
                              }
                              setIsUploading(true);
                              try {
                                const result = await uploadImages(files);
                                setUploadedImages(prev => [...prev, ...result.urls]);
                                toast({ title: `${result.urls.length} image(s) uploaded` });
                              } catch (err: any) {
                                toast({ title: "Upload failed", description: err.message, variant: "destructive" });
                              } finally {
                                setIsUploading(false);
                                e.target.value = '';
                              }
                            }}
                          />
                          {isUploading ? (
                            <div className="flex flex-col items-center gap-2">
                              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                              <p className="text-sm text-muted-foreground">Uploading images...</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <Upload className="w-8 h-8 text-slate-400" />
                              <p className="text-sm font-medium text-slate-600">Drop images here or click to browse</p>
                              <p className="text-xs text-muted-foreground">JPEG, PNG, WebP • Max 5MB each</p>
                            </div>
                          )}
                        </div>

                        {/* Image Previews */}
                        {uploadedImages.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-4">
                            {uploadedImages.map((url, idx) => (
                              <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                                <img
                                  src={url.startsWith('/') ? `http://localhost:5001${url}` : url}
                                  alt={`Upload ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setUploadedImages(prev => prev.filter((_, i) => i !== idx));
                                  }}
                                >
                                  <XIcon className="w-3.5 h-3.5" />
                                </button>
                                {idx === 0 && (
                                  <span className="absolute bottom-1 left-1 text-[10px] font-semibold bg-amber-400 text-slate-900 px-1.5 py-0.5 rounded">Cover</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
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
                        <Input
                          placeholder="Facing (e.g. East Facing) *"
                          value={formData.facing}
                          onChange={(e) => setFormData({ ...formData, facing: e.target.value })}
                          disabled={isLoading}
                        />
                        <Input
                          placeholder="Approval type (DTCP/CMDA/etc.) *"
                          value={formData.approvalType}
                          onChange={(e) => setFormData({ ...formData, approvalType: e.target.value })}
                          disabled={isLoading}
                        />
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
                            value={formData.sellerPhone}
                            onChange={(e) => setFormData({ ...formData, sellerPhone: e.target.value })}
                            disabled={isLoading}
                          />
                        </div>
                        <div className="relative">
                          <Mail className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            placeholder="Seller email"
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
                          Submitting Listing...
                        </>
                      ) : (
                        "Submit Plot Listing"
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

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
                    <Badge variant={statusVariant(listing.status)}>{listing.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default SellPage;
