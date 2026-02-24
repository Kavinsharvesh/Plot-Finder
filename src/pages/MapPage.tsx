import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import MapView from "@/components/MapView";

const MapPage = () => {
  const [searchParams] = useSearchParams();
  const city = searchParams.get("city") || undefined;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-16 md:pt-20">
        <MapView initialCity={city} />
      </main>
    </div>
  );
};

export default MapPage;
