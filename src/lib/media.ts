import plot1 from "@/assets/plot-1.jpg";
import plot2 from "@/assets/plot-2.jpg";
import plot3 from "@/assets/plot-3.jpg";
import plot4 from "@/assets/plot-4.jpg";

const plotFallbacks = [plot1, plot2, plot3, plot4];

const nearbyCategoryFallbacks: Record<string, string[]> = {
  school: [plot2, plot1],
  hospital: [plot4, plot3],
  railway_station: [plot3, plot1],
  bus_stop: [plot1, plot4],
  mall: [plot4, plot2],
};

const nearbyCategoryRemoteImages: Record<string, string> = {
  school:
    "https://images.pexels.com/photos/30546821/pexels-photo-30546821.jpeg?auto=compress&cs=tinysrgb&w=1200",
  hospital:
    "https://images.pexels.com/photos/1770818/pexels-photo-1770818.jpeg?auto=compress&cs=tinysrgb&w=1200",
  railway_station:
    "https://images.pexels.com/photos/5665053/pexels-photo-5665053.jpeg?auto=compress&cs=tinysrgb&w=1200",
  bus_stop:
    "https://images.pexels.com/photos/35979100/pexels-photo-35979100.jpeg?auto=compress&cs=tinysrgb&w=1200",
  mall:
    "https://images.pexels.com/photos/35584381/pexels-photo-35584381.jpeg?auto=compress&cs=tinysrgb&w=1200",
};

const hashString = (value?: string | null) => {
  if (!value) return 0;
  return Array.from(value).reduce((total, char) => total + char.charCodeAt(0), 0);
};

export const resolveMediaUrl = (value?: string | null) => {
  if (!value || typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized || undefined;
};

export const getPlotPlaceholder = (seed?: string | null) => {
  const index = hashString(seed) % plotFallbacks.length;
  return plotFallbacks[index];
};

export const getNearbyPlaceImage = (category: string, seed?: string | null) => {
  const remoteImage = nearbyCategoryRemoteImages[category];
  if (remoteImage) return remoteImage;

  const categoryImages = nearbyCategoryFallbacks[category] || plotFallbacks;
  const index = hashString(`${category}:${seed || ""}`) % categoryImages.length;
  return categoryImages[index];
};

export const getNearbyPlaceFallbackImage = (category: string, seed?: string | null) => {
  const categoryImages = nearbyCategoryFallbacks[category] || plotFallbacks;
  const index = hashString(`${category}:${seed || ""}`) % categoryImages.length;
  return categoryImages[index];
};
