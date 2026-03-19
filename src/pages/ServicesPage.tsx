import { motion } from "framer-motion";
import { FileCheck, Scale, Building, Landmark, Shield, Calculator, Users, Phone } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const services = [
  {
    icon: FileCheck,
    title: "Property Verification",
    description: "Complete verification of property documents, ownership history, and legal clearances.",
    features: ["Title Verification", "Encumbrance Check", "Survey Validation"],
  },
  {
    icon: Scale,
    title: "Legal Services",
    description: "Expert legal assistance for property transactions and documentation.",
    features: ["Sale Deed Preparation", "Agreement Drafting", "Dispute Resolution"],
  },
  {
    icon: Building,
    title: "Construction Loans",
    description: "Connect with leading banks for competitive construction loan rates.",
    features: ["Loan Comparison", "Pre-Approval", "Documentation Support"],
  },
  {
    icon: Landmark,
    title: "Registration Assistance",
    description: "End-to-end support for property registration at sub-registrar office.",
    features: ["Document Preparation", "Stamp Duty Calculation", "Registration Booking"],
  },
  {
    icon: Shield,
    title: "Title Insurance",
    description: "Protect your investment with comprehensive title insurance coverage.",
    features: ["Risk Assessment", "Policy Selection", "Claims Support"],
  },
  {
    icon: Calculator,
    title: "Valuation Services",
    description: "Professional property valuation by certified valuers.",
    features: ["Market Analysis", "Certified Reports", "Bank Valuation"],
  },
];

const ServicesPage = () => {
  return (
    <div className="min-h-screen bg-[#f4f4f4] text-foreground">
      <Header />
      
      {/* Hero Section */}
      <section className="pt-20 md:pt-24 pb-16 bg-primary">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Our <span className="text-accent">Services</span>
            </h1>
            <p className="text-white/80 text-lg">
              Comprehensive real estate services to make your property journey smooth and hassle-free
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-16 bg-[#f4f4f4]">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="h-full hover:shadow-xl transition-all duration-300 group border border-slate-200 bg-white hover:border-accent/40">
                  <CardHeader>
                    <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                      <service.icon className="w-7 h-7 text-accent" />
                    </div>
                    <CardTitle className="text-xl">{service.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">{service.description}</p>
                    <ul className="space-y-2">
                      {service.features.map((feature, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button className="w-full mt-6 bg-white text-primary font-semibold hover:bg-accent hover:text-primary border-0 transition-all duration-300 shadow-sm">
                      Learn More
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-primary rounded-3xl p-8 md:p-12 text-center"
          >
            <Users className="w-16 h-16 text-accent mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Need Custom Assistance?
            </h2>
            <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
              Our team of experts is ready to help you with personalized solutions for your property needs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button className="bg-white text-primary font-semibold hover:bg-accent hover:text-primary border-0 transition-all duration-300 text-lg px-8 py-6">
                <Phone className="w-5 h-5 mr-2" />
                Contact Us
              </Button>
              <Button className="bg-white text-primary font-semibold hover:bg-accent hover:text-primary border-0 transition-all duration-300 text-lg px-8 py-6">
                Schedule Consultation
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ServicesPage;




