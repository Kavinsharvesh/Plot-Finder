import { motion } from "framer-motion";
import { BookOpen, FileText, Calculator, Video, Download, ExternalLink, TrendingUp, HelpCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const guides = [
  { title: "Complete Guide to Buying Land in Tamil Nadu", category: "Buying Guide", readTime: "10 min read" },
  { title: "Understanding Property Registration Process", category: "Legal", readTime: "8 min read" },
  { title: "How to Verify Property Documents", category: "Verification", readTime: "12 min read" },
  { title: "Stamp Duty & Registration Charges in TN", category: "Legal", readTime: "5 min read" },
];

const tools = [
  { icon: Calculator, title: "EMI Calculator", description: "Calculate your monthly loan payments" },
  { icon: TrendingUp, title: "Price Trends", description: "View property price trends by district" },
  { icon: FileText, title: "Document Checklist", description: "Complete list of required documents" },
];

const faqs = [
  { question: "What documents are needed to buy a plot?", answer: "You need Encumbrance Certificate (EC), Title Deed, Patta, Chitta, and A-register extract for land purchase in Tamil Nadu." },
  { question: "How to check if a plot is approved?", answer: "Verify with the local planning authority (CMDA/DTCP) for layout approval and check for necessary NOCs from relevant departments." },
  { question: "What is the typical registration charge?", answer: "Registration charges are typically 4% of property value, plus stamp duty of 7% in Tamil Nadu." },
  { question: "How long does registration take?", answer: "Property registration is usually completed within 1-2 hours at the sub-registrar office if all documents are in order." },
];

const ResourcesPage = () => {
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
              Knowledge <span className="text-accent">Center</span>
            </h1>
            <p className="text-white/80 text-lg">
              Everything you need to know about buying, selling, and investing in property
            </p>
          </motion.div>
        </div>
      </section>

      {/* Tabs Section */}
      <section className="py-12 bg-[#f4f4f4]">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <Tabs defaultValue="guides" className="w-full">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-3 mb-12">
              <TabsTrigger value="guides" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Guides
              </TabsTrigger>
              <TabsTrigger value="tools" className="gap-2">
                <Calculator className="w-4 h-4" />
                Tools
              </TabsTrigger>
              <TabsTrigger value="faqs" className="gap-2">
                <HelpCircle className="w-4 h-4" />
                FAQs
              </TabsTrigger>
            </TabsList>

            {/* Guides Tab */}
            <TabsContent value="guides">
              <div className="grid md:grid-cols-2 gap-6">
                {guides.map((guide, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group bg-white border-slate-200">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <span className="inline-block px-3 py-1 bg-accent/10 text-accent text-sm rounded-full mb-3">
                              {guide.category}
                            </span>
                            <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors">
                              {guide.title}
                            </h3>
                            <p className="text-muted-foreground text-sm">{guide.readTime}</p>
                          </div>
                          <ExternalLink className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              <div className="text-center mt-8">
                <Button variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Download All Guides (PDF)
                </Button>
              </div>
            </TabsContent>

            {/* Tools Tab */}
            <TabsContent value="tools">
              <div className="grid md:grid-cols-3 gap-6">
                {tools.map((tool, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="text-center hover:shadow-xl transition-all duration-300 cursor-pointer group border border-slate-200 bg-white hover:border-accent/40">
                      <CardContent className="p-8">
                        <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-accent/20 transition-colors">
                          <tool.icon className="w-8 h-8 text-accent" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">{tool.title}</h3>
                        <p className="text-muted-foreground">{tool.description}</p>
                        <Button className="mt-4 btn-gold">Open Tool</Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </TabsContent>

            {/* FAQs Tab */}
            <TabsContent value="faqs">
              <div className="max-w-3xl mx-auto space-y-4">
                {faqs.map((faq, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-md transition-all duration-300 bg-white border-slate-200">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-bold mb-3 flex items-start gap-3">
                          <HelpCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                          {faq.question}
                        </h3>
                        <p className="text-muted-foreground pl-8">{faq.answer}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Video Section */}
      <section className="py-16 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold mb-4">Video Tutorials</h2>
            <p className="text-muted-foreground">Learn from our expert video guides</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((_, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="overflow-hidden group cursor-pointer bg-white border-slate-200">
                  <div className="relative h-48 bg-slate-100 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Video className="w-8 h-8 text-primary" />
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-bold">Property Buying Process Explained</h3>
                    <p className="text-sm text-muted-foreground">15:30</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ResourcesPage;




