import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import MapPage from "./pages/MapPage";
import BuyPage from "./pages/BuyPage";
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
import AdminReviewPage from "./pages/AdminReviewPage";
import DashboardPage from "./pages/DashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminSellerApplicationsPage from "./pages/AdminSellerApplicationsPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/buy" element={<BuyPage />} />
          <Route path="/sell" element={<SellPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="/DataIntelligence" element={<DataIntelligencePage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/plots/:plotId" element={<PlotDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/advertise" element={<AdvertisePage />} />
          <Route path="/admin/review" element={<AdminReviewPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/sellers" element={<AdminSellerApplicationsPage />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
