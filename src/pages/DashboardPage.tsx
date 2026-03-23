import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
    User, Mail, Phone, Shield, MapPin, Edit3, Save, X, Loader2,
    Heart, FileText, MessageSquare, LogOut, Lock, ChevronRight, Eye, Trash2,
    Clock, CheckCircle, XCircle, AlertCircle, LayoutDashboard, ImagePlus, Scale
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    isAuthenticated, fetchProfile, updateProfile,
    changePassword, fetchMyListings, fetchFavorites, clearAuth, toggleFavorite, uploadProfileImage
} from "@/lib/api";
import { getCompareIds, getCompareLimit, getCompareUpdatedEventName, toggleCompareId } from "@/lib/compare";
import { toast } from "sonner";

interface UserProfile {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role: string;
    avatar?: string;
    createdAt: string;
    favorites?: string[];
}

interface MyListing {
    _id: string;
    title: string;
    district: string;
    locality: string;
    plotType: string;
    sizeSqft: number;
    priceLakhs: number;
    status: "pending" | "approved" | "rejected";
    createdAt: string;
    views?: number;
    inquiries?: number;
    imageUrl?: string;
    images?: string[];
}

const statusConfig = {
    pending: { icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/30", label: "Under Review" },
    approved: { icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/30", label: "Live" },
    rejected: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/30", label: "Rejected" },
};

const avatarFallbackStyle = {
    backgroundImage:
        "linear-gradient(145deg, rgba(251,191,36,1) 0%, rgba(245,158,11,1) 58%, rgba(17,24,39,1) 100%)",
};

const DashboardPage = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [myListings, setMyListings] = useState<MyListing[]>([]);
    const [favorites, setFavorites] = useState<MyListing[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editForm, setEditForm] = useState({ name: "", email: "", phone: "" });
    const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [activeTab, setActiveTab] = useState("overview");
    const [compareIds, setCompareIds] = useState<string[]>([]);
    const avatarInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate("/login?redirect=/dashboard");
            return;
        }
        loadData();
    }, []);

    useEffect(() => {
        setCompareIds(getCompareIds());
        const syncCompare = (event: Event) => {
            const nextIds = (event as CustomEvent<string[]>).detail;
            setCompareIds(Array.isArray(nextIds) ? nextIds : getCompareIds());
        };
        window.addEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
        return () => window.removeEventListener(getCompareUpdatedEventName(), syncCompare as EventListener);
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [profileData, listingsData, favoritesData] = await Promise.allSettled([
                fetchProfile(),
                fetchMyListings(),
                fetchFavorites(),
            ]);

            if (profileData.status === "fulfilled") {
                setProfile(profileData.value);
                setEditForm({
                    name: profileData.value.name || "",
                    email: profileData.value.email || "",
                    phone: profileData.value.phone || "",
                });
            }
            if (listingsData.status === "fulfilled") {
                setMyListings(Array.isArray(listingsData.value) ? listingsData.value : []);
            }
            if (favoritesData.status === "fulfilled") {
                setFavorites(Array.isArray(favoritesData.value) ? favoritesData.value : []);
            }
        } catch (error) {
            console.error("Dashboard load error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveProfile = async () => {
        if (!editForm.name.trim()) {
            toast.error("Name is required");
            return;
        }
        setIsSaving(true);
        try {
            const updated = await updateProfile(editForm);
            setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
            setIsEditing(false);
            toast.success("Profile updated successfully");
        } catch (error: any) {
            toast.error(error.message || "Failed to update profile");
        } finally {
            setIsSaving(false);
        }
    };

    const handleChangePassword = async () => {
        if (!passwordForm.currentPassword || !passwordForm.newPassword) {
            toast.error("Please fill all password fields");
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toast.error("New passwords do not match");
            return;
        }
        if (passwordForm.newPassword.length < 6) {
            toast.error("Password must be at least 6 characters");
            return;
        }
        setIsChangingPassword(true);
        try {
            await changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            });
            toast.success("Password changed successfully");
            setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } catch (error: any) {
            toast.error(error.message || "Failed to change password");
        } finally {
            setIsChangingPassword(false);
        }
    };

    const openAvatarPicker = () => {
        avatarInputRef.current?.click();
    };

    const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                toast.error("Only JPG, PNG, and WebP images are allowed");
                return;
            }

            if (file.size > 10 * 1024 * 1024) {
                toast.error("Image must be smaller than 10MB");
                return;
            }

            const result = await uploadProfileImage(file);
            if (result.imageUrl) {
                await updateProfile({ avatar: result.imageUrl, profileImage: result.imageUrl });
                setProfile((prev) => (prev ? { ...prev, avatar: result.imageUrl } : prev));
                toast.success("Avatar updated");
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to upload avatar");
        }
    };

    const handleRemoveAvatar = async () => {
        if (!profile?.avatar) {
            toast.error("No profile photo to remove");
            return;
        }

        try {
            await updateProfile({ avatar: "", profileImage: "" });
            setProfile((prev) => (prev ? { ...prev, avatar: "" } : prev));
            toast.success("Profile photo removed");
        } catch (error: any) {
            toast.error(error.message || "Failed to remove avatar");
        }
    };

    const handleLogout = () => {
        clearAuth();
        navigate("/");
        toast.success("Logged out successfully");
    };

    const handleToggleFavorite = async (listingId: string) => {
        try {
            await toggleFavorite(listingId);
            setFavorites((current) => current.filter((item) => item._id !== listingId));
            toast.success("Removed from wishlist");
        } catch (error: any) {
            toast.error(error.message || "Failed to update wishlist");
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

    const listingStats = {
        total: myListings.length,
        pending: myListings.filter((l) => l.status === "pending").length,
        approved: myListings.filter((l) => l.status === "approved").length,
        rejected: myListings.filter((l) => l.status === "rejected").length,
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#f4f4f4]">
                <Header />
                <div className="pt-20 md:pt-24 flex items-center justify-center min-h-[60vh]">
                    <div className="text-center space-y-4">
                        <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto" />
                        <p className="text-muted-foreground">Loading your dashboard...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f4f4f4]">
            <Header />

            {/* Dashboard Hero */}
            <section className="pt-20 pb-0">
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 py-10 border-b-4 border-amber-400">
                    <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
                        <div className="flex flex-col md:flex-row items-start gap-6">
                            {/* Avatar */}
                            <div className="flex flex-col items-center gap-3 md:pt-1">
                                <button
                                    type="button"
                                    onClick={openAvatarPicker}
                                    className="relative group w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center shadow-[0_16px_30px_rgba(0,0,0,0.35)] border border-amber-300/40 focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:ring-offset-2 focus:ring-offset-slate-900"
                                    style={profile?.avatar ? undefined : avatarFallbackStyle}
                                    aria-label="Change profile photo"
                                    title="Change profile photo"
                                >
                                    {!profile?.avatar && (
                                        <div className="absolute inset-0 opacity-75 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.12),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(251,191,36,0.28),transparent_45%)]" />
                                    )}
                                    {profile?.avatar ? (
                                        <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="relative z-10 text-3xl font-black text-slate-950 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                                            {profile?.name?.charAt(0).toUpperCase() || "U"}
                                        </span>
                                    )}
                                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/35 group-hover:opacity-100">
                                        <ImagePlus className="h-5 w-5 text-white" />
                                    </span>
                                </button>
                                <input
                                    ref={avatarInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={handleAvatarUpload}
                                />
                                <Button
                                    type="button"
                                    size="icon"
                                    className="h-8 w-8 rounded-full bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30"
                                    onClick={() => void handleRemoveAvatar()}
                                    disabled={!profile?.avatar}
                                    aria-label="Remove profile photo"
                                    title="Remove profile photo"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>

                            {/* Info */}
                            <div className="flex-1">
                                <h1 className="text-2xl md:text-3xl font-bold text-white">
                                    Welcome back, {profile?.name || "User"}
                                </h1>
                                <p className="text-white/60 mt-1 flex items-center gap-2 text-sm">
                                    <Mail className="w-4 h-4" /> {profile?.email}
                                    {profile?.role === "admin" && (
                                        <span className="ml-2 bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full text-xs font-semibold">
                                            ADMIN
                                        </span>
                                    )}
                                </p>
                                <p className="text-white/40 text-xs mt-1">
                                    Member since {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "N/A"}
                                </p>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 md:self-start md:pt-1">
                                {profile?.role === "admin" && (
                                    <Link to="/admin">
                                        <Button className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30">
                                            <LayoutDashboard className="w-4 h-4 mr-2" /> Admin Panel
                                        </Button>
                                    </Link>
                                )}
                                <Button className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30" onClick={handleLogout}>
                                    <LogOut className="w-4 h-4 mr-2" /> Logout
                                </Button>
                            </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                            {[
                                { label: "My Listings", value: listingStats.total, icon: FileText, color: "text-blue-400" },
                                { label: "Live Plots", value: listingStats.approved, icon: CheckCircle, color: "text-emerald-400" },
                                { label: "Under Review", value: listingStats.pending, icon: Clock, color: "text-amber-400" },
                                { label: "Saved Plots", value: favorites.length, icon: Heart, color: "text-rose-400" },
                            ].map((stat, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10"
                                >
                                    <div className="flex items-center gap-3">
                                        <stat.icon className={`w-5 h-5 ${stat.color}`} />
                                        <div>
                                            <p className="text-2xl font-bold text-white">{stat.value}</p>
                                            <p className="text-xs text-white/50">{stat.label}</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Dashboard Content */}
            <section className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-8">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="w-full md:w-auto grid grid-cols-4 md:inline-flex bg-white border border-slate-200 rounded-xl p-1 mb-6">
                        <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <User className="w-4 h-4 mr-2 hidden sm:block" /> Profile
                        </TabsTrigger>
                        <TabsTrigger value="listings" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <FileText className="w-4 h-4 mr-2 hidden sm:block" /> Listings
                        </TabsTrigger>
                        <TabsTrigger value="favorites" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <Heart className="w-4 h-4 mr-2 hidden sm:block" /> Wishlist
                        </TabsTrigger>
                        <TabsTrigger value="security" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <Shield className="w-4 h-4 mr-2 hidden sm:block" /> Security
                        </TabsTrigger>
                    </TabsList>

                    {/* Profile Tab */}
                    <TabsContent value="overview">
                        <Card className="border-slate-200">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="text-lg">Personal Information</CardTitle>
                                {!isEditing ? (
                                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                                        <Edit3 className="w-4 h-4 mr-2" /> Edit
                                    </Button>
                                ) : (
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                                            <X className="w-4 h-4 mr-2" /> Cancel
                                        </Button>
                                        <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" onClick={handleSaveProfile} disabled={isSaving}>
                                            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                            Save
                                        </Button>
                                    </div>
                                )}
                            </CardHeader>
                            <CardContent>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground mb-2 block">Full Name</label>
                                        {isEditing ? (
                                            <Input
                                                value={editForm.name}
                                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                            />
                                        ) : (
                                            <p className="text-lg font-medium flex items-center gap-2">
                                                <User className="w-4 h-4 text-muted-foreground" /> {profile?.name}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground mb-2 block">Email Address</label>
                                        {isEditing ? (
                                            <Input
                                                type="email"
                                                value={editForm.email}
                                                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                            />
                                        ) : (
                                            <p className="text-lg font-medium flex items-center gap-2">
                                                <Mail className="w-4 h-4 text-muted-foreground" /> {profile?.email}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground mb-2 block">Phone Number</label>
                                        {isEditing ? (
                                            <Input
                                                type="tel"
                                                value={editForm.phone}
                                                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                            />
                                        ) : (
                                            <p className="text-lg font-medium flex items-center gap-2">
                                                <Phone className="w-4 h-4 text-muted-foreground" /> {profile?.phone || "Not provided"}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground mb-2 block">Account Role</label>
                                        <p className="text-lg font-medium flex items-center gap-2">
                                            <Shield className="w-4 h-4 text-muted-foreground" />
                                            <span className="capitalize">{profile?.role}</span>
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Listings Tab */}
                    <TabsContent value="listings">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-bold">My Listings ({myListings.length})</h2>
                                <Link to="/sell">
                                    <Button className="bg-amber-500 hover:bg-amber-600 text-white">
                                        <FileText className="w-4 h-4 mr-2" /> Post New Listing
                                    </Button>
                                </Link>
                            </div>

                            {myListings.length === 0 ? (
                                <Card className="border-slate-200">
                                    <CardContent className="py-16 text-center">
                                        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold mb-2">No listings yet</h3>
                                        <p className="text-muted-foreground mb-4">Start selling your plots on PlotsFinder</p>
                                        <Link to="/sell">
                                            <Button className="bg-amber-500 hover:bg-amber-600 text-white">
                                                Post Your First Listing
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ) : (
                                myListings.map((listing, index) => {
                                    const config = statusConfig[listing.status];
                                    const StatusIcon = config.icon;
                                    return (
                                        <motion.div
                                            key={listing._id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                        >
                                            <Card className="border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                                                <CardContent className="p-0">
                                                    <div className="flex flex-col md:flex-row">
                                                        {/* Image */}
                                                        <div className="w-full md:w-48 h-40 md:h-auto bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center relative overflow-hidden">
                                                            {listing.imageUrl || (listing.images && listing.images.length > 0) ? (
                                                                <img
                                                                    src={listing.imageUrl || listing.images?.[0]}
                                                                    alt={listing.title}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <MapPin className="w-8 h-8 text-slate-400" />
                                                            )}
                                                            <span className={`absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.color} ${config.border} border`}>
                                                                <StatusIcon className="w-3 h-3" /> {config.label}
                                                            </span>
                                                        </div>

                                                        {/* Details */}
                                                        <div className="flex-1 p-4">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div>
                                                                    <Link to={`/plot/${listing._id}`} className="text-lg font-bold hover:text-amber-600 transition-colors">
                                                                        {listing.title}
                                                                    </Link>
                                                                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                                                        <MapPin className="w-3.5 h-3.5" />
                                                                        {listing.locality}, {listing.district}
                                                                    </p>
                                                                </div>
                                                                <p className="text-xl font-bold text-amber-600 whitespace-nowrap">
                                                                    ?{listing.priceLakhs} L
                                                                </p>
                                                            </div>

                                                            <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                                                                <span>{listing.sizeSqft} sqft</span>
                                                                <span className="capitalize">{listing.plotType}</span>
                                                                <span className="flex items-center gap-1">
                                                                    <Eye className="w-3.5 h-3.5" /> {listing.views || 0} views
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <MessageSquare className="w-3.5 h-3.5" /> {listing.inquiries || 0} inquiries
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <Clock className="w-3.5 h-3.5" /> {new Date(listing.createdAt).toLocaleDateString("en-IN")}
                                                                </span>
                                                            </div>

                                                            <div className="flex gap-2 mt-3 justify-end">
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => navigate(`/plot/${listing._id}`)}
                                                                >
                                                                    View <ChevronRight className="w-3 h-3 ml-1" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </motion.div>
                                    );
                                })
                            )}
                        </div>
                    </TabsContent>

                    {/* Favorites Tab */}
                    <TabsContent value="favorites">
                        <div className="space-y-4">
                            <h2 className="text-xl font-bold">Saved Properties ({favorites.length})</h2>

                            {favorites.length === 0 ? (
                                <Card className="border-slate-200">
                                    <CardContent className="py-16 text-center">
                                        <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold mb-2">No saved plots yet</h3>
                                        <p className="text-muted-foreground mb-4">Browse plots and add them to your wishlist</p>
                                        <Link to="/buy">
                                            <Button className="bg-amber-500 hover:bg-amber-600 text-white">
                                                Browse Plots
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {favorites.map((listing, index: number) => (
                                        <motion.div
                                            key={listing._id}
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: index * 0.05 }}
                                        >
                                            <Card className="border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                                                <div className="h-40 bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                                                    {listing.imageUrl ? (
                                                        <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <MapPin className="w-8 h-8 text-slate-400" />
                                                    )}
                                                </div>
                                                <CardContent className="p-4">
                                                    <h3 className="font-bold line-clamp-1">{listing.title}</h3>
                                                    <p className="text-sm text-muted-foreground mt-1">{listing.locality}, {listing.district}</p>
                                                    <p className="text-xl font-bold text-amber-600 mt-2">?{listing.priceLakhs} L</p>
                                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => navigate(`/plot/${listing._id}`)}
                                                        >
                                                            View Details
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => navigate(`/map?plotId=${listing._id}`)}
                                                        >
                                                            View on Map
                                                        </Button>
                                                    </div>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="mt-3 w-full"
                                                        onClick={() => handleToggleCompare(listing._id)}
                                                    >
                                                        <Scale className="mr-2 h-4 w-4" />
                                                        {compareIds.includes(listing._id) ? "Remove from Compare" : "Add to Compare"}
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="mt-3 w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                        onClick={() => void handleToggleFavorite(listing._id)}
                                                    >
                                                        Remove from Wishlist
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {/* Security Tab */}
                    <TabsContent value="security">
                        <Card className="border-slate-200">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Lock className="w-5 h-5" /> Change Password
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="max-w-md space-y-4">
                                    <div>
                                        <label className="text-sm font-medium mb-2 block">Current Password</label>
                                        <Input
                                            type="password"
                                            placeholder="Enter current password"
                                            value={passwordForm.currentPassword}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-2 block">New Password</label>
                                        <Input
                                            type="password"
                                            placeholder="Enter new password (min 6 chars)"
                                            value={passwordForm.newPassword}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-2 block">Confirm New Password</label>
                                        <Input
                                            type="password"
                                            placeholder="Confirm new password"
                                            value={passwordForm.confirmPassword}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                        />
                                    </div>
                                    <Button
                                        className="bg-amber-500 hover:bg-amber-600 text-white"
                                        onClick={handleChangePassword}
                                        disabled={isChangingPassword}
                                    >
                                        {isChangingPassword ? (
                                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Changing...</>
                                        ) : (
                                            <><Lock className="w-4 h-4 mr-2" /> Update Password</>
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-slate-200 mt-4">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2 text-red-600">
                                    <AlertCircle className="w-5 h-5" /> Danger Zone
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Once you log out, you will need to sign in again to access your account.
                                </p>
                                <Button variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" onClick={handleLogout}>
                                    <LogOut className="w-4 h-4 mr-2" /> Sign Out
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </section>

            <Footer />
        </div>
    );
};

export default DashboardPage;
