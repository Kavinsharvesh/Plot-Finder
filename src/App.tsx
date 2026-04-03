import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import MapPage from "./pages/MapPage";
import BuyPage from "./pages/BuyPage";
import BuyWishlistPage from "./pages/BuyWishlistPage";
import SellPage from "./pages/SellPage";
import ServicesPage from "./pages/ServicesPage";
import ResourcesPage from "./pages/ResourcesPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import DataIntelligencePage from "./pages/DataIntelligence";
import LoginPage from "./pages/LoginPage";
import AdvertisePage from "./pages/AdvertisePage";
import NotFound from "./pages/NotFound";
import PlotDetailsPage from "./pages/PlotDetailsPage";
import ScrollToTop from "./components/ScrollToTop";
import DashboardPage from "./pages/DashboardPage";
import ComparePage from "./pages/ComparePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminReviewPage from "./pages/AdminReviewPage";
import AdminSellerApplicationsPage from "./pages/AdminSellerApplicationsPage";
import PricePredictionPage from "./pages/PricePredictionPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/buy" element={<BuyPage />} />
            <Route path="/buy/wishlist" element={<BuyWishlistPage />} />
            <Route path="/sell" element={<SellPage />} />
            <Route path="/services" element={<ServicesPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="/plot/:id" element={<PlotDetailsPage />} />
          <Route path="/data-intelligence" element={<DataIntelligencePage />} />
          <Route path="/DataIntelligence" element={<DataIntelligencePage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/plot/:plotId" element={<PlotDetailsPage />} />
          <Route path="/plots/:plotId" element={<PlotDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/advertise" element={<AdvertisePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/review" element={<AdminReviewPage />} />
            <Route path="/admin/sellers" element={<AdminSellerApplicationsPage />} />
            <Route path="/price-prediction" element={<PricePredictionPage />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
