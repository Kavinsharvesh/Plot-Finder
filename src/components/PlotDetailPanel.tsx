import { motion } from "framer-motion";
import { 
  MapPin, 
  X, 
  Building2, 
  Map, 
  FileText, 
  Ruler, 
  Car,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  MessageSquare,
  ChevronDown,
  ChevronUp
} from "lucide-react";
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
import { PlotLocation, PlotDetail, getStatusColor, getAvailablePlotsCount } from "@/data/plotsData";
import { useState } from "react";

interface PlotDetailPanelProps {
  location: PlotLocation;
  onClose: () => void;
  onPlotSelect: (plot: PlotDetail) => void;
}

const PlotDetailPanel = ({ location, onClose, onPlotSelect }: PlotDetailPanelProps) => {
  const [showAllPlots, setShowAllPlots] = useState(false);
  const displayedPlots = showAllPlots ? location.plots : location.plots.slice(0, 10);
  const availableCount = getAvailablePlotsCount(location);
  const soldCount = location.plots.filter(p => p.status === "sold").length;
  const reservedCount = location.plots.filter(p => p.status === "reserved").length;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex flex-col h-full"
    >
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-primary to-primary/90">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <MapPin className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-white">{location.name}</h2>
              <p className="text-sm text-white/80">R.S.F.No: {location.rsfNo}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Location Details */}
          <div className="bg-slate-50 rounded-xl p-4 space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2 text-primary">
              <Building2 className="w-4 h-4" />
              Location Details
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">District</p>
                <p className="font-medium">{location.district}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Taluk</p>
                <p className="font-medium">{location.taluk}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground text-xs">Village</p>
                <p className="font-medium">{location.village}</p>
              </div>
            </div>
          </div>

          {/* Area Summary */}
          <div className="bg-accent/10 border border-accent/20 rounded-xl p-4 space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2 text-accent">
              <Map className="w-4 h-4" />
              Layout Summary
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-white rounded-lg p-3">
                <p className="text-muted-foreground text-xs">Total Area</p>
                <p className="font-bold text-lg text-primary">
                  {location.totalArea.sqft.toLocaleString()} sq.ft
                </p>
                <p className="text-xs text-muted-foreground">
                  ({location.totalArea.cent} cent)
                </p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <p className="text-muted-foreground text-xs">Total Plots</p>
                <p className="font-bold text-lg text-primary">{location.plots.length}</p>
                <p className="text-xs text-muted-foreground">Individual plots</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Road Width</p>
                  <p className="font-medium">{location.roadWidth}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Common Area</p>
                  <p className="font-medium">{location.commonPurpose.sqft} sq.ft</p>
                </div>
              </div>
            </div>
          </div>

          {/* Plot Status Summary */}
          <div className="flex gap-2">
            <div className="flex-1 bg-green-50 border border-green-200 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="font-bold text-green-700">{availableCount}</span>
              </div>
              <p className="text-xs text-green-600">Available</p>
            </div>
            <div className="flex-1 bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Clock className="w-4 h-4 text-amber-600" />
                <span className="font-bold text-amber-700">{reservedCount}</span>
              </div>
              <p className="text-xs text-amber-600">Reserved</p>
            </div>
            <div className="flex-1 bg-red-50 border border-red-200 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="font-bold text-red-700">{soldCount}</span>
              </div>
              <p className="text-xs text-red-600">Sold</p>
            </div>
          </div>

          {/* Plots Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                Plot Details
              </h3>
              <Badge variant="secondary" className="text-xs">
                {location.plots.length} Plots
              </Badge>
            </div>
            
            <div className="border rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="text-xs font-semibold">Plot</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Area (sq.ft)</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Cent</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedPlots.map((plot) => {
                    const statusColors = getStatusColor(plot.status);
                    return (
                      <TableRow 
                        key={plot.plotNo}
                        className={`cursor-pointer transition-colors ${
                          plot.status === "available" 
                            ? "hover:bg-green-50" 
                            : plot.status === "sold" 
                            ? "opacity-60" 
                            : "hover:bg-amber-50"
                        }`}
                        onClick={() => plot.status !== "sold" && onPlotSelect(plot)}
                      >
                        <TableCell className="font-semibold text-sm">
                          Plot {plot.plotNo}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {plot.sqft.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {plot.cent}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColors.bg} ${statusColors.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusColors.dot}`} />
                            {plot.status.charAt(0).toUpperCase() + plot.status.slice(1)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {location.plots.length > 10 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-accent"
                onClick={() => setShowAllPlots(!showAllPlots)}
              >
                {showAllPlots ? (
                  <>
                    <ChevronUp className="w-4 h-4 mr-2" />
                    Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 mr-2" />
                    View All {location.plots.length} Plots
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <Button className="w-full btn-gold">
              <Phone className="w-4 h-4 mr-2" />
              Contact Sales Team
            </Button>
            <Button variant="outline" className="w-full">
              <MessageSquare className="w-4 h-4 mr-2" />
              Request Site Visit
            </Button>
          </div>
        </div>
      </ScrollArea>
    </motion.div>
  );
};

export default PlotDetailPanel;
