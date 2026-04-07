import { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  FileText,
  Calculator,
  Download,
  ExternalLink,
  Link2,
  Copy,
  Play,
  TrendingUp,
  HelpCircle,
  Landmark,
  ShieldCheck,
  MapPinned,
  CircleHelp,
  BadgeAlert,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";

const guides = [
  {
    title: "Complete Guide to Buying Land in Tamil Nadu",
    category: "Buying Guide",
    readTime: "10 min read",
    description: "A practical step-by-step path from shortlisting a plot to registration day.",
    highlights: ["Budget planning", "Site visit checks", "Sale agreement and registration"],
  },
  {
    title: "Understanding Property Registration Process",
    category: "Legal",
    readTime: "8 min read",
    description: "Know what happens before, during, and after visiting the sub-registrar office.",
    highlights: ["Registration workflow", "Stamp duty and fees", "What to carry on the day"],
  },
  {
    title: "How to Verify Property Documents",
    category: "Verification",
    readTime: "12 min read",
    description: "Cross-check ownership, survey details, approvals, and encumbrance before payment.",
    highlights: ["Patta and Chitta", "EC and title chain", "Survey number matching"],
  },
  {
    title: "Stamp Duty & Registration Charges in TN",
    category: "Cost Planning",
    readTime: "5 min read",
    description: "Estimate your total purchase cost beyond the land price so there are no surprises.",
    highlights: ["Stamp duty", "Registration fee", "Budget buffer"],
  },
];

type UsefulLink = {
  label: string;
  href: string;
  description: string;
};

type UsefulLinkGuide = {
  title: string;
  subtitle: string;
  steps: string[];
  officialSite: string;
  quickLinks: UsefulLink[];
};

const usefulLinkGuides: Record<string, UsefulLinkGuide> = {
  "Complete Guide to Buying Land in Tamil Nadu": {
    title: "Land purchase guidance",
    subtitle: "Use the official Tamil Nadu land records portal to verify ownership before you pay any token advance.",
    steps: [
      "Click the button below to open Tamil Nadu Land Records portal",
      "Use the land records options to check Patta / Chitta and related extracts",
      "Enter District, Taluk, Village, Survey Number, and Sub Division Number",
      "Cross-check the owner name, extent, and survey details against seller documents",
      "Proceed only after the official record matches the property being sold",
    ],
    officialSite: "https://eservices.tn.gov.in/eservicesnew/index.html",
    quickLinks: [
      {
        label: "View Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/chitta.html?lan=en",
        description: "Open the official Patta / Chitta view page.",
      },
      {
        label: "Verify Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/verify_chitta.html?lan=en",
        description: "Check a web-issued Patta / Chitta copy.",
      },
      {
        label: "FMB Sketch",
        href: "https://eservices.tn.gov.in/eservicesnew/home/home.jsp",
        description: "Open the land records portal and select FMB Sketch.",
      },
    ],
  },
  "Understanding Property Registration Process": {
    title: "Property registration guidance",
    subtitle: "Use the official Tamil Nadu services to review registration and land record details before visiting the office.",
    steps: [
      "Click the button below to open Tamil Nadu government services",
      "Review the land record details and seller name before registration",
      "Confirm survey number, subdivision number, and extent from the portal",
      "Check the official registration resources before final document signing",
      "Proceed to the official department page only after the details are verified",
    ],
    officialSite: "https://eservices.tn.gov.in/eservicesnew/index.html",
    quickLinks: [
      {
        label: "Land Records Home",
        href: "https://eservices.tn.gov.in/eservicesnew/home/home.jsp",
        description: "Open the Tamil Nadu land records service menu.",
      },
      {
        label: "View Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/chitta.html?lan=en",
        description: "Review the property extract before registration.",
      },
      {
        label: "Verify Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/verify_chitta.html?lan=en",
        description: "Confirm a government-issued copy.",
      },
    ],
  },
  "How to Verify Property Documents": {
    title: "Property verification guidance",
    subtitle: "Use the official Tamil Nadu land records portal to confirm ownership, survey details, and extract status.",
    steps: [
      "Click the button below to open Tamil Nadu Land Records portal",
      "Select 'Verify Patta / Chitta'",
      "Enter District, Taluk, Village",
      "Enter Survey Number",
      "Click Submit to view ownership details",
    ],
    officialSite: "https://eservices.tn.gov.in/eservicesnew/index.html",
    quickLinks: [
      {
        label: "View Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/chitta.html?lan=en",
        description: "Open the official page to view Patta / Chitta.",
      },
      {
        label: "Verify Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/verify_chitta.html?lan=en",
        description: "Verify a web-issued Patta / Chitta extract.",
      },
      {
        label: "FMB Sketch",
        href: "https://eservices.tn.gov.in/eservicesnew/home/home.jsp",
        description: "Go to the portal and choose FMB Sketch from the menu.",
      },
    ],
  },
  "Stamp Duty & Registration Charges in TN": {
    title: "Registration cost guidance",
    subtitle: "Use the government portal to review land record details and registration references before estimating total cost.",
    steps: [
      "Click the button below to open Tamil Nadu government services",
      "Review the official land record and ownership details first",
      "Confirm the survey details that match the property you plan to buy",
      "Use the department pages to stay aligned with official registration steps",
      "Continue only after the property documents are cross-checked",
    ],
    officialSite: "https://eservices.tn.gov.in/eservicesnew/index.html",
    quickLinks: [
      {
        label: "Land Records Home",
        href: "https://eservices.tn.gov.in/eservicesnew/home/home.jsp",
        description: "Open the official land records service page.",
      },
      {
        label: "View Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/chitta.html?lan=en",
        description: "Check the property extract before cost planning.",
      },
      {
        label: "Verify Patta",
        href: "https://eservices.tn.gov.in/eservicesnew/land/verify_chitta.html?lan=en",
        description: "Confirm the government-issued extract.",
      },
    ],
  },
};

const tools = [
  {
    icon: Calculator,
    title: "Budget Planning Guide",
    description: "Use this before shortlisting plots to decide a safe budget range and registration buffer.",
    action: "Start Planning",
    href: "/buy",
    metadata: "Best for first-time buyers",
  },
  {
    icon: TrendingUp,
    title: "District Price Trends",
    description: "Explore district-wise pricing, comparisons, and market direction from the Data Intelligence page.",
    action: "Open Trends",
    href: "/data-intelligence",
    metadata: "Live market insights",
  },
  {
    icon: FileText,
    title: "Document Verification Checklist",
    description: "Use a simple checklist before token advance, agreement signing, and registration.",
    action: "Review Checklist",
    href: "/resources",
    metadata: "For buyer due diligence",
  },
];

const governmentResources = [
  {
    icon: Landmark,
    title: "Tamil Nadu Land Records e-Services",
    description:
      "Use the official Tamil Nadu land records portal to view Patta / Chitta, A-Register extract, FMB sketch, TSLR extract, and patta transfer status.",
    action: "Open Portal",
    href: "https://eservices.tn.gov.in/eservicesnew/home/home.jsp",
    officialLabel: "Government of Tamil Nadu",
  },
  {
    icon: ShieldCheck,
    title: "TNREGINET Encumbrance Certificate Guidance",
    description:
      "Use the Inspector General of Registration manual for online Encumbrance Certificate steps before paying money or registering a plot.",
    action: "Open EC Manual",
    href: "https://www.tnreginet.gov.in/portal/document/ec_portal.pdf",
    officialLabel: "Inspector General of Registration",
  },
  {
    icon: MapPinned,
    title: "Survey & Settlement Contact / Support",
    description:
      "The official land records portal provides department contact information and the Tamil Nadu helpline for land record service support.",
    action: "Open Contact Page",
    href: "https://eservices.tn.gov.in/eservicesnew/contactus.html",
    officialLabel: "Commissionerate of Survey and Settlement",
  },
  {
    icon: CircleHelp,
    title: "Tamil Nadu RTI Online",
    description:
      "If records are unclear or delayed, use the official RTI portal to seek information from Tamil Nadu departments and public authorities.",
    action: "Open RTI Portal",
    href: "https://rtionline.tn.gov.in/guidelines.php",
    officialLabel: "Government of Tamil Nadu",
  },
];

const governmentChecklist = [
  "Check Patta / Chitta and ownership details from the official land records e-service.",
  "Review the Encumbrance Certificate process and obtain the latest EC before proceeding.",
  "Match survey number, subdivision number, extent, and seller name across all documents.",
  "Verify whether the land is government / poramboke or private land using official records.",
  "Escalate unclear record issues through official support or RTI before making payment.",
];

const faqs = [
  {
    question: "What documents should I verify before paying token advance?",
    answer:
      "At minimum, verify the title deed, Encumbrance Certificate, Patta / Chitta, survey details, seller identity, and whether the layout or plot has the required approval status.",
  },
  {
    question: "How do I know whether a plot is DTCP Approved or CMDA Approved?",
    answer:
      "Do not rely only on brochure text. Ask for the approval number, cross-check it with the relevant planning authority, and match it with the survey number and layout copy shared by the seller.",
  },
  {
    question: "What extra costs should I plan beyond the plot price?",
    answer:
      "Buyers should budget for stamp duty, registration charges, legal verification, brokerage if any, document copy charges, and a safety buffer for boundary or access-related follow-up work.",
  },
  {
    question: "Should I trust Patta alone as proof of ownership?",
    answer:
      "No. Patta is important, but it should be checked along with the parent documents, sale deed chain, Encumbrance Certificate, survey records, and the seller's ability to legally transfer the property.",
  },
  {
    question: "When should I walk away from a plot deal?",
    answer:
      "Pause or walk away if survey details do not match, the seller avoids sharing documents, access road rights are unclear, approvals are inconsistent, or the land status cannot be confirmed through official records.",
  },
];

const resources = [
  {
    title: "Understanding Land / Plot Documents (Tamil)",
    description: "Learn Patta, Chitta, EC and land registration basics.",
    link: "https://www.youtube.com/results?search_query=land+documents+explained+tamil",
  },
  {
    title: "How to Buy Land Safely (Tamil)",
    description: "Legal checks, fraud prevention and approvals.",
    link: "https://www.youtube.com/results?search_query=how+to+buy+land+in+tamil",
  },
  {
    title: "Registration & Government Portal Usage (Tamil)",
    description: "TNREGINET, EC download, Patta transfer guide.",
    link: "https://www.youtube.com/results?search_query=tamil+nadu+land+registration+online+tutorial",
  },
  {
    title: "Real Estate Basics for Beginners (Tamil)",
    description: "DTCP Approved/CMDA Approved, pricing and property basics.",
    link: "https://www.youtube.com/results?search_query=real+estate+basics+tamil",
  },
  {
    title: "Using Property Websites (Tamil)",
    description: "How to search and use property platforms.",
    link: "https://www.youtube.com/results?search_query=property+search+website+tutorial+tamil",
  },
] as const;

const ResourcesPage = () => {
  const [usefulLinksOpen, setUsefulLinksOpen] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState<UsefulLinkGuide>(usefulLinkGuides[guides[0].title]);

  const handleOpenUsefulLinks = (guideTitle: string) => {
    setSelectedGuide(usefulLinkGuides[guideTitle] ?? usefulLinkGuides[guides[0].title]);
    setUsefulLinksOpen(true);
  };

  const openOfficialLink = (href: string) => {
    try {
      const opened = window.open(href, "_blank", "noopener,noreferrer");
      if (!opened) {
        toast.error("Government site may be slow. Please try again.");
      }
    } catch {
      toast.error("Government site may be slow. Please try again.");
    }
  };

  const copySteps = async () => {
    try {
      const content = [
        selectedGuide.title,
        "",
        ...selectedGuide.steps.map((step, index) => `Step ${index + 1}: ${step}`),
        "",
        `Official site: ${selectedGuide.officialSite}`,
      ].join("\n");
      await navigator.clipboard.writeText(content);
      toast.success("Steps copied");
    } catch {
      toast.error("Could not copy steps");
    }
  };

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

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="max-w-4xl mx-auto mt-8 rounded-3xl border border-white/10 bg-white/5 p-5 text-left text-white/80"
          >
            <div className="flex items-start gap-3">
              <BadgeAlert className="w-5 h-5 text-amber-300 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Government-authorised guidance added</p>
                <p className="mt-1 text-sm leading-6">
                  We have added official Tamil Nadu government portals for land records, EC guidance, department support,
                  and RTI escalation so buyers can cross-check records before payment or registration.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Tabs Section */}
      <section className="py-12 bg-[#f4f4f4]">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <Tabs defaultValue="guides" className="w-full">
            <TabsList className="grid w-full max-w-3xl mx-auto grid-cols-2 md:grid-cols-4 mb-12">
              <TabsTrigger value="guides" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Guides
              </TabsTrigger>
              <TabsTrigger value="government" className="gap-2">
                <Landmark className="w-4 h-4" />
                Government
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
              <div className="grid gap-4 md:grid-cols-3 mb-8">
                {[
                  "Read before site visits",
                  "Use official records for verification",
                  "Estimate the full buying cost early",
                ].map((point) => (
                  <div key={point} className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm font-medium text-slate-700 shadow-sm">
                    {point}
                  </div>
                ))}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {guides.map((guide, index) => (
                  <motion.div
                    key={guide.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-all duration-300 group bg-white border-slate-200 h-full">
                      <CardContent className="p-6">
                        <div className="flex h-full flex-col items-start justify-between gap-6">
                          <div className="flex-1">
                            <span className="inline-block px-3 py-1 bg-accent/10 text-accent text-sm rounded-full mb-3">
                              {guide.category}
                            </span>
                            <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors">
                              {guide.title}
                            </h3>
                            <p className="text-sm leading-6 text-muted-foreground">{guide.description}</p>
                            <div className="mt-4 space-y-2">
                              {guide.highlights.map((highlight) => (
                                <div key={highlight} className="text-sm text-slate-700">
                                  {highlight}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex w-full items-center justify-between">
                            <p className="text-muted-foreground text-sm">{guide.readTime}</p>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  className="gap-2"
                                  onClick={() => handleOpenUsefulLinks(guide.title)}
                                >
                                  Useful Links
                                  <Link2 className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>You will be redirected to official Tamil Nadu government website</TooltipContent>
                            </Tooltip>
                          </div>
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

            <TabsContent value="government">
              <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                <div className="grid gap-6">
                  {governmentResources.map((resource, index) => (
                    <motion.div
                      key={resource.title}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.08 }}
                    >
                      <Card className="border-slate-200 bg-white shadow-sm hover:shadow-lg transition-all duration-300">
                        <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                              <resource.icon className="w-6 h-6" />
                            </div>
                            <div className="flex-1">
                              <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                                {resource.officialLabel}
                              </span>
                              <h3 className="mt-3 text-xl font-bold text-slate-950">{resource.title}</h3>
                              <p className="mt-2 text-sm leading-6 text-muted-foreground">{resource.description}</p>
                              <Button className="mt-4 btn-gold gap-2" asChild>
                                <a href={resource.href} target="_blank" rel="noreferrer">
                                  {resource.action}
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                <div className="space-y-6">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <ShieldCheck className="w-5 h-5 text-accent" />
                        Use This Before You Pay
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {governmentChecklist.map((item) => (
                        <div key={item} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                          {item}
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <FileText className="w-5 h-5 text-accent" />
                        Official Notes
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm text-muted-foreground leading-6">
                      <p>
                        The Tamil Nadu land records e-service states that extract information is dynamically updated and
                        supports Patta / Chitta, A-Register, TSLR, FMB sketch, and patta transfer status.
                      </p>
                      <p>
                        The official portal also notes that FMB sketch copies can be downloaded free of cost, and patta
                        transfer applications can be filed through CSCs.
                      </p>
                      <p>
                        For unresolved information gaps, the Tamil Nadu RTI Online portal can be used to request information
                        from the relevant public authority.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Tools Tab */}
            <TabsContent value="tools">
              <div className="max-w-3xl mb-8">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500 mb-3">Decision Tools</p>
                <h2 className="text-3xl font-bold text-slate-950">Useful next steps for buyers and investors</h2>
                <p className="mt-3 text-muted-foreground leading-7">
                  These tools help users move from browsing to decision-making with pricing context, budget planning,
                  and document readiness.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {tools.map((tool, index) => (
                  <motion.div
                    key={tool.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-xl transition-all duration-300 group border border-slate-200 bg-white hover:border-accent/40 h-full">
                      <CardContent className="p-8 flex h-full flex-col">
                        <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                          <tool.icon className="w-8 h-8 text-accent" />
                        </div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{tool.metadata}</p>
                        <h3 className="text-xl font-bold mt-3 mb-2">{tool.title}</h3>
                        <p className="text-muted-foreground leading-6 flex-1">{tool.description}</p>
                        <Button className="mt-6 btn-gold" asChild>
                          <a href={tool.href}>{tool.action}</a>
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </TabsContent>

            {/* FAQs Tab */}
            <TabsContent value="faqs">
              <div className="max-w-4xl mx-auto mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Common Questions</p>
                <h2 className="mt-3 text-3xl font-bold text-slate-950">Straight answers for the risky parts of buying land</h2>
                <p className="mt-3 text-muted-foreground leading-7">
                  These answers focus on the decisions where buyers usually lose time, money, or confidence.
                </p>
              </div>

              <div className="max-w-4xl mx-auto space-y-4">
                {faqs.map((faq, index) => (
                  <motion.div
                    key={faq.question}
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
                        <p className="text-muted-foreground pl-8 leading-7">{faq.answer}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      <Dialog open={usefulLinksOpen} onOpenChange={setUsefulLinksOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Follow these steps</DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-6">
              {selectedGuide.subtitle}
            </DialogDescription>
          </DialogHeader>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Step-by-step guidance</p>
              <div className="mt-3 space-y-3">
                {selectedGuide.steps.map((step, index) => (
                  <div key={step} className="flex gap-3 rounded-xl bg-white px-3 py-3 text-sm leading-6 text-slate-700 shadow-sm">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent">
                      {index + 1}
                    </span>
                    <p>{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {selectedGuide.quickLinks.map((link) => (
                <Button
                  key={link.label}
                  variant="outline"
                  className="h-auto justify-start whitespace-normal rounded-2xl border-slate-200 p-4 text-left"
                  onClick={() => openOfficialLink(link.href)}
                >
                  <div className="flex w-full items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                      <ExternalLink className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{link.label}</div>
                      <div className="mt-1 text-xs leading-5 text-muted-foreground">{link.description}</div>
                    </div>
                  </div>
                </Button>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" className="gap-2" onClick={copySteps}>
                <Copy className="h-4 w-4" />
                Copy Steps
              </Button>
              <Button className="btn-gold gap-2" onClick={() => openOfficialLink(selectedGuide.officialSite)}>
                Go to Official Site
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        </DialogContent>
      </Dialog>

      {/* Video Section */}
      <section className="py-16 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold mb-4">Tamil Video Guides for Plot Buyers</h2>
            <p className="text-muted-foreground">Watch and understand before taking decisions</p>
          </motion.div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {resources.map((resource, index) => (
              <motion.div
                key={resource.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <a href={resource.link} target="_blank" rel="noreferrer" className="group block h-full">
                  <Card className="overflow-hidden border-slate-200 bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl h-full">
                    <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950">
                      <img
                        src={`https://via.placeholder.com/800x500/0f172a/fbbf24?text=${encodeURIComponent(resource.title)}`}
                        alt={resource.title}
                        className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-110">
                          <Play className="h-8 w-8 fill-current text-white" />
                        </div>
                      </div>
                      <div className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        YouTube Search
                      </div>
                    </div>
                    <CardContent className="p-5">
                      <h3 className="text-lg font-bold text-slate-950 group-hover:text-accent transition-colors">
                        {resource.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{resource.description}</p>
                      <p className="mt-4 text-sm font-semibold text-accent">Open YouTube results</p>
                    </CardContent>
                  </Card>
                </a>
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


