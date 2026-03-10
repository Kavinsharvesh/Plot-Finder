import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { fetchAdminPendingListings, getStoredUser, updateListingStatus } from "@/lib/api";
import { toast } from "sonner";

interface PendingListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  location: string;
  sizeSqft: number;
  priceLakhs: number;
  sellerName: string;
  sellerPhone: string;
  description?: string;
  photos?: string[];
  approvalDocumentUrl?: string;
  createdAt: string;
}

const AdminReviewPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const listingIdFromMail = searchParams.get("listingId");
  const [pendingListings, setPendingListings] = useState<PendingListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});

  const user = getStoredUser();

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=%2Fadmin%2Freview");
      return;
    }
    if (user.role !== "admin") {
      toast.error("Admin access only.");
      navigate("/");
      return;
    }
  }, [navigate, user]);

  const loadPending = async () => {
    setIsLoading(true);
    try {
      const rows = await fetchAdminPendingListings({ limit: 100 });
      setPendingListings(rows);
    } catch (error: any) {
      toast.error(error.message || "Failed to load pending listings");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadPending();
    }
  }, [user?.role]);

  const sortedPending = useMemo(() => {
    if (!listingIdFromMail) return pendingListings;
    return [...pendingListings].sort((a, b) => {
      if (a._id === listingIdFromMail) return -1;
      if (b._id === listingIdFromMail) return 1;
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    });
  }, [pendingListings, listingIdFromMail]);

  const handleStatusUpdate = async (listingId: string, status: "approved" | "rejected") => {
    setActionLoadingId(listingId);
    try {
      await updateListingStatus(listingId, {
        status,
        reviewNote: reviewNote[listingId] || "",
      });
      toast.success(`Listing ${status}.`);
      setPendingListings((prev) => prev.filter((item) => item._id !== listingId));
    } catch (error: any) {
      toast.error(error.message || "Failed to update listing status");
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      <main className="container-custom pt-28 pb-12">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Admin Listing Approval</h1>
          <p className="text-muted-foreground">Review seller submissions before they appear on Buy page.</p>
        </div>

        {isLoading && (
          <Card className="bg-white border-slate-200">
            <CardContent className="py-10 text-center text-muted-foreground">Loading pending listings...</CardContent>
          </Card>
        )}

        {!isLoading && sortedPending.length === 0 && (
          <Card className="bg-white border-slate-200">
            <CardContent className="py-10 text-center text-muted-foreground">No pending listings.</CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {sortedPending.map((listing) => (
            <Card
              key={listing._id}
              className={`bg-white border-slate-200 ${listing._id === listingIdFromMail ? "ring-2 ring-amber-400/60" : ""}`}
            >
              <CardHeader>
                <CardTitle className="text-2xl">{listing.title}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {listing.locality}, {listing.district} | {listing.sizeSqft} sqft | Rs {listing.priceLakhs} Lakhs
                </p>
                <p className="text-sm text-muted-foreground">
                  Seller: {listing.sellerName} ({listing.sellerPhone})
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-700">{listing.description || "No additional description provided."}</p>

                <div className="flex flex-wrap gap-2">
                  {(listing.photos || []).map((photo, index) => (
                    <a
                      key={`${listing._id}-${index}`}
                      href={photo}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline text-blue-700"
                    >
                      Photo {index + 1}
                    </a>
                  ))}
                  {listing.approvalDocumentUrl && (
                    <a
                      href={listing.approvalDocumentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline text-blue-700"
                    >
                      Approved PDF
                    </a>
                  )}
                </div>

                <Textarea
                  placeholder="Optional review note"
                  value={reviewNote[listing._id] || ""}
                  onChange={(e) => setReviewNote((prev) => ({ ...prev, [listing._id]: e.target.value }))}
                />

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    className="border-red-300 text-red-700 hover:bg-red-50"
                    disabled={actionLoadingId === listing._id}
                    onClick={() => handleStatusUpdate(listing._id, "rejected")}
                  >
                    Reject
                  </Button>
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-500"
                    disabled={actionLoadingId === listing._id}
                    onClick={() => handleStatusUpdate(listing._id, "approved")}
                  >
                    Approve
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminReviewPage;
