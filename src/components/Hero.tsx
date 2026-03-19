import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, MapPin, Mic, Target, ChevronDown, Loader2, MicOff, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import heroBg from "@/assets/hero-bg.jpg";

const Hero = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("Chennai");
  const [isLocating, setIsLocating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [budgetRange, setBudgetRange] = useState([10, 100]); // In Lakhs
  const [plotSize, setPlotSize] = useState<string>("");
  const [plotType, setPlotType] = useState<string>("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const navigate = useNavigate();

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    params.set("district", selectedCity);
    params.set("min", String(budgetRange[0]));
    params.set("max", String(budgetRange[1]));
    if (plotType && plotType !== "mixed") params.set("type", plotType);
    navigate(`/buy?${params.toString()}`);
  };

  // Geolocation handler
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          // Reverse geocoding using OpenStreetMap Nominatim API
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
          );
          const data = await response.json();

          // Extract city/town/village name
          const locationName =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.county ||
            data.address?.state_district ||
            "Unknown Location";

          setSearchQuery(locationName);
          toast.success(`Location found: ${locationName}`);
        } catch (error) {
          toast.error("Failed to get location name");
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error("Location permission denied");
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error("Location information unavailable");
            break;
          case error.TIMEOUT:
            toast.error("Location request timed out");
            break;
          default:
            toast.error("An unknown error occurred");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Speech Recognition handler
  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("Speech recognition is not supported by your browser");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-IN"; // Indian English

    recognition.onstart = () => {
      setIsListening(true);
      toast.info("Listening... Speak now");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchQuery(transcript);
      toast.success(`Recognized: "${transcript}"`);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === "no-speech") {
        toast.error("No speech detected. Please try again.");
      } else if (event.error === "not-allowed") {
        toast.error("Microphone permission denied");
      } else {
        toast.error(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const districts = [
    { value: "Ariyalur", label: "Ariyalur" },
    { value: "Chengalpattu", label: "Chengalpattu" },
    { value: "Chennai", label: "Chennai" },
    { value: "Coimbatore", label: "Coimbatore" },
    { value: "Cuddalore", label: "Cuddalore" },
    { value: "Dharmapuri", label: "Dharmapuri" },
    { value: "Dindigul", label: "Dindigul" },
    { value: "Erode", label: "Erode" },
    { value: "Kallakurichi", label: "Kallakurichi" },
    { value: "Kanchipuram", label: "Kanchipuram" },
    { value: "Kanniyakumari", label: "Kanniyakumari" },
    { value: "Karur", label: "Karur" },
    { value: "Krishnagiri", label: "Krishnagiri" },
    { value: "Madurai", label: "Madurai" },
    { value: "Mayiladuthurai", label: "Mayiladuthurai" },
    { value: "Nagapattinam", label: "Nagapattinam" },
    { value: "Namakkal", label: "Namakkal" },
    { value: "Nilgiris", label: "Nilgiris" },
    { value: "Perambalur", label: "Perambalur" },
    { value: "Pudukkottai", label: "Pudukkottai" },
    { value: "Ramanathapuram", label: "Ramanathapuram" },
    { value: "Ranipet", label: "Ranipet" },
    { value: "Salem", label: "Salem" },
    { value: "Sivagangai", label: "Sivagangai" },
    { value: "Tenkasi", label: "Tenkasi" },
    { value: "Thanjavur", label: "Thanjavur" },
    { value: "Theni", label: "Theni" },
    { value: "Thoothukudi", label: "Thoothukudi" },
    { value: "Tiruchirappalli", label: "Tiruchirappalli" },
    { value: "Tirunelveli", label: "Tirunelveli" },
    { value: "Tirupathur", label: "Tirupathur" },
    { value: "Tiruppur", label: "Tiruppur" },
    { value: "Tiruvallur", label: "Tiruvallur" },
    { value: "Tiruvannamalai", label: "Tiruvannamalai" },
    { value: "Tiruvarur", label: "Tiruvarur" },
    { value: "Vellore", label: "Vellore" },
    { value: "Viluppuram", label: "Viluppuram" },
    { value: "Virudhunagar", label: "Virudhunagar" },
  ];

  const plotSizeOptions = [
    { value: "500-1000", label: "500 - 1,000 sq.ft" },
    { value: "1000-2000", label: "1,000 - 2,000 sq.ft" },
    { value: "2000-5000", label: "2,000 - 5,000 sq.ft" },
    { value: "5000-10000", label: "5,000 - 10,000 sq.ft" },
    { value: "10000+", label: "10,000+ sq.ft" },
    { value: "1acre", label: "1 Acre" },
    { value: "2acre+", label: "2+ Acres" },
  ];

  const plotTypeOptions = [
    { value: "residential", label: "Residential" },
    { value: "commercial", label: "Commercial" },
    { value: "agricultural", label: "Agricultural" },
    { value: "industrial", label: "Industrial" },
    { value: "mixed", label: "Mixed Use" },
  ];

  return (
    <section className="relative min-h-[90vh] flex items-center pt-20 overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <motion.img
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 10, ease: "easeOut" }}
          src={heroBg}
          alt="Premium Plots in Tamil Nadu"
          className="w-full h-full object-cover"
        />
        {/* Multi-layer gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/50 via-transparent to-primary/30" />
      </div>

      {/* Decorative Grid Pattern */}
      <div
        className="absolute inset-0 z-[1] opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Floating Decorative Elements */}
      <motion.div
        animate={{ y: [0, -20, 0], rotate: [0, 5, 0] }}
        transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        className="absolute top-32 right-10 w-32 h-32 rounded-full bg-accent/5 blur-2xl hidden lg:block"
      />
      <motion.div
        animate={{ y: [0, 15, 0], rotate: [0, -3, 0] }}
        transition={{ repeat: Infinity, duration: 8, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-40 right-1/4 w-48 h-48 rounded-full bg-accent/10 blur-3xl hidden lg:block"
      />

      {/* Content */}
      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 relative z-10">
        <div className="max-w-3xl">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="floating-badge mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            <span>Tamil Nadu's Premier Plot Marketplace</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-7xl font-extrabold text-white mb-6 leading-[1.1] tracking-tight"
          >
            Plot & Land Made{" "}
            <span className="text-gradient">Real Easy</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-white/80 mb-12 max-w-xl leading-relaxed"
          >
            We've got you covered! From finding the perfect plot to{" "}
            <span className="text-accent font-semibold">Financing</span>
          </motion.p>

          {/* Search Tab */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mb-0"
          >
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-t-xl bg-white/15 backdrop-blur-md border border-white/20 border-b-0 text-white font-medium text-sm">
              <MapPin className="w-4 h-4 text-accent" />
              Plot & Land
            </div>
          </motion.div>

          {/* Search Box */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="search-container-glass rounded-tl-none"
          >
            <div className="flex flex-col md:flex-row gap-3">
              {/* District Select */}
              <Select value={selectedCity} onValueChange={setSelectedCity}>
                <SelectTrigger className="w-full md:w-48 bg-slate-50/80 border-0 focus:ring-2 focus:ring-accent rounded-lg">
                  <SelectValue placeholder="Select District" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {districts.map((district) => (
                    <SelectItem key={district.value} value={district.value}>
                      {district.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Search Input */}
              <div className="flex-1 flex items-center gap-2 bg-white border border-slate-200/80 rounded-lg px-4 transition-all duration-300 focus-within:border-accent/50 focus-within:shadow-[0_0_0_3px_hsl(43_96%_56%/0.1)]">
                <Search className="w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by Project, Locality or Builder"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="border-0 focus-visible:ring-0 px-0"
                />
                <div className="flex items-center gap-1">
                  <button
                    onClick={handleGetLocation}
                    disabled={isLocating}
                    className={`p-2 rounded-full transition-all duration-300 ${isLocating
                        ? "bg-accent/20 cursor-wait"
                        : "bg-slate-100 hover:bg-accent/10 hover:text-accent"
                      }`}
                    title="Get current location"
                  >
                    {isLocating ? (
                      <Loader2 className="w-4 h-4 text-accent animate-spin" />
                    ) : (
                      <Target className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  <button
                    onClick={handleVoiceSearch}
                    className={`p-2 rounded-full transition-all duration-300 ${isListening
                        ? "bg-red-100 hover:bg-red-200 animate-pulse"
                        : "bg-slate-100 hover:bg-accent/10 hover:text-accent"
                      }`}
                    title={isListening ? "Stop listening" : "Voice search"}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4 text-red-500" />
                    ) : (
                      <Mic className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                </div>
              </div>

              {/* Search Button */}
              <Button onClick={handleSearch} className="btn-gold whitespace-nowrap rounded-lg">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mt-4">
              {/* Budget Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-1.5 px-4 py-2 bg-slate-50/80 border border-slate-200/80 rounded-lg text-sm font-medium text-slate-600 hover:bg-accent/5 hover:border-accent/30 hover:text-accent transition-all duration-300">
                    Budget {budgetRange[0] !== 10 || budgetRange[1] !== 100 ? `₹${budgetRange[0]}L - ₹${budgetRange[1]}L` : ""}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4" align="start">
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm">Budget Range (in Lakhs)</h4>
                    <Slider
                      value={budgetRange}
                      onValueChange={setBudgetRange}
                      min={5}
                      max={500}
                      step={5}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>₹{budgetRange[0]} Lakhs</span>
                      <span>₹{budgetRange[1]} Lakhs</span>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setBudgetRange([10, 100])}
                      >
                        Reset
                      </Button>
                      <Button size="sm" className="flex-1 btn-gold">
                        Apply
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Plot Size Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-1.5 px-4 py-2 bg-slate-50/80 border border-slate-200/80 rounded-lg text-sm font-medium text-slate-600 hover:bg-accent/5 hover:border-accent/30 hover:text-accent transition-all duration-300">
                    Plot Size {plotSize ? plotSizeOptions.find(o => o.value === plotSize)?.label : ""}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-4" align="start" side="bottom">
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm">Select Plot Size</h4>
                    <RadioGroup value={plotSize} onValueChange={setPlotSize}>
                      {plotSizeOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <RadioGroupItem value={option.value} id={`size-${option.value}`} />
                          <Label htmlFor={`size-${option.value}`} className="text-sm cursor-pointer">
                            {option.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setPlotSize("")}
                      >
                        Clear
                      </Button>
                      <Button size="sm" className="flex-1 btn-gold">
                        Apply
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Plot Type Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-1.5 px-4 py-2 bg-slate-50/80 border border-slate-200/80 rounded-lg text-sm font-medium text-slate-600 hover:bg-accent/5 hover:border-accent/30 hover:text-accent transition-all duration-300">
                    Plot Type {plotType ? plotTypeOptions.find(o => o.value === plotType)?.label : ""}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-4" align="start">
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm">Select Plot Type</h4>
                    <RadioGroup value={plotType} onValueChange={setPlotType}>
                      {plotTypeOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <RadioGroupItem value={option.value} id={`type-${option.value}`} />
                          <Label htmlFor={`type-${option.value}`} className="text-sm cursor-pointer">
                            {option.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setPlotType("")}
                      >
                        Clear
                      </Button>
                      <Button size="sm" className="flex-1 btn-gold">
                        Apply
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </motion.div>

          {/* Quick Stats Row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="flex flex-wrap gap-6 mt-8"
          >
            {[
              { value: "10K+", label: "Properties" },
              { value: "38", label: "Districts" },
              { value: "98%", label: "Satisfaction" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xl font-bold text-accent">{item.value}</span>
                <span className="text-white/50 text-sm">{item.label}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2"
        >
          <div className="w-1.5 h-3 bg-accent/60 rounded-full" />
        </motion.div>
      </motion.div>
    </section>
  );
};

export default Hero;

