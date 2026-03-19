import Header from "@/components/Header";
import MapView from "@/components/MapView";

const MapPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-20 md:pt-20 md:pt-24">
        <MapView />
      </main>
    </div>
  );
};

export default MapPage;

