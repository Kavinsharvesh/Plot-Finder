import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronRight,
  LayoutDashboard,
  Map,
  MapPin,
  Menu,
  ShoppingCart,
  Sparkles,
  Tag,
  User,
  Calculator,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { clearAuth, getStoredUser, isAdmin, loginUser } from "@/lib/api";
import { toast } from "sonner";

type NavbarUser = {
  name?: string;
  email?: string;
  avatar?: string;
  profileImage?: string;
};

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<NavbarUser | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  // const [locationValue, setLocationValue] = useState("coimbatore");
  const location = useLocation();
  const navigate = useNavigate();
  const adminUser = isAdmin();
  const ADMIN_EMAIL = "bommu2711raj@gmail.com";
  const ADMIN_PASSWORD = "bommuraj2006";
  const showBackButton = location.pathname !== "/";

  useEffect(() => {
    const syncUser = () => {
      const storedUser = getStoredUser() as NavbarUser | null;
      setUser(storedUser);
    };

    syncUser();
    window.addEventListener("storage", syncUser);
    window.addEventListener("plotsfinder-auth-change", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("plotsfinder-auth-change", syncUser);
    };
  }, []);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setIsMenuOpen(false);
    navigate("/");
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/");
  };

  const displayName = user?.name || "User";
  const userImage = user?.profileImage || user?.avatar || "";
  const userInitial = displayName.trim().charAt(0).toUpperCase() || "U";

  const navItems = [
    { label: "Buy", href: "/buy", icon: ShoppingCart },
    { label: "Sell", href: "/sell", icon: Tag },
    { label: "Map", href: "/map", icon: Map },
    { label: "Recommendations", href: "/recommendations", icon: Sparkles },
    { label: "Price AI", href: "/price-prediction", icon: Calculator },
    { label: "Services", href: "/services", icon: Briefcase },
    { label: "Resources", href: "/resources", icon: BookOpen },
    { label: "Data Intelligence", href: "/data-intelligence", icon: BarChart3},
  ].filter((item) => !(adminUser && (item.href === "/buy" || item.href === "/sell")));

  const isActive = (href: string) => location.pathname === href || location.pathname === `${href}/`;

  const handleAdminAccess = async (e: FormEvent<HTMLFormElement>) => {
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

      setUser(result || { name: result?.name || "Admin", avatar: result?.avatar });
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
          <div className="max-w-[1600px] mx-auto px-5 md:px-8 lg:px-12">
            <div className="relative flex h-[72px] items-center">
              <div className="flex flex-1 items-center justify-start gap-3 shrink-0">
                {showBackButton && (
                  <motion.button
                    type="button"
                    onClick={handleGoBack}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/20 hover:border-white/35"
                    aria-label="Go back"
                    title="Go back"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </motion.button>
                )}
                <div className="hidden min-w-[130px] sm:block">
                  {/* <Select value={locationValue} onValueChange={setLocationValue}>
                    <SelectTrigger className="h-9 bg-white/5 border-white/20 text-white">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-white/55" />
                        <SelectValue placeholder="Location" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="chennai">Chennai</SelectItem>
                      <SelectItem value="coimbatore">Coimbatore</SelectItem>
                      <SelectItem value="madurai">Madurai</SelectItem>
                      <SelectItem value="trichy">Tiruchirappalli</SelectItem>
                    </SelectContent>
                  </Select> */}
                </div>
              </div>

              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <Link to="/" className="pointer-events-auto group flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: [0, -10, 10, 0], scale: 1.05 }}
                    transition={{ duration: 0.5 }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent shadow-gold"
                  >
                    <MapPin className="h-5 w-5 text-primary" />
                  </motion.div>
                  <div className="flex flex-col">
                    <span className="text-xl font-bold text-white transition-colors duration-300 group-hover:text-accent">
                      PlotsFinder
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-widest text-white/40 -mt-0.5 hidden sm:block">
                      Premium Land Marketplace
                    </span>
                  </div>
                </Link>
              </div>

              <div className="flex flex-1 items-center justify-end gap-2 shrink-0">
                <motion.button
                  className="inline-flex items-center justify-center rounded-lg p-2 text-white transition-colors hover:bg-white/10 xl:hidden"
                  onClick={() => setIsMenuOpen((open) => !open)}
                  whileTap={{ scale: 0.96 }}
                  aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                >
                  {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </motion.button>
                {user ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-3 rounded-full border border-white/25 bg-white/10 px-2 py-1.5 text-left text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/20 hover:border-white/40"
                      >
                        <Avatar className="h-9 w-9 border border-white/10">
                          <AvatarImage src={userImage || undefined} alt={displayName} />
                          <AvatarFallback className="bg-white/15 text-sm font-semibold text-white">
                            {userInitial}
                          </AvatarFallback>
                        </Avatar>
                        <span className="hidden max-w-[140px] truncate text-[15px] font-semibold text-white sm:block">
                          {displayName}
                        </span>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel className="flex flex-col gap-1">
                        <span className="text-sm font-semibold">{displayName}</span>
                        <span className="truncate text-xs font-normal text-muted-foreground">
                          {user?.email || "Signed in"}
                        </span>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard" className="w-full">
                          Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="cursor-pointer text-red-600 focus:text-red-600"
                        onClick={handleLogout}
                      >
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button
                    asChild
                    className="rounded-full bg-white/10 px-4 py-2 text-[15px] font-semibold text-white border border-white/25 backdrop-blur-sm transition-all duration-300 hover:bg-white/20 hover:border-white/40 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
                  >
                    <Link to="/login">
                      Login
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-white/5">
            <div className="mx-auto flex max-w-[1600px] justify-center px-5 md:px-8 lg:px-12 py-4">
              <nav className="hidden w-full max-w-[1200px] items-center justify-center gap-4 xl:flex 2xl:gap-6">
                {navItems.map((item, index) => {
                  const active = isActive(item.href);

                  return (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 + index * 0.06 }}
                    >
                      <Link
                        to={item.href}
                        className={`group inline-flex items-center gap-2 px-2 py-1.5 text-[14px] font-medium transition-colors duration-200 ${
                          active ? "text-accent" : "text-white/80 hover:text-white"
                        }`}
                      >
                        <item.icon className={`h-4 w-4 ${active ? "text-accent" : "text-white/50 group-hover:text-accent"}`} />
                        <span className="relative">
                          {item.label}
                          <span
                            className={`absolute -bottom-2 left-0 h-0.5 w-full origin-left rounded-full bg-accent transition-transform duration-200 ${
                              active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                            }`}
                          />
                        </span>
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="xl:hidden border-t border-white/5 bg-primary"
            >
              <div className="mx-auto w-full max-w-[1400px] px-4 md:px-6 lg:px-8 py-4 space-y-1">
                {navItems.map((item, index) => {
                  const active = isActive(item.href);

                  return (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                    >
                      <Link
                        to={item.href}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-all duration-300 ${
                          active
                            ? "border-accent/25 bg-accent/10 text-white"
                            : "border-transparent text-white/80 hover:border-white/10 hover:bg-white/5 hover:text-white"
                        }`}
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <span className="inline-flex items-center gap-2">
                          <item.icon className={`h-4 w-4 ${active ? "text-accent" : "text-white/45"}`} />
                          {item.label}
                        </span>
                        <span className="inline-flex items-center gap-2"><ChevronRight className="h-4 w-4 opacity-40" />
                        </span>
                      </Link>
                    </motion.div>
                  );
                })}

                <div className="flex flex-col gap-2 pt-4 mt-4 border-t border-white/10">
                  {user ? (
                    <>
                      {!adminUser && (
                        <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>
                          <Button className="w-full bg-white/10 text-white border border-white/20 hover:bg-white/20 font-medium">
                            <LayoutDashboard className="w-4 h-4 mr-2" /> Profile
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
