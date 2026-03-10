import { Link, useLocation } from "react-router-dom";
import { MapPin, Phone, MessageSquare, Lock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { isAuthenticated } from "@/lib/api";
import { TNPlotListing } from "@/data/tnMarketplace";

interface PlotDetailPanelProps {
  listing: TNPlotListing;
  selectedSegmentId?: string | null;
  onSegmentSelect: (segmentId: string) => void;
}

const statusClass: Record<string, string> = {
  available: "bg-green-100 text-green-700",
  reserved: "bg-amber-100 text-amber-700",
  sold: "bg-red-100 text-red-700",
};

const PlotDetailPanel = ({ listing, selectedSegmentId, onSegmentSelect }: PlotDetailPanelProps) => {
  const location = useLocation();
  const loggedIn = isAuthenticated();
  const redirect = encodeURIComponent(`${location.pathname}${location.search}`);

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b bg-primary text-white">
        <p className="text-xs uppercase tracking-wide text-white/70">Selected Layout</p>
        <h2 className="font-bold text-xl mt-1">{listing.title}</h2>
        <p className="text-sm text-white/80 mt-1 flex items-center gap-1">
          <MapPin className="w-4 h-4" />
          {listing.area}, {listing.district}
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Layout Price From</p>
              <p className="font-semibold">Rs {listing.priceLakhs} Lakhs</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Road Width</p>
              <p className="font-semibold">{listing.layout.roadWidthFt} ft</p>
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-3 border border-green-200">
            <p className="text-sm font-semibold text-green-700 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              {listing.layout.availablePlots} plots available
            </p>
            <p className="text-xs text-green-700/80 mt-1">
              Click a row to highlight that specific segmented plot on satellite map.
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Segmented Plot Sheet</h3>
              <Badge variant="secondary">{listing.layout.totalPlots} total</Badge>
            </div>
            <div className="border rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plot</TableHead>
                    <TableHead className="text-right">Sq.ft</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {listing.layout.segments.map((segment) => (
                    <TableRow
                      key={segment.segmentId}
                      onClick={() => onSegmentSelect(segment.segmentId)}
                      className={`cursor-pointer ${selectedSegmentId === segment.segmentId ? "bg-accent/10" : ""}`}
                    >
                      <TableCell className="font-medium">{segment.label}</TableCell>
                      <TableCell className="text-right">{segment.sizeSqft.toLocaleString()}</TableCell>
                      <TableCell className="text-right">Rs {segment.priceLakhs}L</TableCell>
                      <TableCell className="text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${statusClass[segment.status]}`}>
                          {segment.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4">
            <h4 className="font-semibold mb-2">Seller Contact</h4>
            {loggedIn ? (
              <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">Name:</span> {listing.seller.name}</p>
                <p><span className="text-muted-foreground">Phone:</span> {listing.seller.phone}</p>
                <p><span className="text-muted-foreground">WhatsApp:</span> {listing.seller.whatsapp}</p>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button className="btn-gold">
                    <Phone className="w-4 h-4 mr-1" /> Call
                  </Button>
                  <Button variant="outline">
                    <MessageSquare className="w-4 h-4 mr-1" /> WhatsApp
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-white border p-3">
                  <p className="font-medium flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Login required to view seller phone and full brochure.
                  </p>
                </div>
                <Link to={`/login?redirect=${redirect}&intent=plot-view`}>
                  <Button className="w-full btn-gold">Login / Signup to Unlock</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
};

export default PlotDetailPanel;
