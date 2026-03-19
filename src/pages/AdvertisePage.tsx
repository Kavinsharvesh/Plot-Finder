import { motion } from "framer-motion";
import { Megaphone, Target, BarChart3, Users, Star, CheckCircle, ArrowRight, Zap } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const plans = [
  {
    name: "Basic",
    price: "Rs 2,999",
    period: "/month",
    description: "Perfect for individual sellers",
    features: ["5 Property Listings", "Basic Analytics", "Email Support", "30 Days Visibility"],
    popular: false,
  },
  {
    name: "Professional",
    price: "Rs 7,999",
    period: "/month",
    description: "Best for real estate agents",
    features: ["25 Property Listings", "Advanced Analytics", "Priority Support", "Featured Listings", "Social Media Promotion", "90 Days Visibility"],
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Rs 19,999",
    period: "/month",
    description: "For builders & developers",
    features: ["Unlimited Listings", "Custom Dashboard", "Dedicated Manager", "Homepage Banner", "Lead Management", "365 Days Visibility"],
    popular: false,
  },
];

const benefits = [
  { icon: Target, title: "Targeted Reach", description: "Connect with genuine buyers actively searching for properties in Tamil Nadu" },
  { icon: BarChart3, title: "Performance Tracking", description: "Real-time analytics to monitor views, inquiries, and engagement" },
  { icon: Users, title: "Large Audience", description: "Access to 100,000+ monthly active users looking for plots" },
  { icon: Zap, title: "Quick Results", description: "Average property gets 50+ inquiries within the first week" },
];

const AdvertisePage = () => {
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
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/20 text-accent text-sm mb-6">
              <Megaphone className="w-4 h-4" />
              Grow Your Business
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Advertise on <span className="text-accent">PlotsFinder</span>
            </h1>
            <p className="text-white/80 text-lg mb-8">
              Reach thousands of potential buyers and sell your properties faster with our premium advertising solutions
            </p>
            <Button className="btn-gold text-lg px-8 py-6">
              Get Started
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-[#f4f4f4]">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold mb-4">Why Advertise With Us?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Join hundreds of successful sellers who have found buyers through our platform
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="text-center h-full hover:shadow-lg transition-all duration-300 bg-white border-slate-200">
                  <CardContent className="pt-8 pb-6">
                    <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                      <benefit.icon className="w-7 h-7 text-accent" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{benefit.title}</h3>
                    <p className="text-muted-foreground text-sm">{benefit.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-16 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold mb-4">Choose Your Plan</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Flexible pricing options to suit your advertising needs
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plans.map((plan, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`h-full relative bg-[#f4f4f4] border-slate-200 ${plan.popular ? "border-2 border-accent shadow-xl" : ""}`}>
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-accent text-primary text-sm font-bold rounded-full flex items-center gap-1">
                      <Star className="w-4 h-4" />
                      Most Popular
                    </div>
                  )}
                  <CardHeader className="text-center pt-8">
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <p className="text-muted-foreground text-sm">{plan.description}</p>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">{plan.price}</span>
                      <span className="text-muted-foreground">{plan.period}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 mb-8">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button className={`w-full ${plan.popular ? "btn-gold" : ""}`} variant={plan.popular ? "default" : "outline"}>
                      Choose Plan
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-primary rounded-3xl p-8 md:p-12 text-center"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Boost Your Sales?
            </h2>
            <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
              Start advertising today and connect with thousands of potential buyers
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button className="btn-gold text-lg px-8 py-6">
                Start Advertising
              </Button>
              <Button variant="outline" className="text-lg px-8 py-6 border-white text-white hover:bg-white hover:text-primary">
                Contact Sales
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdvertisePage;




