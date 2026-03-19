import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, MapPin, ChevronRight, LayoutDashboard, User, ShoppingCart, Tag, Map, Sparkles, Briefcase, BookOpen, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearAuth, getStoredUser, isAdmin, loginUser } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const adminUser = isAdmin();
  const ADMIN_EMAIL = "bommu2711raj@gmail.com";
  const ADMIN_PASSWORD = "bommuraj2006";

  useEffect(() => {
    const syncUser = () => {
      const user = getStoredUser();
      setUserName(user?.name || null);
    };
    syncUser();
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  const navItems = [
    { label: "Buy", href: "/buy", icon: ShoppingCart },
    { label: "Sell", href: "/sell", icon: Tag },
    { label: "Map", href: "/map", icon: Map },
    { label: "Recommendations", href: "/recommendations", icon: Sparkles },
    { label: "Services", href: "/services", icon: Briefcase },
    { label: "Resources", href: "/resources", icon: BookOpen },
    { label: "Data Intelligence", href: "/data-intelligence", icon: BarChart3 },
  ].filter((item) => !(adminUser && (item.href === "/buy" || item.href === "/sell")));

  const isActive = (href: string) => location.pathname === href;
  const handleLogout = () => {
    clearAuth();
    setUserName(null);
  };

  const handleAdminAccess = async (e: React.FormEvent) => {
    e.preventDefault();

    if (adminEmail.trim().toLowerCase() !== ADMIN_EMAIL || adminPassword !== ADMIN_PASSWORD) {
      toast.error("Invalid admin credentials");
      return;
    }

    setAdminLoading(true);
    try {
      const result = await loginUser({ email: adminEmail.trim(), password: adminPassword });
      if (result?.role !== "admin" && !isAdmin()) {
        toast.error("This account is not an admin");
        return;
      }
      setUserName(result?.name || "Admin");
      setAdminModalOpen(false);
      setAdminEmail("");
      setAdminPassword("");
      navigate("/admin");
      toast.success("Admin access granted");
    } catch (error: any) {
      toast.error(error?.message || "Admin login failed");
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <>
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 shadow-[0_2px_6px_rgba(0,0,0,0.3)] transition-all duration-500"
      >
        <div className="w-full bg-gradient-to-r from-[#0f172a] via-[#0b1a33] to-[#020617]">
          <div className="max-w-[1600px] mx-auto px-5 md:px-8 lg:px-12 flex items-center h-[72px]">
            <div className="flex items-center gap-3 shrink-0">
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
              <div className="hidden 2xl:block w-40">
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

            <div className="flex-1 flex justify-center">
              <nav className="hidden xl:flex items-center gap-4 lg:gap-6">
                {navItems.map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + index * 0.1 }}
                  >
                    <Link
                      to={item.href}
                      className={`px-2 2xl:px-4 py-2 text-[15px] font-semibold tracking-wide border-b-2 transition-all duration-200 hover:text-amber-400 ${
                        isActive(item.href)
                          ? "text-accent border-accent"
                          : "text-white/80 border-transparent"
                    }`}
                  >
                      <span className="inline-flex items-center gap-2">
                        <item.icon className="w-4 h-4" />
                        {item.label}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {!adminUser && null}
              {userName ? (
                <>
                  {!isAdmin() && (
                    <Link to="/dashboard">
                      <Button variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10 font-medium text-sm px-2 2xl:px-3">
                        <LayoutDashboard className="w-4 h-4 2xl:mr-1" />
                        <span className="hidden 2xl:inline">Dashboard</span>
                      </Button>
                    </Link>
                  )}
                  <Button
                    onClick={handleLogout}
                    className="bg-accent text-primary hover:bg-accent/90 font-semibold text-sm shadow-gold"
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <Link to="/login">
                  <Button className="rounded-full bg-white/10 text-white border border-white/25 px-4 py-2 text-[15px] font-semibold backdrop-blur-sm hover:bg-white/20 hover:border-white/40 transition-all duration-300 shrink-0">
                    Login
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              )}
            </div>

            <motion.button
              className="xl:hidden p-2 text-white rounded-lg hover:bg-white/10 transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              whileTap={{ scale: 0.95 }}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </motion.button>
          </div>
        </div>
        <div className="pointer-events-none h-6 bg-gradient-to-b from-[#0f172a] to-transparent" />

        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="xl:hidden bg-primary border-t border-white/5"
            >
              <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-1">
                {navItems.map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      to={item.href}
                      className={`flex items-center justify-between py-3 px-4 rounded-xl font-medium transition-all duration-300 ${
                        isActive(item.href)
                          ? "text-accent border-b-2 border-accent"
                          : "text-white/80 border-b-2 border-transparent hover:text-accent"
                      }`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <span className="inline-flex items-center gap-2">
                        <item.icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-40" />
                    </Link>
                  </motion.div>
                ))}
                <div className="flex flex-col gap-2 pt-4 mt-4 border-t border-white/10">
                  {!adminUser && null}
                  {userName ? (
                    <>
                      {!isAdmin() && (
                        <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>
                          <Button className="w-full bg-white/10 text-white border border-white/20 hover:bg-white/20 font-medium">
                            <LayoutDashboard className="w-4 h-4 mr-2" /> My Dashboard
                          </Button>
                        </Link>
                      )}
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
                      <Button className="w-full rounded-full bg-white/10 text-white border border-white/20 font-semibold backdrop-blur-sm shadow-[0_8px_20px_rgba(0,0,0,0.25)] hover:bg-white/20 hover:-translate-y-0.5 transition-all duration-300">
                        Login
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          className="fixed bottom-5 right-5 z-[70] w-12 h-12 rounded-full bg-accent text-primary shadow-gold flex items-center justify-center hover:bg-accent/90 transition-colors"
          aria-label="Admin access"
          onClick={() => {
            if (isAdmin()) {
              navigate("/admin");
              return;
            }
            setAdminModalOpen(true);
          }}
        >
          <User className="w-5 h-5" />
        </button>

        <AnimatePresence>
          {adminModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
              onClick={() => setAdminModalOpen(false)}
            >
              <motion.form
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                onSubmit={handleAdminAccess}
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-lg font-semibold text-slate-900">Admin Login</h3>
                <p className="text-sm text-muted-foreground">Enter admin email and password.</p>
                <Input
                  type="email"
                  placeholder="Admin email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  required
                  disabled={adminLoading}
                />
                <Input
                  type="password"
                  placeholder="Password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                  disabled={adminLoading}
                />
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setAdminModalOpen(false)} disabled={adminLoading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-accent text-primary hover:bg-accent/90" disabled={adminLoading}>
                    {adminLoading ? "Checking..." : "Enter Admin"}
                  </Button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
};

export default Header;

