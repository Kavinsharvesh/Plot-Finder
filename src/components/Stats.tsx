import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { fetchPropertyStats } from "@/lib/api";

interface StatItemProps {
  value: number;
  suffix: string;
  label: string;
  delay: number;
}

const StatItem = ({ value, suffix, label, delay }: StatItemProps) => {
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
      className="text-center"
    >
      <div className="stat-number">
        {count.toLocaleString()}
        <span className="text-accent">{suffix}</span>
      </div>
      <p className="text-muted-foreground mt-2">{label}</p>
    </motion.div>
  );
};

const Stats = () => {
  const [stats, setStats] = useState([
    { value: 0, suffix: "+", label: "Properties Listed" },
    { value: 0, suffix: "+", label: "Active Listings" },
    { value: 0, suffix: "", label: "Cities Covered" },
    { value: 98, suffix: "%", label: "Customer Satisfaction" },
  ]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchPropertyStats();
        setStats([
          { value: data.totalListings || 0, suffix: "+", label: "Properties Listed" },
          { value: data.forSale || 0, suffix: "+", label: "Active Listings" },
          { value: data.citiesCovered || 0, suffix: "", label: "Cities Covered" },
          { value: 98, suffix: "%", label: "Customer Satisfaction" },
        ]);
      } catch {
        // Keep defaults if API unavailable
      }
    };
    load();
  }, []);

  return (
    <section className="py-16 bg-slate-50">
      <div className="container-custom">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <StatItem
              key={stat.label}
              value={stat.value}
              suffix={stat.suffix}
              label={stat.label}
              delay={index * 0.1}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stats;
