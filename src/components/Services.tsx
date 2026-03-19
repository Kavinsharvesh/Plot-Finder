import { useState, useRef } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import {
  Wallet, BarChart3, Scale, Building2,
  Camera, TrendingUp, Users, FileText,
  Target, Handshake, Award, LineChart,
  HardHat, MapPin, Shield, Megaphone,
  Sparkles
} from "lucide-react";

const servicesByTab = {
  "For Buyers / Owners": [
    {
      icon: Wallet,
      title: "Plot Loan",
      description: "Get financing options for your dream plot with competitive interest rates",
    },
    {
      icon: BarChart3,
      title: "Market Analysis",
      description: "Expert insights on plot values and investment potential in your area",
    },
    {
      icon: Scale,
      title: "Legal Services",
      description: "Complete documentation support and title verification services",
    },
    {
      icon: Building2,
      title: "Plot Verification",
      description: "Thorough land verification with on-ground survey and reports",
    },
  ],
  "For Sellers": [
    {
      icon: Camera,
      title: "Professional Listing",
      description: "High-quality photography and detailed property listings to attract buyers",
    },
    {
      icon: TrendingUp,
      title: "Price Optimization",
      description: "Data-driven pricing recommendations to maximize your plot's value",
    },
    {
      icon: Users,
      title: "Buyer Matching",
      description: "Connect with verified, genuine buyers actively looking for plots",
    },
    {
      icon: FileText,
      title: "Documentation Help",
      description: "Complete assistance with sale deed, encumbrance, and legal paperwork",
    },
  ],
  "For Agents": [
    {
      icon: Target,
      title: "Lead Generation",
      description: "Get qualified buyer and seller leads in your preferred locations",
    },
    {
      icon: Handshake,
      title: "Commission Protection",
      description: "Secure commission agreements and timely payment guarantees",
    },
    {
      icon: Award,
      title: "Agent Certification",
      description: "Get PlotsFinder certified to build trust and credibility with clients",
    },
    {
      icon: LineChart,
      title: "CRM Dashboard",
      description: "Manage your listings, leads, and deals with our powerful agent tools",
    },
  ],
  "For Builders": [
    {
      icon: HardHat,
      title: "Bulk Land Discovery",
      description: "Find large land parcels suitable for residential or commercial projects",
    },
    {
      icon: MapPin,
      title: "Location Intelligence",
      description: "Access development potential reports and zoning information",
    },
    {
      icon: Shield,
      title: "Due Diligence",
      description: "Comprehensive land title verification and legal clearance services",
    },
    {
      icon: Megaphone,
      title: "Project Marketing",
      description: "Promote your upcoming projects to our network of active buyers",
    },
  ],
};

const tabs = ["For Buyers / Owners", "For Sellers", "For Agents", "For Builders"];

const Services = () => {
  const [activeTab, setActiveTab] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  const currentServices = servicesByTab[tabs[activeTab] as keyof typeof servicesByTab];

  return (
    <section id="services" className="py-20 md:py-28 bg-white relative overflow-hidden">
      {/* Decorative */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-accent/3 blur-3xl" />
      <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-primary/3 blur-3xl" />

      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 relative">
        {/* Header */}
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <div className="tag-gold mb-4 mx-auto w-fit">
            <Sparkles className="w-3.5 h-3.5" />
            Our Services
          </div>
          <h2 className="section-title mb-4 text-foreground">Everything You Need at One Place</h2>
          <p className="section-subtitle mx-auto text-muted-foreground">
            From plot discovery to financing, we provide comprehensive solutions for all your land investment needs
          </p>
          <div className="section-divider mt-6" />
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-2 mb-14"
        >
          {tabs.map((tab, index) => (
            <button
              key={tab}
              onClick={() => setActiveTab(index)}
              className={`relative px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${activeTab === index
                  ? "bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-[#f4f4f4] text-slate-700 hover:bg-[#f4f4f4] hover:shadow-md border border-slate-200 hover:border-slate-200"
                }`}
            >
              {tab}
              {activeTab === index && (
                <motion.div
                  layoutId="activeServiceTab"
                  className="absolute inset-0 bg-amber-400 rounded-xl -z-10"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </motion.div>

        {/* Services Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {currentServices.map((service, index) => (
              <motion.div
                key={`${activeTab}-${service.title}`}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="service-card group bg-[#f4f4f4] border border-slate-200"
              >
                <div className="feature-icon mx-auto group-hover:scale-110 group-hover:shadow-gold transition-all duration-500">
                  <service.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-bold text-lg mb-3 text-foreground group-hover:text-accent transition-colors duration-300">{service.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{service.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default Services;


