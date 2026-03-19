import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { TrendingUp, Home, MapPin, Heart } from "lucide-react";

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
  const [stats, setStats] = useState([
    { value: 0, suffix: "+", label: "Properties Listed" },
    { value: 0, suffix: "+", label: "Active Listings" },
    { value: 0, suffix: "", label: "Districts Covered" },
    { value: 98, suffix: "%", label: "Customer Satisfaction" },
  ]);

  const icons = [
    <Home className="w-5 h-5 text-primary" />,
    <TrendingUp className="w-5 h-5 text-primary" />,
    <MapPin className="w-5 h-5 text-primary" />,
    <Heart className="w-5 h-5 text-primary" />,
  ];

  useEffect(() => {
    const loadStats = async () => {
      try {
        // Try to fetch real stats from the API
        const res = await fetch('/api/listings/stats');
        if (res.ok) {
          const data = await res.json();
          setStats([
            { value: data.total || 0, suffix: "+", label: "Plots Listed" },
            { value: data.approved || 0, suffix: "+", label: "Active Listings" },
            { value: data.districts || 0, suffix: "", label: "Districts Covered" },
            { value: 98, suffix: "%", label: "Buyer Satisfaction" },
          ]);
          return;
        }
      } catch (err) {
        // API not available, fall back to properties endpoint
      }

      try {
        // Fallback: fetch from properties stats
        const res = await fetch('/api/properties/stats');
        if (res.ok) {
          const data = await res.json();
          setStats([
            { value: data.total || data.count || 0, suffix: "+", label: "Properties Listed" },
            { value: data.active || data.total || 0, suffix: "+", label: "Active Listings" },
            { value: data.cities || data.districts || 38, suffix: "", label: "Districts Covered" },
            { value: 98, suffix: "%", label: "Buyer Satisfaction" },
          ]);
          return;
        }
      } catch (err) {
        // Use sensible defaults
      }

      // Final fallback values
      setStats([
        { value: 500, suffix: "+", label: "Plots Listed" },
        { value: 350, suffix: "+", label: "Active Listings" },
        { value: 38, suffix: "", label: "Districts Covered" },
        { value: 98, suffix: "%", label: "Buyer Satisfaction" },
      ]);
    };

    loadStats();
  }, []);

  return (
    <section className="py-16 md:py-20 bg-gradient-to-b from-slate-50 to-white relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-accent/3 blur-3xl" />

      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 relative">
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

