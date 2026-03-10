import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
    Users, FileText, MessageSquare, BarChart3, Shield, Search, Loader2,
    CheckCircle, XCircle, Clock, Eye, ChevronLeft, ChevronRight,
    TrendingUp, MapPin, AlertCircle, Building2, ArrowLeft, RefreshCw,
    UserCheck, UserX, Mail, Phone
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
    isAuthenticated, isAdmin, fetchAdminStats, fetchAdminUsers,
    fetchAdminListings, updateAdminListingStatus, updateAdminUser,
    fetchAdminContacts, AdminStats,
} from "@/lib/api";
import { toast } from "sonner";

interface AdminUser {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role: string;
    isActive?: boolean;
    createdAt: string;
}

interface AdminListing {
    _id: string;
    title: string;
    district: string;
    locality: string;
    plotType: string;
    sizeSqft: number;
    priceLakhs: number;
    status: "pending" | "approved" | "rejected";
    sellerName: string;
    sellerPhone: string;
    createdAt: string;
    userId?: { name: string; email: string; phone?: string };
}

interface AdminContact {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    message: string;
    plotId?: string;
    status: "new" | "read" | "responded";
    createdAt: string;
}

const AdminDashboardPage = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [listings, setListings] = useState<AdminListing[]>([]);
    const [contacts, setContacts] = useState<AdminContact[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("overview");

    // Filters
    const [userSearch, setUserSearch] = useState("");
    const [userRole, setUserRole] = useState("all");
    const [listingSearch, setListingSearch] = useState("");
    const [listingStatus, setListingStatus] = useState("all");
    const [contactStatus, setContactStatus] = useState("all");

    // Pagination
    const [userPage, setUserPage] = useState(1);
    const [listingPage, setListingPage] = useState(1);
    const [contactPage, setContactPage] = useState(1);
    const [userTotal, setUserTotal] = useState(0);
    const [listingTotal, setListingTotal] = useState(0);
    const [contactTotal, setContactTotal] = useState(0);

    // Loading states
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated() || !isAdmin()) {
            navigate("/login?redirect=/admin");
            toast.error("Admin access required");
            return;
        }
        loadStats();
    }, []);

    useEffect(() => {
        if (activeTab === "users") loadUsers();
        if (activeTab === "listings") loadListings();
        if (activeTab === "contacts") loadContacts();
    }, [activeTab, userPage, listingPage, contactPage]);

    const loadStats = async () => {
        setIsLoading(true);
        try {
            const data = await fetchAdminStats();
            setStats(data);
        } catch (error: any) {
            toast.error(error.message || "Failed to load stats");
        } finally {
            setIsLoading(false);
        }
    };

    const loadUsers = async () => {
        try {
            const params: any = { page: userPage, limit: 15 };
            if (userRole !== "all") params.role = userRole;
            if (userSearch.trim()) params.search = userSearch.trim();
            const result = await fetchAdminUsers(params);
            setUsers(Array.isArray(result?.data) ? result.data : []);
            setUserTotal(result?.pagination?.total || 0);
        } catch (error: any) {
            toast.error(error.message || "Failed to load users");
        }
    };

    const loadListings = async () => {
        try {
            const params: any = { page: listingPage, limit: 15 };
            if (listingStatus !== "all") params.status = listingStatus;
            if (listingSearch.trim()) params.search = listingSearch.trim();
            const result = await fetchAdminListings(params);
            setListings(Array.isArray(result?.data) ? result.data : []);
            setListingTotal(result?.pagination?.total || 0);
        } catch (error: any) {
            toast.error(error.message || "Failed to load listings");
        }
    };

    const loadContacts = async () => {
        try {
            const params: any = { page: contactPage, limit: 15 };
            if (contactStatus !== "all") params.status = contactStatus;
            const result = await fetchAdminContacts(params);
            setContacts(Array.isArray(result?.data) ? result.data : []);
            setContactTotal(result?.pagination?.total || 0);
        } catch (error: any) {
            toast.error(error.message || "Failed to load contacts");
        }
    };

    const handleListingStatus = async (id: string, status: "approved" | "rejected") => {
        setActionLoading(id);
        try {
            await updateAdminListingStatus(id, status);
            toast.success(`Listing ${status === "approved" ? "approved" : "rejected"} successfully`);
            loadListings();
            loadStats();
        } catch (error: any) {
            toast.error(error.message || "Failed to update listing");
        } finally {
            setActionLoading(null);
        }
    };

    const handleUserRole = async (id: string, role: string) => {
        setActionLoading(id);
        try {
            await updateAdminUser(id, { role });
            toast.success(`User role updated to ${role}`);
            loadUsers();
            loadStats();
        } catch (error: any) {
            toast.error(error.message || "Failed to update user");
        } finally {
            setActionLoading(null);
        }
    };

    const handleUserActive = async (id: string, isActive: boolean) => {
        setActionLoading(id);
        try {
            await updateAdminUser(id, { isActive });
            toast.success(`User ${isActive ? "activated" : "deactivated"}`);
            loadUsers();
        } catch (error: any) {
            toast.error(error.message || "Failed to update user");
        } finally {
            setActionLoading(null);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#f4f4f4]">
                <Header />
                <div className="pt-24 flex items-center justify-center min-h-[60vh]">
                    <div className="text-center space-y-4">
                        <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto" />
                        <p className="text-muted-foreground">Loading admin dashboard...</p>
                    </div>
                </div>
            </div>
        );
    }

    const statCards = [
        { label: "Total Users", value: stats?.users.total || 0, sub: `${stats?.users.recent || 0} this month`, icon: Users, gradient: "from-blue-500 to-blue-700" },
        { label: "Total Listings", value: stats?.listings.total || 0, sub: `${stats?.listings.recent || 0} this month`, icon: FileText, gradient: "from-emerald-500 to-emerald-700" },
        {
            label: "Pending Review",
            value: (stats?.listings.pending || 0) + (stats?.sellerApplications?.pending || 0),
            sub: `${stats?.listings.pending || 0} listings • ${stats?.sellerApplications?.pending || 0} sellers`,
            icon: Clock,
            gradient: "from-amber-500 to-amber-700",
        },
        { label: "Inquiries", value: stats?.contacts.total || 0, sub: `${stats?.contacts.unread || 0} unread`, icon: MessageSquare, gradient: "from-purple-500 to-purple-700" },
        { label: "Properties DB", value: stats?.properties.total || 0, sub: "scraped properties", icon: Building2, gradient: "from-rose-500 to-rose-700" },
        { label: "Plot Layouts", value: stats?.plots.total || 0, sub: "mapped locations", icon: MapPin, gradient: "from-cyan-500 to-cyan-700" },
    ];

    return (
        <div className="min-h-screen bg-[#f4f4f4]">
            <Header />

            {/* Admin Hero */}
            <section className="pt-20 pb-0">
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 py-8 border-b-4 border-amber-400">
                    <div className="container-custom">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Link to="/dashboard" className="text-white/60 hover:text-white transition-colors">
                                    <ArrowLeft className="w-5 h-5" />
                                </Link>
                                <div>
                                    <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
                                        <Shield className="w-7 h-7 text-amber-400" /> Admin Dashboard
                                    </h1>
                                    <p className="text-white/50 text-sm mt-1">Manage users, seller approvals, listings, and platform activity</p>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                className="border-white/20 text-white hover:bg-white/10"
                                onClick={() => { loadStats(); toast.success("Stats refreshed"); }}
                            >
                                <RefreshCw className="w-4 h-4 mr-2" /> Refresh
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Stats Grid */}
            <section className="container-custom -mt-6 relative z-10 mb-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {statCards.map((card, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                        >
                            <Card className="border-0 shadow-lg overflow-hidden">
                                <CardContent className="p-0">
                                    <div className={`bg-gradient-to-br ${card.gradient} p-4 text-white`}>
                                        <card.icon className="w-5 h-5 mb-2 opacity-80" />
                                        <p className="text-2xl font-bold">{card.value.toLocaleString()}</p>
                                        <p className="text-xs opacity-80 mt-0.5">{card.label}</p>
                                    </div>
                                    <div className="px-4 py-2 bg-white">
                                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                                            <TrendingUp className="w-3 h-3" /> {card.sub}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Tabs Content */}
            <section className="container-custom pb-8">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="w-full md:w-auto grid grid-cols-4 md:inline-flex bg-white border border-slate-200 rounded-xl p-1 mb-6">
                        <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <BarChart3 className="w-4 h-4 mr-2 hidden sm:block" /> Overview
                        </TabsTrigger>
                        <TabsTrigger value="users" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <Users className="w-4 h-4 mr-2 hidden sm:block" /> Users
                        </TabsTrigger>
                        <TabsTrigger value="listings" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <FileText className="w-4 h-4 mr-2 hidden sm:block" /> Listings
                        </TabsTrigger>
                        <TabsTrigger value="contacts" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">
                            <MessageSquare className="w-4 h-4 mr-2 hidden sm:block" /> Inquiries
                        </TabsTrigger>
                    </TabsList>

                    {/* Overview Tab */}
                    <TabsContent value="overview">
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Pending Queue */}
                            <Card className="border-slate-200">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-amber-500" /> Pending Listings
                                        {(stats?.listings.pending ?? 0) > 0 && (
                                            <span className="bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                                                {stats?.listings.pending} awaiting
                                            </span>
                                        )}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground text-sm mb-4">
                                        Review and moderate user-submitted plot listings
                                    </p>
                                    <Button
                                        className="bg-amber-500 hover:bg-amber-600 text-white"
                                        onClick={() => { setActiveTab("listings"); setListingStatus("pending"); }}
                                    >
                                        Review Pending ({stats?.listings.pending || 0})
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Seller Verification Queue */}
                            <Card className="border-slate-200">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Shield className="w-5 h-5 text-blue-600" /> Seller Requests
                                        {(stats?.sellerApplications?.pending ?? 0) > 0 && (
                                            <span className="bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                                                {stats?.sellerApplications?.pending} awaiting
                                            </span>
                                        )}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground text-sm mb-4">
                                        Verify new seller onboarding requests before signup access.
                                    </p>
                                    <Button
                                        variant="outline"
                                        className="border-blue-300 text-blue-700 hover:bg-blue-50"
                                        onClick={() => navigate("/admin/review")}
                                    >
                                        Review Sellers ({stats?.sellerApplications?.pending || 0})
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Unread Inquiries */}
                            <Card className="border-slate-200">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <MessageSquare className="w-5 h-5 text-purple-500" /> Unread Inquiries
                                        {(stats?.contacts.unread ?? 0) > 0 && (
                                            <span className="bg-purple-500/10 text-purple-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                                                {stats?.contacts.unread} new
                                            </span>
                                        )}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground text-sm mb-4">
                                        View and respond to user inquiries and callbacks
                                    </p>
                                    <Button
                                        variant="outline"
                                        onClick={() => { setActiveTab("contacts"); setContactStatus("new"); }}
                                    >
                                        View Inquiries ({stats?.contacts.unread || 0})
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Breakdown */}
                            <Card className="border-slate-200 md:col-span-2">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <BarChart3 className="w-5 h-5 text-blue-500" /> Listing Breakdown
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                                            <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-emerald-700">{stats?.listings.approved || 0}</p>
                                            <p className="text-xs text-emerald-600">Approved</p>
                                        </div>
                                        <div className="text-center p-4 rounded-xl bg-amber-50 border border-amber-200">
                                            <Clock className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-amber-700">{stats?.listings.pending || 0}</p>
                                            <p className="text-xs text-amber-600">Pending</p>
                                        </div>
                                        <div className="text-center p-4 rounded-xl bg-red-50 border border-red-200">
                                            <XCircle className="w-6 h-6 text-red-500 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-red-700">{stats?.listings.rejected || 0}</p>
                                            <p className="text-xs text-red-600">Rejected</p>
                                        </div>
                                    </div>
                                    {(stats?.listings.total ?? 0) > 0 && (
                                        <div className="mt-4 h-3 rounded-full bg-slate-100 overflow-hidden flex">
                                            <div
                                                className="bg-emerald-500 transition-all"
                                                style={{ width: `${((stats?.listings.approved || 0) / (stats?.listings.total || 1)) * 100}%` }}
                                            />
                                            <div
                                                className="bg-amber-500 transition-all"
                                                style={{ width: `${((stats?.listings.pending || 0) / (stats?.listings.total || 1)) * 100}%` }}
                                            />
                                            <div
                                                className="bg-red-500 transition-all"
                                                style={{ width: `${((stats?.listings.rejected || 0) / (stats?.listings.total || 1)) * 100}%` }}
                                            />
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Users Tab */}
                    <TabsContent value="users">
                        <Card className="border-slate-200">
                            <CardHeader>
                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                                    <CardTitle className="text-lg">User Management ({userTotal})</CardTitle>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <div className="flex items-center border border-slate-200 rounded-lg px-3 bg-white flex-1 md:w-64">
                                            <Search className="w-4 h-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search by name or email"
                                                value={userSearch}
                                                onChange={(e) => setUserSearch(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && loadUsers()}
                                                className="border-0 focus-visible:ring-0"
                                            />
                                        </div>
                                        <Select value={userRole} onValueChange={(v) => { setUserRole(v); setUserPage(1); }}>
                                            <SelectTrigger className="w-32 border-slate-200">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Roles</SelectItem>
                                                <SelectItem value="user">Users</SelectItem>
                                                <SelectItem value="admin">Admins</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Button variant="outline" onClick={loadUsers}><Search className="w-4 h-4" /></Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200">
                                                <th className="text-left py-3 px-2 font-semibold text-muted-foreground">User</th>
                                                <th className="text-left py-3 px-2 font-semibold text-muted-foreground hidden md:table-cell">Phone</th>
                                                <th className="text-left py-3 px-2 font-semibold text-muted-foreground">Role</th>
                                                <th className="text-left py-3 px-2 font-semibold text-muted-foreground hidden md:table-cell">Joined</th>
                                                <th className="text-right py-3 px-2 font-semibold text-muted-foreground">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.map((user) => (
                                                <tr key={user._id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                                    <td className="py-3 px-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center text-sm font-bold text-slate-600">
                                                                {user.name?.charAt(0).toUpperCase() || "?"}
                                                            </div>
                                                            <div>
                                                                <p className="font-medium">{user.name}</p>
                                                                <p className="text-xs text-muted-foreground">{user.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">
                                                        {user.phone || "—"}
                                                    </td>
                                                    <td className="py-3 px-2">
                                                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${user.role === "admin"
                                                                ? "bg-amber-500/10 text-amber-600"
                                                                : "bg-blue-500/10 text-blue-600"
                                                            }`}>
                                                            {user.role}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">
                                                        {new Date(user.createdAt).toLocaleDateString("en-IN")}
                                                    </td>
                                                    <td className="py-3 px-2 text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            {user.role === "user" ? (
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-xs"
                                                                    onClick={() => handleUserRole(user._id, "admin")}
                                                                    disabled={actionLoading === user._id}
                                                                >
                                                                    {actionLoading === user._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3 h-3 mr-1" />}
                                                                    Make Admin
                                                                </Button>
                                                            ) : (
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-xs"
                                                                    onClick={() => handleUserRole(user._id, "user")}
                                                                    disabled={actionLoading === user._id}
                                                                >
                                                                    {actionLoading === user._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserX className="w-3 h-3 mr-1" />}
                                                                    Remove Admin
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {users.length === 0 && (
                                        <p className="text-center text-muted-foreground py-8">No users found</p>
                                    )}
                                </div>
                                {/* Pagination */}
                                {userTotal > 15 && (
                                    <div className="flex items-center justify-center gap-2 mt-4">
                                        <Button variant="outline" size="sm" disabled={userPage <= 1} onClick={() => setUserPage(p => p - 1)}>
                                            <ChevronLeft className="w-4 h-4" />
                                        </Button>
                                        <span className="text-sm text-muted-foreground">Page {userPage}</span>
                                        <Button variant="outline" size="sm" disabled={userPage * 15 >= userTotal} onClick={() => setUserPage(p => p + 1)}>
                                            <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Listings Tab */}
                    <TabsContent value="listings">
                        <Card className="border-slate-200">
                            <CardHeader>
                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                                    <CardTitle className="text-lg">Listing Moderation ({listingTotal})</CardTitle>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <div className="flex items-center border border-slate-200 rounded-lg px-3 bg-white flex-1 md:w-64">
                                            <Search className="w-4 h-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search listings"
                                                value={listingSearch}
                                                onChange={(e) => setListingSearch(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && loadListings()}
                                                className="border-0 focus-visible:ring-0"
                                            />
                                        </div>
                                        <Select value={listingStatus} onValueChange={(v) => { setListingStatus(v); setListingPage(1); setTimeout(loadListings, 100); }}>
                                            <SelectTrigger className="w-36 border-slate-200">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Status</SelectItem>
                                                <SelectItem value="pending">Pending</SelectItem>
                                                <SelectItem value="approved">Approved</SelectItem>
                                                <SelectItem value="rejected">Rejected</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Button variant="outline" onClick={loadListings}><Search className="w-4 h-4" /></Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {listings.map((listing) => (
                                        <div
                                            key={listing._id}
                                            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <Link to={`/plots/${listing._id}`} className="font-semibold hover:text-amber-600 transition-colors truncate">
                                                        {listing.title}
                                                    </Link>
                                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${listing.status === "approved" ? "bg-emerald-500/10 text-emerald-600" :
                                                            listing.status === "pending" ? "bg-amber-500/10 text-amber-600" :
                                                                "bg-red-500/10 text-red-600"
                                                        }`}>
                                                        {listing.status}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-3">
                                                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {listing.locality}, {listing.district}</span>
                                                    <span>₹{listing.priceLakhs}L</span>
                                                    <span>{listing.sizeSqft} sqft</span>
                                                    <span className="capitalize">{listing.plotType}</span>
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    By: {listing.userId?.name || listing.sellerName} • {new Date(listing.createdAt).toLocaleDateString("en-IN")}
                                                </p>
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                {listing.status !== "approved" && (
                                                    <Button
                                                        size="sm"
                                                        className="bg-emerald-500 hover:bg-emerald-600 text-white"
                                                        onClick={() => handleListingStatus(listing._id, "approved")}
                                                        disabled={actionLoading === listing._id}
                                                    >
                                                        {actionLoading === listing._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                                                        Approve
                                                    </Button>
                                                )}
                                                {listing.status !== "rejected" && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-red-300 text-red-600 hover:bg-red-50"
                                                        onClick={() => handleListingStatus(listing._id, "rejected")}
                                                        disabled={actionLoading === listing._id}
                                                    >
                                                        {actionLoading === listing._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3 mr-1" />}
                                                        Reject
                                                    </Button>
                                                )}
                                                <Link to={`/plots/${listing._id}`}>
                                                    <Button size="sm" variant="outline"><Eye className="w-3 h-3 mr-1" /> View</Button>
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                    {listings.length === 0 && (
                                        <p className="text-center text-muted-foreground py-8">No listings found</p>
                                    )}
                                </div>
                                {listingTotal > 15 && (
                                    <div className="flex items-center justify-center gap-2 mt-4">
                                        <Button variant="outline" size="sm" disabled={listingPage <= 1} onClick={() => setListingPage(p => p - 1)}>
                                            <ChevronLeft className="w-4 h-4" />
                                        </Button>
                                        <span className="text-sm text-muted-foreground">Page {listingPage}</span>
                                        <Button variant="outline" size="sm" disabled={listingPage * 15 >= listingTotal} onClick={() => setListingPage(p => p + 1)}>
                                            <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Contacts Tab */}
                    <TabsContent value="contacts">
                        <Card className="border-slate-200">
                            <CardHeader>
                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                                    <CardTitle className="text-lg">Inquiries ({contactTotal})</CardTitle>
                                    <Select value={contactStatus} onValueChange={(v) => { setContactStatus(v); setContactPage(1); setTimeout(loadContacts, 100); }}>
                                        <SelectTrigger className="w-36 border-slate-200">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Status</SelectItem>
                                            <SelectItem value="new">New</SelectItem>
                                            <SelectItem value="read">Read</SelectItem>
                                            <SelectItem value="responded">Responded</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {contacts.map((contact) => (
                                        <div
                                            key={contact._id}
                                            className={`p-4 rounded-xl border transition-colors ${contact.status === "new" ? "border-purple-200 bg-purple-50/50" : "border-slate-200 bg-white"
                                                }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-semibold">{contact.name}</h4>
                                                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${contact.status === "new" ? "bg-purple-500/10 text-purple-600" :
                                                                contact.status === "read" ? "bg-blue-500/10 text-blue-600" :
                                                                    "bg-emerald-500/10 text-emerald-600"
                                                            }`}>
                                                            {contact.status}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
                                                        <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {contact.email}</span>
                                                        {contact.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {contact.phone}</span>}
                                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(contact.createdAt).toLocaleDateString("en-IN")}</span>
                                                    </div>
                                                    <p className="text-sm mt-2 text-slate-700">{contact.message}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {contacts.length === 0 && (
                                        <p className="text-center text-muted-foreground py-8">No inquiries found</p>
                                    )}
                                </div>
                                {contactTotal > 15 && (
                                    <div className="flex items-center justify-center gap-2 mt-4">
                                        <Button variant="outline" size="sm" disabled={contactPage <= 1} onClick={() => setContactPage(p => p - 1)}>
                                            <ChevronLeft className="w-4 h-4" />
                                        </Button>
                                        <span className="text-sm text-muted-foreground">Page {contactPage}</span>
                                        <Button variant="outline" size="sm" disabled={contactPage * 15 >= contactTotal} onClick={() => setContactPage(p => p + 1)}>
                                            <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </section>

            <Footer />
        </div>
    );
};

export default AdminDashboardPage;
