import { MapPin, Mail, Phone, Facebook, Twitter, Instagram, Linkedin, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    about: [
      { label: "About Us", href: "#" },
      { label: "Our Team", href: "#" },
      { label: "Careers", href: "#" },
      { label: "Contact", href: "#" },
    ],
    buyers: [
      { label: "Browse Plots", href: "/buy" },
      { label: "Search by Location", href: "/buy" },
      { label: "Investment Guide", href: "#" },
      { label: "Legal Assistance", href: "#services" },
    ],
    sellers: [
      { label: "Post Your Plot", href: "#" },
      { label: "Pricing Plans", href: "#" },
      { label: "Seller Guide", href: "#" },
      { label: "Advertise", href: "#" },
    ],
    resources: [
      { label: "Blog", href: "#" },
      { label: "FAQs", href: "#" },
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
    ],
  };

  const socialLinks = [
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Instagram, href: "#", label: "Instagram" },
    { icon: Linkedin, href: "#", label: "LinkedIn" },
  ];

  return (
    <footer id="footer" className="relative bg-primary text-white overflow-hidden">
      {/* Decorative top gradient line */}
      <div className="h-1 w-full" style={{ background: "var(--gradient-gold)" }} />

      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-accent/3 blur-3xl" />
      <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-white/2 blur-3xl" />

      {/* Newsletter CTA */}
      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-16 pb-12 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 mb-16"
        >
          <div>
            <h3 className="text-xl md:text-2xl font-bold mb-2">Ready to find your perfect plot?</h3>
            <p className="text-white/60 text-sm">Get exclusive property alerts and market insights delivered to your inbox.</p>
          </div>
          <Link to="/buy">
            <button className="btn-gold px-8 py-3 rounded-xl font-semibold inline-flex items-center gap-2 whitespace-nowrap">
              Explore Properties
              <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-3 mb-6 group">
              <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-gold transition-transform duration-300 group-hover:scale-110">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xl font-bold group-hover:text-accent transition-colors duration-300">PlotsFinder</span>
            </Link>
            <p className="text-white/50 mb-6 text-sm leading-relaxed">
              Tamil Nadu's most trusted platform for plot buying and selling. Making land investment simple and secure.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-accent hover:text-primary hover:border-accent transition-all duration-300 hover:scale-110"
                >
                  <social.icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-white/80 mb-5">About PlotsFinder</h4>
            <ul className="space-y-3">
              {footerLinks.about.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 hover:text-accent transition-colors duration-300 text-sm flex items-center gap-1 group"
                  >
                    <span className="w-0 group-hover:w-2 h-px bg-accent transition-all duration-300" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-white/80 mb-5">For Buyers</h4>
            <ul className="space-y-3">
              {footerLinks.buyers.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-white/50 hover:text-accent transition-colors duration-300 text-sm flex items-center gap-1 group"
                  >
                    <span className="w-0 group-hover:w-2 h-px bg-accent transition-all duration-300" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-white/80 mb-5">For Sellers</h4>
            <ul className="space-y-3">
              {footerLinks.sellers.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 hover:text-accent transition-colors duration-300 text-sm flex items-center gap-1 group"
                  >
                    <span className="w-0 group-hover:w-2 h-px bg-accent transition-all duration-300" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-white/80 mb-5">Resources</h4>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/50 hover:text-accent transition-colors duration-300 text-sm flex items-center gap-1 group"
                  >
                    <span className="w-0 group-hover:w-2 h-px bg-accent transition-all duration-300" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div className="border-t border-white/5">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-8">
          <div className="flex flex-wrap justify-center gap-8 text-white/40">
            <a href="mailto:info@plotsfinder.com" className="flex items-center gap-2 hover:text-accent transition-colors duration-300 text-sm">
              <Mail className="w-4 h-4" />
              info@plotsfinder.com
            </a>
            <a href="tel:+919876543210" className="flex items-center gap-2 hover:text-accent transition-colors duration-300 text-sm">
              <Phone className="w-4 h-4" />
              +91 98765 43210
            </a>
            <span className="flex items-center gap-2 text-sm">
              <MapPin className="w-4 h-4" />
              Chennai, Tamil Nadu, India
            </span>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/5">
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-6 text-center text-white/30 text-sm">
          <p>© {currentYear} PlotsFinder. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

