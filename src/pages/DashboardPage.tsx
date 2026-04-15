import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Bell, CheckCircle2, Clock3, FileText, Heart, LayoutDashboard, Loader2, LogOut, Mail, MapPin, MessageSquare, Search, Shield, Sparkles, TrendingUp } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  clearAuth,
  fetchUserSpace,
  isAuthenticated,
  markMyListingSold,
  markNotificationRead,
  respondToContact,
  type UserSpaceData,
} from "@/lib/api";
import { toast } from "sonner";

const formatRole = (role?: string) => (role === "seller" ? "Seller Space" : role === "admin" ? "Admin Space" : "Buyer Space");

const DashboardPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [space, setSpace] = useState<UserSpaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const activeTab = searchParams.get("tab") || "overview";

  const loadSpace = async () => {
    setLoading(true);
    try {
      const data = await fetchUserSpace();
      setSpace(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login?redirect=/dashboard");
      return;
    }
    void loadSpace();
  }, [navigate]);

  const profile = space?.profile;
  const isSeller = profile?.role === "seller" || profile?.role === "admin";
  const buyer = space?.buyer;
  const seller = space?.seller;

  const summaryCards = useMemo(() => {
    if (!space) return [];
    const base = [
      { label: "Saved plots", value: buyer?.summary.totalSavedPlots ?? 0, icon: Heart },
      { label: "Contacted plots", value: buyer?.summary.totalContactedPlots ?? 0, icon: MessageSquare },
      { label: "Unread alerts", value: buyer?.summary.unreadNotifications ?? 0, icon: Bell },
    ];

    if (isSeller) {
      base.push(
        { label: "My listings", value: seller?.summary.totalListings ?? 0, icon: FileText },
        { label: "Total views", value: seller?.summary.totalViews ?? 0, icon: TrendingUp },
        { label: "Buyer requests", value: seller?.summary.totalBuyerInterests ?? 0, icon: Sparkles },
      );
    }

    return base;
  }, [buyer, isSeller, seller, space]);

  const handleLogout = () => {
    clearAuth();
    navigate("/");
  };

  const handleMarkRead = async (notificationId: string) => {
    try {
      await markNotificationRead(notificationId);
      await loadSpace();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update notification");
    }
  };

  const handleMarkSold = async (listingId: string) => {
    try {
      await markMyListingSold(listingId);
      toast.success("Listing marked as sold");
      await loadSpace();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update listing");
    }
  };

  const handleRespond = async (contactId: string) => {
    const responseMessage = (replyDrafts[contactId] || "").trim();
    if (!responseMessage) {
      toast.error("Enter a reply before sending");
      return;
    }

    try {
      await respondToContact(contactId, { responseMessage, status: "responded" });
      toast.success("Buyer request updated");
      setReplyDrafts((current) => ({ ...current, [contactId]: "" }));
      await loadSpace();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to send reply");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f4f4]">
        <Header />
        <div className="flex min-h-[60vh] items-center justify-center pt-24">
          <div className="text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber-500" />
            <p className="mt-3 text-sm text-muted-foreground">Loading your space...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4]">
      <Header />

      <section className="pt-20">
        <div className="border-b-4 border-amber-400 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 py-10">
          <div className="mx-auto w-full max-w-[1400px] px-4 md:px-6 lg:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-amber-300">{formatRole(profile?.role)}</p>
                <h1 className="mt-3 text-3xl font-bold text-white">{profile?.name || "My Space"}</h1>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
                  <Mail className="h-4 w-4" /> {profile?.email}
                </p>
                <p className="mt-1 text-sm text-white/50">
                  {profile?.roleLabel || "Buyer"} dashboard with wishlist, contact history, and listing analytics.
                </p>
              </div>

              <div className="flex gap-2">
                {profile?.role === "admin" && (
                  <Link to="/admin">
                    <Button className="border border-amber-400/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20">
                      <LayoutDashboard className="mr-2 h-4 w-4" /> Admin
                    </Button>
                  </Link>
                )}
                <Button className="border border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              {summaryCards.map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white">
                  <item.icon className="h-5 w-5 text-amber-300" />
                  <p className="mt-3 text-2xl font-bold">{item.value}</p>
                  <p className="text-xs text-white/60">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-4 py-8 md:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={(value) => setSearchParams({ tab: value })}>
          <TabsList className={`grid w-full rounded-xl border border-slate-200 bg-white p-1 ${isSeller ? "grid-cols-5" : "grid-cols-4"}`}>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="wishlist">Wishlist</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            {isSeller && <TabsTrigger value="seller">Seller</TabsTrigger>}
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Search className="h-5 w-5" /> Recent Searches</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {buyer?.recentSearches?.length ? buyer.recentSearches.slice(0, 5).map((item, index) => (
                    <div key={`${item.query}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="font-medium text-slate-900">{item.query || "Filtered browse"}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.resultCount ?? 0} matches • {new Date(item.searchedAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                  )) : <p className="text-sm text-muted-foreground">No searches tracked yet.</p>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Clock3 className="h-5 w-5" /> Previously Contacted Plots</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {buyer?.contactedPlots?.length ? buyer.contactedPlots.slice(0, 5).map((item: any) => (
                    <div key={item._id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="font-medium text-slate-900">{item.listing?.title || "Plot request"}</p>
                      <p className="mt-1 text-sm text-slate-600">{item.listing?.locality}, {item.listing?.district}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.requestType} • {new Date(item.contactedAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                  )) : <p className="text-sm text-muted-foreground">No contacted plots yet.</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="wishlist" className="mt-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {buyer?.wishlist?.length ? buyer.wishlist.map((item: any) => (
                <Card key={item._id}>
                  <CardContent className="p-5">
                    <p className="text-lg font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{item.locality}, {item.district}</p>
                    <p className="mt-2 font-bold text-amber-700">Rs {item.priceLakhs} L</p>
                    <div className="mt-4 flex gap-2">
                      <Link to={`/plot/${item._id}`}>
                        <Button variant="outline">View</Button>
                      </Link>
                      <Link to={`/map?plotId=${item._id}`}>
                        <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300">Map</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )) : <Card><CardContent className="p-8 text-sm text-muted-foreground">No wishlist plots yet.</CardContent></Card>}
            </div>
          </TabsContent>

          <TabsContent value="contacts" className="mt-6 space-y-4">
            {buyer?.contacts?.length ? buyer.contacts.map((item: any) => (
              <Card key={item._id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-lg font-semibold">{item.listingId?.title || "Contact request"}</p>
                      <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                      <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">
                        {item.requestType} • {item.status} • {new Date(item.createdAt).toLocaleString("en-IN")}
                      </p>
                      {item.sellerResponse && (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                          Seller response: {item.sellerResponse}
                        </div>
                      )}
                    </div>
                    <Link to={item.listingId?._id ? `/plot/${item.listingId._id}` : "/buy"}>
                      <Button variant="outline">Open Plot</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )) : <Card><CardContent className="p-8 text-sm text-muted-foreground">No contact history yet.</CardContent></Card>}
          </TabsContent>

          <TabsContent value="notifications" className="mt-6 space-y-4">
            {buyer?.notifications?.length ? buyer.notifications.map((item) => (
              <Card key={item._id}>
                <CardContent className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                    <p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                  <div className="flex gap-2">
                    {!item.isRead && (
                      <Button variant="outline" onClick={() => void handleMarkRead(item._id)}>
                        <CheckCircle2 className="mr-2 h-4 w-4" /> Mark Read
                      </Button>
                    )}
                    {item.link && (
                      <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={() => navigate(item.link)}>
                        Open
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )) : <Card><CardContent className="p-8 text-sm text-muted-foreground">No notifications yet.</CardContent></Card>}
          </TabsContent>

          {isSeller && (
            <TabsContent value="seller" className="mt-6 space-y-6">
              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> My Listed Plots</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {seller?.listings?.length ? seller.listings.map((item: any) => (
                      <div key={item._id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div>
                            <p className="text-lg font-semibold">{item.title}</p>
                            <p className="mt-1 text-sm text-slate-600">{item.locality}, {item.district}</p>
                            <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">
                              Approval: {item.status} • Lifecycle: {item.lifecycleStatus || "active"} • Views: {item.views || 0} • Interests: {item.inquiries || 0}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Link to={`/plot/${item._id}`}>
                              <Button variant="outline">View</Button>
                            </Link>
                            {item.lifecycleStatus !== "sold" && (
                              <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={() => void handleMarkSold(item._id)}>
                                Mark Sold
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )) : <p className="text-sm text-muted-foreground">No listings yet.</p>}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" /> Seller Analytics</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">Active vs Sold</p>
                        <p className="mt-2 text-lg font-semibold">{seller?.summary.activeListings} active / {seller?.summary.soldListings} sold</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">Buyer interest</p>
                        <p className="mt-2 text-lg font-semibold">{seller?.summary.totalBuyerInterests} requests</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" /> Sold History</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {seller?.soldListings?.length ? seller.soldListings.map((item: any) => (
                        <div key={item._id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <p className="font-medium">{item.title}</p>
                          <p className="mt-1 text-xs text-slate-500">Sold on {item.soldAt ? new Date(item.soldAt).toLocaleDateString("en-IN") : "recently"}</p>
                        </div>
                      )) : <p className="text-sm text-muted-foreground">No sold plots recorded yet.</p>}
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Buyer Requests</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {seller?.buyerRequests?.length ? seller.buyerRequests.map((item: any) => (
                    <div key={item._id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-2">
                          <p className="text-lg font-semibold">{item.listingId?.title || "Plot request"}</p>
                          <p className="text-sm text-slate-700">{item.message}</p>
                          <p className="text-sm text-slate-600">
                            Buyer: {item.buyerId?.name || item.name} • {item.email}
                          </p>
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            {item.requestType} • {item.status} • {new Date(item.createdAt).toLocaleString("en-IN")}
                          </p>
                          {item.sellerResponse && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                              Reply sent: {item.sellerResponse}
                            </div>
                          )}
                        </div>

                        <div className="w-full max-w-sm space-y-2">
                          <Input
                            placeholder="Reply to buyer"
                            value={replyDrafts[item._id] || ""}
                            onChange={(e) => setReplyDrafts((current) => ({ ...current, [item._id]: e.target.value }))}
                          />
                          <div className="flex gap-2">
                            <Button className="bg-amber-400 text-slate-950 hover:bg-amber-300" onClick={() => void handleRespond(item._id)}>
                              Send Reply
                            </Button>
                            {item.listingId?._id && (
                              <Link to={`/plot/${item.listingId._id}`}>
                                <Button variant="outline">Open Plot</Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )) : <p className="text-sm text-muted-foreground">No buyer requests yet.</p>}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> Profile Snapshot</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Name</p>
              <p className="mt-2 font-medium">{profile?.name}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Email</p>
              <p className="mt-2 font-medium">{profile?.email}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Role</p>
              <p className="mt-2 font-medium">{profile?.roleLabel}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <Footer />
    </div>
  );
};

export default DashboardPage;
