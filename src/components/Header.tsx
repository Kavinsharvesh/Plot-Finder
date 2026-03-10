import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, MapPin, ChevronRight, ChevronDown, LayoutDashboard, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearAuth, getStoredUser, isAdmin } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const location = useLocation();

  useEffect(() => {
    const syncUser = () => {
      const user = getStoredUser();
      setUserName(user?.name || null);
    };
    syncUser();
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navItems = [
    { label: "Buy", href: "/buy" },
    { label: "Map", href: "/map" },
    { label: "Recommendations", href: "/recommendations" },
    { label: "Sell", href: "/sell" },
    { label: "Services", href: "/services" },
    { label: "Resources", href: "/resources" },
  ];

  const isActive = (href: string) => location.pathname === href;
  const handleLogout = () => {
    clearAuth();
    setUserName(null);
  };

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled
          ? "bg-primary/98 backdrop-blur-xl shadow-2xl border-b border-white/5"
          : "bg-primary/90 backdrop-blur-md border-b border-white/10"
        }`}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 group">
              <motion.div
                whileHover={{ rotate: [0, -10, 10, 0], scale: 1.05 }}
                transition={{ duration: 0.5 }}
                className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-gold"
              >
                <MapPin className="w-5 h-5 text-primary" />
              </motion.div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-white group-hover:text-accent transition-colors duration-300">
                  PlotsFinder
                </span>
                <span className="text-[10px] text-white/40 font-medium tracking-widest uppercase -mt-0.5 hidden sm:block">
                  Premium Land Marketplace
                </span>
              </div>
            </Link>
            <div className="hidden lg:block w-40">
              <Select defaultValue="coimbatore">
                <SelectTrigger className="h-9 bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="chennai">Chennai</SelectItem>
                  <SelectItem value="coimbatore">Coimbatore</SelectItem>
                  <SelectItem value="madurai">Madurai</SelectItem>
                  <SelectItem value="trichy">Tiruchirappalli</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.1 }}
              >
                <Link
                  to={item.href}
                  className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${isActive(item.href)
                      ? "text-accent bg-accent/10"
                      : "text-white/80 hover:text-white hover:bg-white/5"
                    }`}
                >
                  {item.label}
                  {isActive(item.href) && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full"
                      style={{ background: "var(--gradient-gold)" }}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              </motion.div>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <Link to="/advertise">
              <Button
                variant="ghost"
                className="text-white/80 hover:text-white hover:bg-white/10 font-medium text-sm border border-accent/70"
              >
                Advertise
              </Button>
            </Link>
            <Button variant="ghost" className="text-accent hover:bg-accent/10 font-medium text-sm border border-accent/70">
              Data Intelligence
            </Button>
            <Link to="/sell">
              <Button className="bg-white/10 text-white hover:bg-white/20 border border-white/20 font-medium text-sm backdrop-blur-sm">
                Sell Plot
              </Button>
            </Link>
            {userName ? (
              <>
                <Link to="/dashboard">
                  <Button variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10 font-medium text-sm">
                    <LayoutDashboard className="w-4 h-4 mr-1" /> Dashboard
                  </Button>
                </Link>
                <Button
                  onClick={handleLogout}
                  className="bg-accent text-primary hover:bg-accent/90 font-semibold text-sm shadow-gold"
                >
                  Logout
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button className="bg-accent text-primary hover:bg-accent/90 font-semibold text-sm shadow-gold">
                  Login
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <motion.button
            className="lg:hidden p-2 text-white rounded-lg hover:bg-white/10 transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            whileTap={{ scale: 0.95 }}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </motion.button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden bg-primary/98 backdrop-blur-xl border-t border-white/5"
          >
            <div className="container-custom py-6 space-y-1">
              {navItems.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link
                    to={item.href}
                    className={`flex items-center justify-between py-3 px-4 rounded-xl font-medium transition-all duration-300 ${isActive(item.href)
                        ? "bg-accent/10 text-accent"
                        : "text-white/80 hover:text-white hover:bg-white/5"
                      }`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.label}
                    <ChevronRight className="w-4 h-4 opacity-40" />
                  </Link>
                </motion.div>
              ))}
              <div className="flex flex-col gap-2 pt-4 mt-4 border-t border-white/10">
                <Link to="/advertise" onClick={() => setIsMenuOpen(false)}>
                  <Button className="w-full bg-white/10 text-white border border-white/20 hover:bg-white/20 font-medium transition-all duration-300">
                    Advertise
                  </Button>
                </Link>
                <Link to="/sell" onClick={() => setIsMenuOpen(false)}>
                  <Button className="w-full bg-white text-primary font-semibold hover:bg-accent hover:text-primary transition-all duration-300">
                    Sell Plot
                  </Button>
                </Link>
                {userName ? (
                  <>
                    <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>
                      <Button className="w-full bg-white/10 text-white border border-white/20 hover:bg-white/20 font-medium">
                        <LayoutDashboard className="w-4 h-4 mr-2" /> My Dashboard
                      </Button>
                    </Link>
                    <Button
                      className="w-full bg-accent text-primary font-semibold hover:bg-accent/90 shadow-gold"
                      onClick={() => {
                        handleLogout();
                        setIsMenuOpen(false);
                      }}
                    >
                      Logout
                    </Button>
                  </>
                ) : (
                  <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                    <Button className="w-full bg-accent text-primary font-semibold hover:bg-accent/90 shadow-gold">
                      Login
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Header;
