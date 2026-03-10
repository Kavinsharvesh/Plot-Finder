import Header from "@/components/Header";
import MapView from "@/components/MapView";

const MapPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-16 md:pt-20">
        <MapView />
      </main>
    </div>
  );
};

export default MapPage;
