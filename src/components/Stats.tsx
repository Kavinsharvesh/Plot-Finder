import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { TrendingUp, Home, MapPin, Heart } from "lucide-react";
import { tnSamplePlots } from "@/data/tnMarketplace";

interface StatItemProps {
  value: number;
  suffix: string;
  label: string;
  delay: number;
  icon: React.ReactNode;
}

const StatItem = ({ value, suffix, label, delay, icon }: StatItemProps) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  useEffect(() => {
    if (isInView) {
      const duration = 2000;
      const steps = 60;
      const increment = value / steps;
      let current = 0;
      const timer = setInterval(() => {
        current += increment;
        if (current >= value) {
          setCount(value);
          clearInterval(timer);
        } else {
          setCount(Math.floor(current));
        }
      }, duration / steps);
      return () => clearInterval(timer);
    }
  }, [isInView, value]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay }}
      className="relative group"
    >
      <div className="bg-white rounded-2xl p-6 md:p-8 text-center transition-all duration-500 border border-slate-200 hover:border-accent/30 hover:shadow-xl">
        {/* Icon */}
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 transition-all duration-500 group-hover:scale-110"
          style={{ background: "var(--gradient-gold)" }}
        >
          {icon}
        </div>

        {/* Number */}
        <div className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight mb-1">
          {count.toLocaleString()}
          <span className="text-accent">{suffix}</span>
        </div>

        {/* Label */}
        <p className="text-muted-foreground text-sm font-medium">{label}</p>

        {/* Bottom accent bar on hover */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-1 rounded-full transition-all duration-500 group-hover:w-16"
          style={{ background: "var(--gradient-gold)" }}
        />
      </div>
    </motion.div>
  );
};

const Stats = () => {
  const totalListings = tnSamplePlots.length;
  const activeListings = tnSamplePlots.filter((item) => item.status === "active").length;
  const districtsCovered = new Set(tnSamplePlots.map((item) => item.district)).size;

  const [stats, setStats] = useState([
    { value: 0, suffix: "+", label: "Properties Listed" },
    { value: 0, suffix: "+", label: "Active Listings" },
    { value: 0, suffix: "", label: "Cities Covered" },
    { value: 98, suffix: "%", label: "Customer Satisfaction" },
  ]);

  const icons = [
    <Home className="w-5 h-5 text-primary" />,
    <TrendingUp className="w-5 h-5 text-primary" />,
    <MapPin className="w-5 h-5 text-primary" />,
    <Heart className="w-5 h-5 text-primary" />,
  ];

  useEffect(() => {
    setStats([
      { value: totalListings, suffix: "+", label: "Plots Listed" },
      { value: activeListings, suffix: "+", label: "Active Listings" },
      { value: districtsCovered, suffix: "", label: "Districts Covered" },
      { value: 98, suffix: "%", label: "Buyer Satisfaction" },
    ]);
  }, [activeListings, districtsCovered, totalListings]);

  return (
    <section className="py-16 md:py-20 bg-gradient-to-b from-slate-50 to-white relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-accent/3 blur-3xl" />

      <div className="container-custom relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {stats.map((stat, index) => (
            <StatItem
              key={stat.label}
              value={stat.value}
              suffix={stat.suffix}
              label={stat.label}
              delay={index * 0.1}
              icon={icons[index]}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stats;

