import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Stats from "@/components/Stats";
import FeaturedPlots from "@/components/FeaturedPlots";
import DataIntelligencePreview from "@/components/DataIntelligencePreview";
import Services from "@/components/Services";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-[#f4f4f4]">
      <Header />
      <main>
        <Hero />
        <Stats />
        <FeaturedPlots />
        <DataIntelligencePreview />
        <Services />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
