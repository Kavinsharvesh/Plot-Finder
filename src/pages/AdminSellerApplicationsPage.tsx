import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SellerApplicationAdminItem,
  fetchAdminSellerApplications,
  getStoredUser,
  isAuthenticated,
  updateAdminSellerApplicationStatus,
} from "@/lib/api";
import { toast } from "sonner";

const isPdfFile = (url?: string) => /\.pdf($|\?)/i.test(url || "");

const AdminSellerApplicationsPage = () => {
  const [items, setItems] = useState<SellerApplicationAdminItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedId = searchParams.get("applicationId");

  useEffect(() => {
    if (!isAuthenticated() || getStoredUser()?.role !== "admin") {
      navigate("/login?redirect=%2Fadmin%2Fsellers&intent=admin-approval&email=bommu2711raj@gmail.com");
      return;
    }
    void load();
  }, [status]);

  const load = async () => {
    setLoading(true);
    try {
      const result = await fetchAdminSellerApplications({ status, search, limit: 100 });
      setItems(Array.isArray(result?.data) ? result.data : []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load seller applications");
    } finally {
      setLoading(false);
    }
  };

  const ordered = useMemo(() => {
    if (!highlightedId) return items;
    return [...items].sort((a, b) => (a._id === highlightedId ? -1 : b._id === highlightedId ? 1 : 0));
  }, [items, highlightedId]);

  const updateStatus = async (id: string, nextStatus: "approved" | "rejected") => {
    if (nextStatus === "rejected" && !String(reviewNotes[id] || "").trim()) {
      toast.error("Enter a rejection reason before rejecting this seller request.");
      return;
    }

    setActionId(id);
    try {
      await updateAdminSellerApplicationStatus(id, {
        status: nextStatus,
        reviewNote: String(reviewNotes[id] || "").trim(),
      });
      toast.success(`Seller request ${nextStatus}`);
      await load();
    } catch (error: any) {
      toast.error(error.message || "Failed to update seller request");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      <main className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-28 pb-10 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Seller Verification Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {(["pending", "approved", "rejected", "all"] as const).map((s) => (
                <Button
                  key={s}
                  variant={status === s ? "default" : "outline"}
                  className={status === s ? "bg-primary text-white" : ""}
                  onClick={() => setStatus(s)}
                >
                  {s}
                </Button>
              ))}
              <Input
                placeholder="Search by name/email/phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="max-w-sm"
              />
              <Button onClick={load}>Search</Button>
            </div>
          </CardContent>
        </Card>

        {loading && <p className="text-sm text-muted-foreground">Loading seller requests...</p>}

        {ordered.map((item) => (
          <Card key={item._id} className={item._id === highlightedId ? "ring-2 ring-amber-400/70" : ""}>
            <CardContent className="pt-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted-foreground">{item.email} • {item.phone}</p>
                  <p className="text-xs text-muted-foreground">ID Type: {item.idType || "Government ID"}</p>
                </div>
                <span className="text-xs uppercase font-semibold px-2 py-1 rounded-full bg-slate-100 border border-slate-200">
                  {item.status}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                <a href={item.sellerPhotoUrl} className="underline text-blue-700" target="_blank" rel="noreferrer">Seller Photo</a>
                <a href={item.governmentIdUrl} className="underline text-blue-700" target="_blank" rel="noreferrer">Government ID</a>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium">Seller Photo Preview</p>
                  <a href={item.sellerPhotoUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={item.sellerPhotoUrl}
                      alt={`${item.name} seller proof`}
                      className="h-64 w-full object-cover"
                      loading="lazy"
                    />
                  </a>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">Government ID Preview</p>
                  {isPdfFile(item.governmentIdUrl) ? (
                    <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-muted-foreground">
                      PDF proof uploaded. Use the link above to open and review the full document.
                    </div>
                  ) : (
                    <a href={item.governmentIdUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <img
                        src={item.governmentIdUrl}
                        alt={`${item.name} government ID`}
                        className="h-64 w-full object-contain"
                        loading="lazy"
                      />
                    </a>
                  )}
                </div>
              </div>
              {item.existingUserConflict?.exists && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Existing account found for this request
                  {item.existingUserConflict.sameEmail ? " with the same email" : ""}
                  {item.existingUserConflict.sameEmail && item.existingUserConflict.samePhone ? " and" : ""}
                  {item.existingUserConflict.samePhone ? " with the same phone number" : ""}.
                  {item.existingUserConflict.role ? ` Current role: ${item.existingUserConflict.role}.` : ""}
                </div>
              )}
              <Input
                placeholder="Rejection reason / review note"
                value={reviewNotes[item._id] || ""}
                onChange={(e) => setReviewNotes((prev) => ({ ...prev, [item._id]: e.target.value }))}
              />
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  className="border-red-300 text-red-600"
                  disabled={actionId === item._id}
                  onClick={() => updateStatus(item._id, "rejected")}
                >
                  Reject
                </Button>
                <Button
                  className="bg-emerald-600 text-white hover:bg-emerald-500"
                  disabled={actionId === item._id}
                  onClick={() => updateStatus(item._id, "approved")}
                >
                  Approve Seller
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </main>
      <Footer />
    </div>
  );
};

export default AdminSellerApplicationsPage;
