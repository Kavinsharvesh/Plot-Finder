import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchAdminPendingListings,
  fetchAdminSellerApplications,
  getStoredUser,
  SellerApplicationAdminItem,
  updateAdminSellerApplicationStatus,
  updateListingStatus,
} from "@/lib/api";
import { toast } from "sonner";

const isPdfFile = (url?: string) => /\.pdf($|\?)/i.test(url || "");
const isImageFile = (url?: string) => /\.(png|jpe?g|webp|gif|bmp|svg)($|\?)/i.test(url || "");

interface PendingListing {
  _id: string;
  title: string;
  district: string;
  locality: string;
  location: string;
  sizeSqft: number;
  priceLakhs: number;
  approvalType?: string;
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
  const [pendingSellerApplications, setPendingSellerApplications] = useState<SellerApplicationAdminItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [sellerActionLoadingId, setSellerActionLoadingId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});

  const user = getStoredUser();

  useEffect(() => {
    if (!user) {
      const redirectPath = listingIdFromMail
        ? `/admin/review?listingId=${listingIdFromMail}`
        : "/admin/review";
      navigate(`/login?redirect=${encodeURIComponent(redirectPath)}&intent=admin-approval&email=bommu2711raj@gmail.com`);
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

  const loadPendingSellerApplications = async () => {
    try {
      const result = await fetchAdminSellerApplications({ status: "pending", limit: 100 });
      const rows = Array.isArray(result?.data) ? result.data : [];
      setPendingSellerApplications(rows);
    } catch (error: any) {
      toast.error(error.message || "Failed to load seller verification requests");
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadPending();
      loadPendingSellerApplications();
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

  const handleSellerStatusUpdate = async (applicationId: string, status: "approved" | "rejected") => {
    if (status === "rejected" && !String(reviewNote[applicationId] || "").trim()) {
      toast.error("Enter a rejection reason before rejecting this seller request.");
      return;
    }

    setSellerActionLoadingId(applicationId);
    try {
      await updateAdminSellerApplicationStatus(applicationId, {
        status,
        reviewNote: String(reviewNote[applicationId] || "").trim(),
      });
      toast.success(`Seller request ${status}.`);
      setPendingSellerApplications((prev) => prev.filter((item) => item._id !== applicationId));
    } catch (error: any) {
      toast.error(error.message || "Failed to update seller request");
    } finally {
      setSellerActionLoadingId(null);
    }
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      <main className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-28 pb-12">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Admin Listing Approval</h1>
          <p className="text-muted-foreground">Review seller verification requests and listing submissions.</p>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-3">Pending Seller Verification Requests</h2>
          {pendingSellerApplications.length === 0 ? (
            <Card className="bg-white border-slate-200">
              <CardContent className="py-8 text-center text-muted-foreground">No pending seller requests.</CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingSellerApplications.map((application) => (
                <Card key={application._id} className="bg-white border-slate-200">
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xl font-semibold">{application.name}</p>
                        <p className="text-sm text-muted-foreground">{application.email} | {application.phone}</p>
                        <p className="text-sm text-muted-foreground">ID Type: {application.idType || "Government ID"}</p>
                      </div>
                      <span className="text-xs uppercase font-semibold px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        {application.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm">
                      <a
                        href={application.sellerPhotoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-blue-700"
                      >
                        View Seller Photo
                      </a>
                      <a
                        href={application.governmentIdUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-blue-700"
                      >
                        View Government ID
                      </a>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {application.sellerPhotoUrl && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Seller Photo Preview</p>
                          <a href={application.sellerPhotoUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            <img
                              src={application.sellerPhotoUrl}
                              alt={`${application.name} seller proof`}
                              className="h-64 w-full object-cover"
                              loading="lazy"
                            />
                          </a>
                        </div>
                      )}
                      {application.governmentIdUrl && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Government ID Preview</p>
                          {isPdfFile(application.governmentIdUrl) ? (
                            <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-muted-foreground">
                              PDF proof uploaded. Use the link above to open and review the full document.
                            </div>
                          ) : (
                            <a href={application.governmentIdUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                              <img
                                src={application.governmentIdUrl}
                                alt={`${application.name} government ID`}
                                className="h-64 w-full object-contain"
                                loading="lazy"
                              />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {application.existingUserConflict?.exists && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        Existing account found for this request
                        {application.existingUserConflict.sameEmail ? " with the same email" : ""}
                        {application.existingUserConflict.sameEmail && application.existingUserConflict.samePhone ? " and" : ""}
                        {application.existingUserConflict.samePhone ? " with the same phone number" : ""}.
                        {application.existingUserConflict.role ? ` Current role: ${application.existingUserConflict.role}.` : ""}
                      </div>
                    )}

                    <Textarea
                      placeholder="Rejection reason / review note"
                      value={reviewNote[application._id] || ""}
                      onChange={(e) => setReviewNote((prev) => ({ ...prev, [application._id]: e.target.value }))}
                    />

                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="outline"
                        className="border-red-300 text-red-700 hover:bg-red-50"
                        disabled={sellerActionLoadingId === application._id}
                        onClick={() => handleSellerStatusUpdate(application._id, "rejected")}
                      >
                        Reject
                      </Button>
                      <Button
                        className="bg-emerald-600 text-white hover:bg-emerald-500"
                        disabled={sellerActionLoadingId === application._id}
                        onClick={() => handleSellerStatusUpdate(application._id, "approved")}
                      >
                        Approve Seller
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <h2 className="text-xl font-semibold mb-3">Pending Plot Listing Approvals</h2>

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
                {listing.approvalType && (
                  <p className="text-sm text-muted-foreground">Approval: {listing.approvalType}</p>
                )}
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

                {!!(listing.photos || []).length && (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                    {(listing.photos || []).map((photo, index) => (
                      <a
                        key={`${listing._id}-preview-${index}`}
                        href={photo}
                        target="_blank"
                        rel="noreferrer"
                        className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        {isImageFile(photo) ? (
                          <img
                            src={photo}
                            alt={`${listing.title} plot photo ${index + 1}`}
                            className="h-40 w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-40 items-center justify-center p-4 text-center text-sm text-muted-foreground">
                            Open file
                          </div>
                        )}
                      </a>
                    ))}
                  </div>
                )}

                {listing.approvalDocumentUrl && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Approval Document</p>
                    {isPdfFile(listing.approvalDocumentUrl) ? (
                      <div className="flex h-32 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-muted-foreground">
                        PDF uploaded. Use the link above to open the approval document.
                      </div>
                    ) : (
                      <a
                        href={listing.approvalDocumentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={listing.approvalDocumentUrl}
                          alt={`${listing.title} approval document`}
                          className="max-h-72 w-full object-contain"
                          loading="lazy"
                        />
                      </a>
                    )}
                  </div>
                )}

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

