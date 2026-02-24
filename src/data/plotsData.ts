// Company Plot Data - Namakkal District Layout
// R.S.F.No: 178/1

export interface PlotDetail {
  plotNo: number;
  sqft: number;
  cent: number;
  status: "available" | "sold" | "reserved";
  price?: string;
}

export interface PlotLocation {
  id: string;
  name: string;
  coords: [number, number];
  district: string;
  taluk: string;
  village: string;
  rsfNo: string;
  totalArea: {
    sqft: number;
    cent: number;
  };
  roadWidth: string;
  commonPurpose: {
    sqft: number;
    cent: number;
  };
  plots: PlotDetail[];
}

// Main Plot Locations Data
export const plotLocations: Record<string, PlotLocation[]> = {};

// Helper function to get available plots count
export const getAvailablePlotsCount = (location: PlotLocation): number => {
  return location.plots.filter(p => p.status === "available").length;
};

// Helper function to get plot price range
export const getPlotPriceRange = (plots: PlotDetail[]): string => {
  const availablePlots = plots.filter(p => p.price);
  if (availablePlots.length === 0) return "Price on request";
  return availablePlots[0].price || "Price on request";
};

// Status color mapping
export const getStatusColor = (status: PlotDetail["status"]) => {
  switch (status) {
    case "available":
      return { bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500" };
    case "sold":
      return { bg: "bg-red-100", text: "text-red-700", dot: "bg-red-500" };
    case "reserved":
      return { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" };
    default:
      return { bg: "bg-gray-100", text: "text-gray-700", dot: "bg-gray-500" };
  }
};
