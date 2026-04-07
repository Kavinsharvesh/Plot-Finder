import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, ChevronLeft, ChevronRight, Clock, Eye, FileText, Loader2, LogOut, Mail, MapPin, MessageSquare, Phone, RefreshCw, Search, Shield, UserCheck, UserX, Users, XCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminStats, clearAuth, fetchAdminContacts, fetchAdminListings, fetchAdminStats, fetchAdminUsers, isAdmin, isAuthenticated, updateAdminListingStatus, updateAdminUser } from "@/lib/api";
import { toast } from "sonner";

type AdminUser = { _id: string; name: string; email: string; phone?: string; role: "user" | "seller" | "admin"; isActive?: boolean; removalReason?: string; createdAt: string };
type AdminListing = { _id: string; title: string; district: string; locality: string; plotType: string; sizeSqft: number; priceLakhs: number; approvalType?: string; status: "pending" | "approved" | "rejected"; sellerName: string; createdAt: string; isDeleted?: boolean; userId?: { name: string } };
type AdminContact = { _id: string; name: string; email: string; phone?: string; message: string; status: "new" | "read" | "responded"; createdAt: string };

const UserColumn = ({
  title,
  users,
  actionLoading,
  onMakeAdmin,
  onRemove,
  onRestore,
}: {
  title: string;
  users: AdminUser[];
  actionLoading: string | null;
  onMakeAdmin: (user: AdminUser) => void;
  onRemove: (user: AdminUser) => void;
  onRestore: (user: AdminUser) => void;
}) => (
  <Card className="border-slate-200">
    <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      {users.map((user) => (
        <div key={user._id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <p className="text-xs text-muted-foreground mt-1">{user.phone || "No phone"} | Joined {new Date(user.createdAt).toLocaleDateString("en-IN")}</p>
            </div>
            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${user.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{user.isActive ? "active" : "removed"}</span>
          </div>
          {!!user.removalReason && <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">Reason: {user.removalReason}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {user.role === "user" && (
              <Button variant="outline" size="sm" className="text-xs" disabled={actionLoading === user._id || !user.isActive} onClick={() => onMakeAdmin(user)}>
                {actionLoading === user._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserCheck className="mr-1 h-3 w-3" />}Make Admin
              </Button>
            )}
            {user.isActive ? (
              <Button variant="outline" size="sm" className="text-xs border-red-300 text-red-600 hover:bg-red-50" disabled={actionLoading === user._id} onClick={() => onRemove(user)}>
                {actionLoading === user._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserX className="mr-1 h-3 w-3" />}Remove
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="text-xs" disabled={actionLoading === user._id} onClick={() => onRestore(user)}>
                {actionLoading === user._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserCheck className="mr-1 h-3 w-3" />}Restore
              </Button>
            )}
          </div>
        </div>
      ))}
      {users.length === 0 && <p className="py-8 text-center text-muted-foreground">No accounts found</p>}
    </CardContent>
  </Card>
);

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [deletedListings, setDeletedListings] = useState<AdminListing[]>([]);
  const [contacts, setContacts] = useState<AdminContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [userSearch, setUserSearch] = useState("");
  const [userRole, setUserRole] = useState("all");
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatus, setListingStatus] = useState("all");
  const [contactStatus, setContactStatus] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [listingPage, setListingPage] = useState(1);
  const [contactPage, setContactPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [listingTotal, setListingTotal] = useState(0);
  const [deletedListingTotal, setDeletedListingTotal] = useState(0);
  const [contactTotal, setContactTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadStats = async () => {
    setIsLoading(true);
    try { setStats(await fetchAdminStats()); } catch (error: any) { toast.error(error.message || "Failed to load stats"); } finally { setIsLoading(false); }
  };

  const loadUsers = async () => {
    try {
      const params: Record<string, string | number> = { page: userPage, limit: 20 };
      if (userRole !== "all") params.role = userRole;
      if (userSearch.trim()) params.search = userSearch.trim();
      const result = await fetchAdminUsers(params);
      setUsers(Array.isArray(result?.data) ? result.data : []);
      setUserTotal(result?.pagination?.total || 0);
    } catch (error: any) { toast.error(error.message || "Failed to load users"); }
  };

  const loadListings = async () => {
    try {
      const params: Record<string, string | number> = { page: listingPage, limit: 15 };
      if (listingStatus !== "all") params.status = listingStatus;
      if (listingSearch.trim()) params.search = listingSearch.trim();
      const result = await fetchAdminListings(params);
      setListings(Array.isArray(result?.data) ? result.data : []);
      setListingTotal(result?.pagination?.total || 0);
    } catch (error: any) { toast.error(error.message || "Failed to load listings"); }
  };

  const loadDeletedListings = async () => {
    try {
      const result = await fetchAdminListings({ page: 1, limit: 6, deleted: true });
      setDeletedListings(Array.isArray(result?.data) ? result.data : []);
      setDeletedListingTotal(result?.pagination?.total || 0);
    } catch (error: any) { toast.error(error.message || "Failed to load deleted listings"); }
  };

  const loadContacts = async () => {
    try {
      const result = await fetchAdminContacts({ page: contactPage, limit: 15, status: contactStatus === "all" ? "" : contactStatus });
      setContacts(Array.isArray(result?.data) ? result.data : []);
      setContactTotal(result?.pagination?.total || 0);
    } catch (error: any) { toast.error(error.message || "Failed to load contacts"); }
  };

  const refreshOverview = async () => {
    await Promise.all([loadStats(), loadDeletedListings()]);
  };

  useEffect(() => {
    if (!isAuthenticated() || !isAdmin()) {
      navigate("/login?redirect=/admin");
      toast.error("Admin access required");
      return;
    }
    void refreshOverview();
  }, [navigate]);

  useEffect(() => {
    if (activeTab === "users") void loadUsers();
    if (activeTab === "listings") void loadListings();
    if (activeTab === "contacts") void loadContacts();
  }, [activeTab, userPage, userRole, listingPage, listingStatus, contactPage, contactStatus]);

  const runUserUpdate = async (id: string, payload: { role?: "user" | "seller" | "admin"; isActive?: boolean; removeReason?: string }, success: string) => {
    setActionLoading(id);
    try {
      await updateAdminUser(id, payload);
      toast.success(success);
      await loadUsers();
      await loadStats();
    } catch (error: any) {
      toast.error(error.message || "Failed to update user");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemove = async (user: AdminUser) => {
    const reason = window.prompt(`Enter the reason for removing ${user.name} (${user.email}).`);
    if (reason === null) return;
    if (!reason.trim()) return toast.error("Removal reason is required");
    await runUserUpdate(user._id, { isActive: false, removeReason: reason.trim() }, "Account removed and email sent");
  };

  const buyerUsers = users.filter((user) => user.role === "user");
  const sellerUsers = users.filter((user) => user.role === "seller");
  const adminUsers = users.filter((user) => user.role === "admin");

  const handleLogout = () => {
    clearAuth();
    toast.success("Logged out successfully");
    navigate("/");
  };

  if (isLoading) {
    return <div className="min-h-screen bg-[#f4f4f4]"><Header /><div className="pt-20 md:pt-24 flex min-h-[60vh] items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-amber-500" /></div></div>;
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4]">
      <Header />
      <section className="pt-20"><div className="border-b-4 border-amber-400 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 py-8"><div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4"><div className="flex items-center gap-4"><Link to="/dashboard" className="text-white/60 hover:text-white"><ArrowLeft className="h-5 w-5" /></Link><div><h1 className="flex items-center gap-3 text-2xl font-bold text-white md:text-3xl"><Shield className="h-7 w-7 text-amber-400" /> Admin Dashboard</h1><p className="mt-1 text-sm text-white/60">Buyers, sellers, listings, and moderation</p></div></div><div className="flex items-center gap-2"><Button variant="outline" className="border-white/30 bg-white text-slate-900 hover:bg-slate-100 hover:text-slate-900" onClick={() => void refreshOverview()}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button><Button variant="outline" className="border-red-500 bg-red-500 text-white hover:bg-red-600 hover:text-white" onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Logout</Button></div></div></div></section>

      <section className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 -mt-6 mb-6 relative z-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Users", value: stats?.users.total || 0, sub: `${stats?.users.recent || 0} new`, tone: "bg-blue-600", icon: Users },
            {
              label: "Approved Listings",
              value: stats?.listings.approved || 0,
              sub: `${stats?.listings.deleted || 0} deleted, ${stats?.listings.pending || 0} pending`,
              tone: "bg-emerald-600",
              icon: FileText,
            },
            { label: "Seller Requests", value: stats?.sellerApplications?.total || 0, sub: `${stats?.sellerApplications?.pending || 0} awaiting review`, tone: "bg-amber-500", icon: Shield },
            { label: "Inquiries", value: stats?.contacts.total || 0, sub: `${stats?.contacts.unread || 0} unread`, tone: "bg-violet-600", icon: MessageSquare },
            { label: "Plots", value: stats?.plots.total || 0, sub: "mapped", tone: "bg-cyan-600", icon: CheckCircle },
          ].map((item) => <Card key={item.label} className="overflow-hidden border-0 shadow-lg"><CardContent className="p-0"><div className={`${item.tone} p-4 text-white`}><item.icon className="mb-2 h-5 w-5 opacity-90" /><p className="text-2xl font-bold">{item.value}</p><p className="text-xs opacity-80">{item.label}</p></div><div className="bg-white px-4 py-2 text-xs text-muted-foreground">{item.sub}</div></CardContent></Card>)}
        </div>
      </section>

      <section className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pb-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 grid w-full grid-cols-4 rounded-xl border border-slate-200 bg-white p-1 md:inline-flex md:w-auto">
            <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">Overview</TabsTrigger>
            <TabsTrigger value="users" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">Users</TabsTrigger>
            <TabsTrigger value="listings" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">Listings</TabsTrigger>
            <TabsTrigger value="contacts" className="rounded-lg data-[state=active]:bg-slate-900 data-[state=active]:text-white">Inquiries</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="space-y-6">
              <Card><CardHeader><CardTitle>Queues</CardTitle></CardHeader><CardContent className="space-y-3"><Button className="bg-amber-500 text-white hover:bg-amber-600" onClick={() => { setActiveTab("listings"); setListingStatus("pending"); }}>Pending Listings ({stats?.listings.pending || 0})</Button><Button variant="outline" onClick={() => navigate("/admin/sellers")}>Seller Requests ({stats?.sellerApplications?.pending || 0})</Button><Button variant="outline" onClick={() => { setActiveTab("contacts"); setContactStatus("new"); }}>Unread Inquiries ({stats?.contacts.unread || 0})</Button></CardContent></Card>
              <Card>
                <CardHeader>
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <CardTitle>Deleted Listings</CardTitle>
                    <p className="text-sm text-muted-foreground">{deletedListingTotal} deleted plot{deletedListingTotal === 1 ? "" : "s"}</p>
                  </div>
                </CardHeader>
                <CardContent>
                  {deletedListings.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {deletedListings.map((listing) => (
                        <div key={listing._id} className="rounded-xl border-2 border-dashed border-red-300 bg-red-50/40 p-4 opacity-60">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{listing.title}</p>
                              <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3 w-3" />{listing.locality}, {listing.district}</p>
                            </div>
                            <span className="inline-flex rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deleted</span>
                          </div>
                          <p className="mt-3 text-sm font-medium text-slate-700">Rs.{listing.priceLakhs}L</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-muted-foreground">No deleted listings found</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><CardTitle>User Management ({userTotal})</CardTitle><div className="flex w-full gap-2 md:w-auto"><div className="flex flex-1 items-center rounded-lg border border-slate-200 bg-white px-3 md:w-64"><Search className="h-4 w-4 text-muted-foreground" /><Input placeholder="Search by name or email" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void loadUsers()} className="border-0 focus-visible:ring-0" /></div><Select value={userRole} onValueChange={(v) => { setUserRole(v); setUserPage(1); }}><SelectTrigger className="w-32 border-slate-200"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Roles</SelectItem><SelectItem value="user">Buyers</SelectItem><SelectItem value="seller">Sellers</SelectItem><SelectItem value="admin">Admins</SelectItem></SelectContent></Select><Button variant="outline" onClick={() => void loadUsers()}><Search className="h-4 w-4" /></Button></div></div></CardHeader>
              <CardContent>
                <div className="grid gap-6 lg:grid-cols-2">
                  <UserColumn title={`Buyer Details (${buyerUsers.length})`} users={buyerUsers} actionLoading={actionLoading} onMakeAdmin={(user) => void runUserUpdate(user._id, { role: "admin" }, "Role updated to admin")} onRemove={(user) => void handleRemove(user)} onRestore={(user) => void runUserUpdate(user._id, { isActive: true }, "Account restored")} />
                  <UserColumn title={`Seller Details (${sellerUsers.length})`} users={sellerUsers} actionLoading={actionLoading} onMakeAdmin={() => undefined} onRemove={(user) => void handleRemove(user)} onRestore={(user) => void runUserUpdate(user._id, { isActive: true }, "Account restored")} />
                </div>
                {adminUsers.length > 0 && <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/50 p-4"><p className="mb-2 text-sm font-semibold text-amber-800">Admin Accounts</p><div className="space-y-2">{adminUsers.map((user) => <div key={user._id} className="flex flex-col gap-2 rounded-lg border border-amber-100 bg-white px-3 py-2 md:flex-row md:items-center md:justify-between"><div><p className="font-medium">{user.name}</p><p className="text-xs text-muted-foreground">{user.email}</p></div><Button variant="outline" size="sm" className="text-xs" disabled={actionLoading === user._id} onClick={() => void runUserUpdate(user._id, { role: "user" }, "Admin removed")}>{actionLoading === user._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserX className="mr-1 h-3 w-3" />}Remove Admin</Button></div>)}</div></div>}
                {userTotal > 20 && <div className="mt-4 flex items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={userPage <= 1} onClick={() => setUserPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><span className="text-sm text-muted-foreground">Page {userPage}</span><Button variant="outline" size="sm" disabled={userPage * 20 >= userTotal} onClick={() => setUserPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="listings">
            <Card>
              <CardHeader><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><CardTitle>Listing Moderation ({listingTotal})</CardTitle><div className="flex w-full gap-2 md:w-auto"><div className="flex flex-1 items-center rounded-lg border border-slate-200 bg-white px-3 md:w-64"><Search className="h-4 w-4 text-muted-foreground" /><Input placeholder="Search listings" value={listingSearch} onChange={(e) => setListingSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void loadListings()} className="border-0 focus-visible:ring-0" /></div><Select value={listingStatus} onValueChange={(v) => { setListingStatus(v); setListingPage(1); }}><SelectTrigger className="w-36 border-slate-200"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Status</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent></Select><Button variant="outline" onClick={() => void loadListings()}><Search className="h-4 w-4" /></Button></div></div></CardHeader>
              <CardContent className="space-y-3">
                {listings.map((listing) => <div key={listing._id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between"><div className="flex-1 min-w-0"><div className="flex items-center gap-2"><Link to={`/plot/${listing._id}`} className="truncate font-semibold hover:text-amber-600">{listing.title}</Link><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${listing.status === "approved" ? "bg-emerald-100 text-emerald-700" : listing.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>{listing.status}</span></div><p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{listing.locality}, {listing.district}</span><span>Rs.{listing.priceLakhs}L</span><span>{listing.sizeSqft} sqft</span><span className="capitalize">{listing.plotType}</span>{listing.approvalType && <span>{listing.approvalType}</span>}</p><p className="mt-1 text-xs text-muted-foreground">By: {listing.userId?.name || listing.sellerName} | {new Date(listing.createdAt).toLocaleDateString("en-IN")}</p></div><div className="flex gap-2">{listing.status !== "approved" && <Button size="sm" className="bg-emerald-500 text-white hover:bg-emerald-600" disabled={actionLoading === listing._id} onClick={() => { setActionLoading(listing._id); void updateAdminListingStatus(listing._id, "approved").then(loadListings).then(loadStats).then(() => toast.success("Listing approved")).catch((error: any) => toast.error(error.message || "Failed to update listing")).finally(() => setActionLoading(null)); }}>{actionLoading === listing._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="mr-1 h-3 w-3" />}Approve</Button>}{listing.status !== "rejected" && <Button size="sm" variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" disabled={actionLoading === listing._id} onClick={() => { setActionLoading(listing._id); void updateAdminListingStatus(listing._id, "rejected").then(loadListings).then(loadStats).then(() => toast.success("Listing rejected")).catch((error: any) => toast.error(error.message || "Failed to update listing")).finally(() => setActionLoading(null)); }}>{actionLoading === listing._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="mr-1 h-3 w-3" />}Reject</Button>}<Link to={`/plot/${listing._id}`}><Button size="sm" variant="outline"><Eye className="mr-1 h-3 w-3" />View</Button></Link></div></div>)}
                {listings.length === 0 && <p className="py-8 text-center text-muted-foreground">No listings found</p>}
                {listingTotal > 15 && <div className="mt-4 flex items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={listingPage <= 1} onClick={() => setListingPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><span className="text-sm text-muted-foreground">Page {listingPage}</span><Button variant="outline" size="sm" disabled={listingPage * 15 >= listingTotal} onClick={() => setListingPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contacts">
            <Card>
              <CardHeader><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><CardTitle>Inquiries ({contactTotal})</CardTitle><Select value={contactStatus} onValueChange={(v) => { setContactStatus(v); setContactPage(1); }}><SelectTrigger className="w-36 border-slate-200"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Status</SelectItem><SelectItem value="new">New</SelectItem><SelectItem value="read">Read</SelectItem><SelectItem value="responded">Responded</SelectItem></SelectContent></Select></div></CardHeader>
              <CardContent className="space-y-3">
                {contacts.map((contact) => <div key={contact._id} className={`rounded-xl border p-4 ${contact.status === "new" ? "border-violet-200 bg-violet-50/50" : "border-slate-200 bg-white"}`}><div className="flex items-start justify-between gap-3"><div className="flex-1"><div className="flex items-center gap-2"><h4 className="font-semibold">{contact.name}</h4><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${contact.status === "new" ? "bg-violet-100 text-violet-700" : contact.status === "read" ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"}`}>{contact.status}</span></div><div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Mail className="h-3 w-3" />{contact.email}</span>{contact.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{contact.phone}</span>}<span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(contact.createdAt).toLocaleDateString("en-IN")}</span></div><p className="mt-2 text-sm text-slate-700">{contact.message}</p></div></div></div>)}
                {contacts.length === 0 && <p className="py-8 text-center text-muted-foreground">No inquiries found</p>}
                {contactTotal > 15 && <div className="mt-4 flex items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={contactPage <= 1} onClick={() => setContactPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><span className="text-sm text-muted-foreground">Page {contactPage}</span><Button variant="outline" size="sm" disabled={contactPage * 15 >= contactTotal} onClick={() => setContactPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div>}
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


