import plot1 from "@/assets/plot-1.jpg";
import plot2 from "@/assets/plot-2.jpg";
import plot3 from "@/assets/plot-3.jpg";
import plot4 from "@/assets/plot-4.jpg";

export type PlotType = "residential" | "commercial" | "farm";
export type SegmentStatus = "available" | "reserved" | "sold";

export interface PlotSegment {
  segmentId: string;
  label: string;
  sizeSqft: number;
  priceLakhs: number;
  status: SegmentStatus;
  polygon: [number, number][];
}

export interface SellerContact {
  name: string;
  phone: string;
  whatsapp: string;
}

export interface ProximityPoint {
  place: string;
  category: "school" | "hospital" | "transport" | "highway" | "market";
  distanceKm: number;
  travelMins: number;
}

export interface TNPlotListing {
  id: string;
  title: string;
  district: string;
  area: string;
  locality: string;
  microMarket: string;
  center: [number, number];
  plotType: PlotType;
  priceLakhs: number;
  sizeSqft: number;
  dimensions: string;
  facing: string;
  possession: string;
  approval: string;
  postedOn: string;
  status: "active" | "pending" | "soldout";
  highlights: string[];
  amenities: string[];
  seller: SellerContact;
  image: string;
  proximityAnalysis: ProximityPoint[];
  landRecord?: {
    taluk: string;
    village: string;
    rsfNo: string;
    plotNo?: number;
    cent?: number;
  };
  layoutPlotDetails?: Array<{
    segmentId: string;
    plotNo: number;
    sizeSqft: number;
    cent: number;
    priceLakhs: number;
    facing: string;
    status: SegmentStatus;
  }>;
  layout: {
    totalPlots: number;
    availablePlots: number;
    roadWidthFt: number;
    segments: PlotSegment[];
  };
}

export const tamilNaduDistricts = [
  "Ariyalur",
  "Chengalpattu",
  "Chennai",
  "Coimbatore",
  "Cuddalore",
  "Dharmapuri",
  "Dindigul",
  "Erode",
  "Kallakurichi",
  "Kanchipuram",
  "Kanniyakumari",
  "Karur",
  "Krishnagiri",
  "Madurai",
  "Mayiladuthurai",
  "Nagapattinam",
  "Namakkal",
  "Nilgiris",
  "Perambalur",
  "Pudukkottai",
  "Ramanathapuram",
  "Ranipet",
  "Salem",
  "Sivagangai",
  "Tenkasi",
  "Thanjavur",
  "Theni",
  "Thoothukudi",
  "Tiruchirappalli",
  "Tirunelveli",
  "Tirupathur",
  "Tiruppur",
  "Tiruvallur",
  "Tiruvannamalai",
  "Tiruvarur",
  "Vellore",
  "Viluppuram",
  "Virudhunagar",
];

const makeRect = (
  lng: number,
  lat: number,
  xSpan = 0.001,
  ySpan = 0.0008
): [number, number][] => [
  [lng, lat],
  [lng + xSpan, lat],
  [lng + xSpan, lat + ySpan],
  [lng, lat + ySpan],
  [lng, lat],
];

const namakkalPlotAreas: Array<{ plotNo: number; sizeSqft: number; cent: number }> = [
  { plotNo: 1, sizeSqft: 1286.6, cent: 3.0 },
  { plotNo: 2, sizeSqft: 1738.7, cent: 4.0 },
  { plotNo: 3, sizeSqft: 2166.7, cent: 5.0 },
  { plotNo: 4, sizeSqft: 1599.8, cent: 3.7 },
  { plotNo: 5, sizeSqft: 989.5, cent: 2.3 },
  { plotNo: 6, sizeSqft: 929.2, cent: 2.1 },
  { plotNo: 7, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 8, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 9, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 10, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 11, sizeSqft: 1401.9, cent: 3.2 },
  { plotNo: 12, sizeSqft: 1690.2, cent: 3.9 },
  { plotNo: 13, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 14, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 15, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 16, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 17, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 18, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 19, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 20, sizeSqft: 963.3, cent: 2.2 },
  { plotNo: 21, sizeSqft: 1720.8, cent: 4.0 },
  { plotNo: 22, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 23, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 24, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 25, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 26, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 27, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 28, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 29, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 30, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 31, sizeSqft: 999.4, cent: 2.3 },
  { plotNo: 32, sizeSqft: 1140.2, cent: 2.6 },
  { plotNo: 33, sizeSqft: 1138.2, cent: 2.6 },
  { plotNo: 34, sizeSqft: 1407.7, cent: 3.2 },
  { plotNo: 35, sizeSqft: 1645.4, cent: 3.8 },
  { plotNo: 36, sizeSqft: 1749.7, cent: 4.0 },
  { plotNo: 37, sizeSqft: 1200.0, cent: 2.8 },
  { plotNo: 38, sizeSqft: 624.4, cent: 1.4 },
];

const getFacingForPlot = (plotNo: number): string => {
  const col = (plotNo - 1) % 6;
  if (col === 0) return "West Facing";
  if (col === 5) return "East Facing";
  return plotNo % 2 === 0 ? "North Facing" : "South Facing";
};

const buildSimplePlotDetails = (
  code: string,
  basePlotNo: number,
  sizeSqft: number,
  basePriceLakhs: number
) =>
  Array.from({ length: 4 }, (_, idx) => {
    const plotNo = basePlotNo + idx;
    const cent = Number((sizeSqft / 435.6 + idx * 0.1).toFixed(1));
    return {
      segmentId: `${code}-${idx + 1}`,
      plotNo,
      sizeSqft: sizeSqft + idx * 90,
      cent,
      priceLakhs: Number((basePriceLakhs + idx * 1.5).toFixed(1)),
      facing: getFacingForPlot(plotNo),
      status: (idx === 2 ? "reserved" : "available") as SegmentStatus,
    };
  });

const buildSimpleSegments = (
  code: string,
  lng: number,
  lat: number,
  sizeSqft: number,
  basePriceLakhs: number
): PlotSegment[] =>
  Array.from({ length: 4 }, (_, idx) => ({
    segmentId: `${code}-${idx + 1}`,
    label: `Plot ${idx + 1}`,
    sizeSqft: sizeSqft + idx * 90,
    priceLakhs: Number((basePriceLakhs + idx * 1.5).toFixed(1)),
    status: (idx === 2 ? "reserved" : "available") as SegmentStatus,
    polygon: makeRect(
      lng + (idx % 2) * 0.0008,
      lat + Math.floor(idx / 2) * 0.0007,
      0.00064,
      0.0005
    ),
  }));

const buildProximity = (district: string, area: string, seed: number): ProximityPoint[] => [
  { place: `${area} Govt School`, category: "school", distanceKm: Number((1.2 + seed * 0.1).toFixed(1)), travelMins: 5 + seed },
  { place: `${district} Multi-Speciality Hospital`, category: "hospital", distanceKm: Number((2.4 + seed * 0.1).toFixed(1)), travelMins: 10 + seed },
  { place: `${area} Bus Stand`, category: "transport", distanceKm: Number((1.6 + seed * 0.1).toFixed(1)), travelMins: 7 + seed },
  { place: `State Highway Access`, category: "highway", distanceKm: Number((3.1 + seed * 0.2).toFixed(1)), travelMins: 12 + seed },
  { place: `${district} Main Market`, category: "market", distanceKm: Number((4.3 + seed * 0.2).toFixed(1)), travelMins: 14 + seed },
];

const namakkalLayoutListing: TNPlotListing = {
  id: "tn-namakkal-kumarapalayam-layout-001",
  title: "Namakkal Kumarapalayam Layout - 38 Plot Scheme",
  district: "Namakkal",
  area: "Kumarapalayam",
  locality: "Pappampalayam (R)",
  microMarket: "Namakkal - Kumarapalayam Growth Belt",
  center: [78.18485, 11.215505],
  plotType: "residential",
  priceLakhs: 14,
  sizeSqft: 48391.7,
  dimensions: "R.S.F.No 178/1 - Segmented into 38 plots",
  facing: "As per approved layout",
  possession: "Ready to Register",
  approval: "Layout Approved",
  postedOn: "Mar 3, 2026",
  status: "active",
  highlights: ["District: Namakkal", "Taluk: Kumarapalayam", "R.S.F.No: 178/1", "Total: 48391.7 Sq.Ft (112.1 Cent)"],
  amenities: ["9M/10M/12M Layout Roads", "Segmented Plots", "Road Access", "Fast Registration"],
  seller: {
    name: "Namakkal Layout Promoters",
    phone: "+91 98765 12000",
    whatsapp: "+91 98765 12000",
  },
  image: plot2,
  proximityAnalysis: [
    { place: "Kumarapalayam Bus Stand", category: "transport", distanceKm: 2.1, travelMins: 8 },
    { place: "GH Kumarapalayam", category: "hospital", distanceKm: 3.4, travelMins: 12 },
    { place: "Government Higher Secondary School", category: "school", distanceKm: 1.9, travelMins: 7 },
    { place: "Salem - Coimbatore Highway", category: "highway", distanceKm: 4.8, travelMins: 14 },
    { place: "Komarapalayam Market", category: "market", distanceKm: 3.2, travelMins: 11 },
  ],
  landRecord: {
    taluk: "Kumarapalayam",
    village: "Pappampalayam (R)",
    rsfNo: "178/1",
  },
  layoutPlotDetails: namakkalPlotAreas.map((item) => ({
    segmentId: `n-${item.plotNo}`,
    plotNo: item.plotNo,
    sizeSqft: item.sizeSqft,
    cent: item.cent,
    priceLakhs: Number((item.cent * 10).toFixed(1)),
    facing: getFacingForPlot(item.plotNo),
    status: "available",
  })),
  layout: {
    totalPlots: 38,
    availablePlots: 38,
    roadWidthFt: 30,
    segments: namakkalPlotAreas.map((item) => ({
      segmentId: `n-${item.plotNo}`,
      label: `Plot ${item.plotNo}`,
      sizeSqft: item.sizeSqft,
      priceLakhs: Number((item.cent * 10).toFixed(1)),
      status: "available" as const,
      polygon: makeRect(
        78.1828 + ((item.plotNo - 1) % 6) * 0.0007,
        11.2136 + Math.floor((item.plotNo - 1) / 6) * 0.0006,
        0.00062,
        0.00048
      ),
    })),
  },
};

type DistrictSeedConfig = {
  district: "Chennai" | "Coimbatore" | "Madurai" | "Tiruchirappalli" | "Salem" | "Namakkal";
  area: string;
  locality: string;
  microMarket: string;
  center: [number, number];
  plotType: PlotType;
  basePriceLakhs: number;
  baseSqft: number;
  dimensions: string;
  facing: string;
  possession: string;
  approval: string;
  highlights: string[];
  amenities: string[];
  seller: SellerContact;
  roadWidthFt: number;
  landRecord: { taluk: string; village: string; rsfNo: string };
  image: string;
};

const districtSeedConfigs: DistrictSeedConfig[] = [
  {
    district: "Chennai",
    area: "Medavakkam",
    locality: "Velachery Main Road Extension",
    microMarket: "South Chennai Growth Belt",
    center: [80.1966, 12.9167],
    plotType: "residential",
    basePriceLakhs: 78,
    baseSqft: 1800,
    dimensions: "40 x 45 ft",
    facing: "East Facing",
    possession: "Ready to Register",
    approval: "DTCP Approved",
    highlights: ["Gated entry", "Blacktop roads", "5 mins to school hub"],
    amenities: ["Gated Society", "Metro Connectivity", "Street Lights", "Parks Nearby"],
    seller: { name: "Vignesh Properties", phone: "+91 98765 43210", whatsapp: "+91 98765 43210" },
    roadWidthFt: 30,
    landRecord: { taluk: "Sholinganallur", village: "Medavakkam", rsfNo: "156/2" },
    image: plot1,
  },
  {
    district: "Coimbatore",
    area: "Saravanampatti",
    locality: "Keeranatham Road",
    microMarket: "Coimbatore IT Corridor",
    center: [77.0011, 11.0811],
    plotType: "residential",
    basePriceLakhs: 46,
    baseSqft: 1500,
    dimensions: "30 x 50 ft",
    facing: "North Facing",
    possession: "Ready to Move",
    approval: "DTCP Approved",
    highlights: ["Near IT parks", "CMDA process support", "Bank loan eligible"],
    amenities: ["Blacktop Road", "Drainage", "Schools in Vicinity", "Secure Layout"],
    seller: { name: "Greenfield Estates", phone: "+91 98422 11009", whatsapp: "+91 98422 11009" },
    roadWidthFt: 24,
    landRecord: { taluk: "Coimbatore North", village: "Saravanampatti", rsfNo: "234/1A" },
    image: plot2,
  },
  {
    district: "Madurai",
    area: "Othakadai",
    locality: "Melur Main Road",
    microMarket: "Madurai East",
    center: [78.2068, 9.9602],
    plotType: "residential",
    basePriceLakhs: 34,
    baseSqft: 1200,
    dimensions: "30 x 40 ft",
    facing: "West Facing",
    possession: "Ready to Register",
    approval: "Panchayat Approved",
    highlights: ["Bus route access", "Water table zone", "Immediate registration"],
    amenities: ["Peaceful Vicinity", "Corner Plots", "Gated Entry", "Nearby Temple"],
    seller: { name: "Madurai Square Lands", phone: "+91 90955 22001", whatsapp: "+91 90955 22001" },
    roadWidthFt: 30,
    landRecord: { taluk: "Madurai North", village: "Othakadai", rsfNo: "89/3" },
    image: plot3,
  },
  {
    district: "Tiruchirappalli",
    area: "Srirangam",
    locality: "Ammamandapam Belt",
    microMarket: "Trichy Prime",
    center: [78.7006, 10.8614],
    plotType: "commercial",
    basePriceLakhs: 58,
    baseSqft: 2100,
    dimensions: "35 x 60 ft",
    facing: "South Facing",
    possession: "Ready to Register",
    approval: "CMDA Approved",
    highlights: ["High rental potential", "Near NH access", "Clear title documents"],
    amenities: ["Prime Junction", "Main Road Frontage", "High Visibility", "Water Connection"],
    seller: { name: "Riverfront Plots", phone: "+91 93631 44321", whatsapp: "+91 93631 44321" },
    roadWidthFt: 40,
    landRecord: { taluk: "Srirangam", village: "Ammamandapam", rsfNo: "101/4B" },
    image: plot4,
  },
  {
    district: "Salem",
    area: "Omalur",
    locality: "Mettur Main Junction",
    microMarket: "Salem West",
    center: [78.0431, 11.7412],
    plotType: "farm",
    basePriceLakhs: 29,
    baseSqft: 2400,
    dimensions: "40 x 60 ft",
    facing: "East Facing",
    possession: "Immediate",
    approval: "Panchayat Approved",
    highlights: ["Corner plots", "Fast growth corridor", "On-road frontage"],
    amenities: ["Wide Roads", "Low-Density Layout", "Nearby Highway", "Investment Hotspot"],
    seller: { name: "Kongu Land Bank", phone: "+91 97874 00011", whatsapp: "+91 97874 00011" },
    roadWidthFt: 24,
    landRecord: { taluk: "Omalur", village: "Mettur", rsfNo: "212/8C" },
    image: plot1,
  },
  {
    district: "Namakkal",
    area: "Kumarapalayam",
    locality: "Pappampalayam (R)",
    microMarket: "Namakkal - Kumarapalayam Growth Belt",
    center: [78.18485, 11.215505],
    plotType: "residential",
    basePriceLakhs: 24,
    baseSqft: 1300,
    dimensions: "32 x 40 ft",
    facing: "As per approved layout",
    possession: "Ready to Register",
    approval: "Layout Approved",
    highlights: ["District: Namakkal", "Taluk: Kumarapalayam", "Growth corridor access"],
    amenities: ["9M/10M Roads", "Segmented Plots", "Road Access", "Fast Registration"],
    seller: { name: "Namakkal Layout Promoters", phone: "+91 98765 12000", whatsapp: "+91 98765 12000" },
    roadWidthFt: 30,
    landRecord: { taluk: "Kumarapalayam", village: "Pappampalayam (R)", rsfNo: "178/1" },
    image: plot2,
  },
];

const makeDistrictListings = (config: DistrictSeedConfig): TNPlotListing[] => {
  const code = config.district.slice(0, 3).toLowerCase();
  return Array.from({ length: 5 }, (_, idx) => {
    const serial = idx + 1;
    const listingCode = `${code}-${serial}`;
    const center: [number, number] = [
      Number((config.center[0] + idx * 0.006).toFixed(6)),
      Number((config.center[1] + idx * 0.004).toFixed(6)),
    ];
    const baseSqft = config.baseSqft + idx * 60;
    const basePrice = config.basePriceLakhs + idx * 2;
    const detailCode = `${listingCode}-p`;
    const plotDetails = buildSimplePlotDetails(detailCode, serial * 10, baseSqft, basePrice);
    const availablePlots = plotDetails.filter((plot) => plot.status === "available").length;

    return {
      id: `tn-${code}-${config.area.toLowerCase().replace(/\s+/g, "-")}-${serial.toString().padStart(3, "0")}`,
      title: `${config.district} ${config.area} Layout ${serial}`,
      district: config.district,
      area: config.area,
      locality: `${config.locality} - Sector ${serial}`,
      microMarket: config.microMarket,
      center,
      plotType: config.plotType,
      priceLakhs: Number(basePrice.toFixed(1)),
      sizeSqft: baseSqft,
      dimensions: config.dimensions,
      facing: config.facing,
      possession: config.possession,
      approval: config.approval,
      postedOn: `Mar ${4 - idx < 1 ? 1 : 4 - idx}, 2026`,
      status: "active",
      highlights: [...config.highlights, `Layout ${serial}`],
      amenities: config.amenities,
      seller: config.seller,
      image: config.image,
      proximityAnalysis: buildProximity(config.district, config.area, serial),
      landRecord: {
        ...config.landRecord,
        plotNo: serial * 10 + 1,
        cent: Number((baseSqft / 435.6).toFixed(1)),
      },
      layoutPlotDetails: plotDetails,
      layout: {
        totalPlots: 20 + serial * 2,
        availablePlots,
        roadWidthFt: config.roadWidthFt,
        segments: buildSimpleSegments(detailCode, center[0] - 0.0009, center[1] - 0.0008, baseSqft, basePrice),
      },
    };
  });
};

export const tnSamplePlots: TNPlotListing[] = [
  ...districtSeedConfigs
    .filter((item) => item.district !== "Namakkal")
    .flatMap((item) => makeDistrictListings(item)),
  namakkalLayoutListing,
  ...makeDistrictListings(districtSeedConfigs.find((item) => item.district === "Namakkal")!).slice(1),
];

const normalizeSearchText = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(.)\1+/g, "$1");

export const searchTNPlots = (query: string, district = "all"): TNPlotListing[] => {
  const q = normalizeSearchText(query);
  return tnSamplePlots.filter((plot) => {
    const matchesDistrict =
      district === "all" || normalizeSearchText(plot.district) === normalizeSearchText(district);
    if (!matchesDistrict) return false;
    if (!q) return true;

    const searchable = [
      plot.title,
      plot.area,
      plot.locality,
      plot.district,
      plot.landRecord?.taluk || "",
      plot.landRecord?.village || "",
      plot.landRecord?.rsfNo || "",
    ]
      .map((item) => normalizeSearchText(item))
      .join(" ");

    return (
      searchable.includes(q) ||
      searchable.includes(q.replace("namakal", "namakkal"))
    );
  });
};

export const findTNPlotById = (plotId: string): TNPlotListing | undefined =>
  tnSamplePlots.find((plot) => plot.id === plotId);

export const tnLocalities = Array.from(
  new Set(tnSamplePlots.map((plot) => plot.area))
).sort((a, b) => a.localeCompare(b));
