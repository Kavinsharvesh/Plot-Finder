import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, User, Phone, ArrowLeft, Loader2 } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { checkSellerEligibility, checkSignupAvailability, clearAuth, loginUser, registerUser, sendSignupOtp, verifySignupOtp } from "@/lib/api";

const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [signupOtp, setSignupOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpDeliveryHint, setOtpDeliveryHint] = useState("");
  const [availabilityHint, setAvailabilityHint] = useState("");
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";
  const intent = searchParams.get("intent");
  const prefillEmail = searchParams.get("email") || "";
  const adminApprovalFlow = intent === "admin-approval";
  const sellerSignupFlow = intent === "seller-signup";
  const sellerLoginFlow = intent === "seller-login";
  const requiresOtpVerification = !sellerSignupFlow;

  useEffect(() => {
    if (!prefillEmail) return;
    setLoginData((prev) => ({ ...prev, email: prefillEmail }));
  }, [prefillEmail]);

  const resetSignupVerification = () => {
    setSignupOtp("");
    setOtpSent(false);
    setPhoneVerified(false);
    setOtpDeliveryHint("");
    setAvailabilityHint("");
  };

  const updateSignupField = (field: keyof typeof signupData, value: string) => {
    setSignupData((prev) => {
      const next = { ...prev, [field]: value };
      return next;
    });

    if (field === "email" || field === "phone") {
      resetSignupVerification();
    }
  };

  const checkAvailability = async () => {
    if (!signupData.email || !signupData.phone) return false;

    setIsCheckingAvailability(true);
    try {
      const result = await checkSignupAvailability({
        email: signupData.email,
        phone: signupData.phone,
      });
      setAvailabilityHint(result.message);
      return result.available;
    } catch (error: any) {
      setAvailabilityHint(error.message);
      throw error;
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  const handleSendOtp = async () => {
    if (!signupData.email || !signupData.phone) {
      toast({ title: "Email and phone required", description: "Enter your email and phone number first.", variant: "destructive" });
      return;
    }

    setIsSendingOtp(true);
    try {
      if (sellerSignupFlow) {
        const eligibility = await checkSellerEligibility({
          email: signupData.email,
          phone: signupData.phone,
        });
        if (!eligibility.eligible) {
          toast({
            title: "Seller Not Approved",
            description:
              eligibility.status === "pending"
                ? "Your seller verification is still pending admin approval."
                : eligibility.status === "rejected"
                ? `Seller verification rejected${eligibility.reviewNote ? `: ${eligibility.reviewNote}` : "."}`
                : "No approved seller verification found for this email and phone.",
            variant: "destructive",
          });
          return;
        }
      }

      await checkAvailability();
      const result = await sendSignupOtp({
        email: signupData.email,
        phone: signupData.phone,
      });
      setOtpSent(true);
      setOtpDeliveryHint(
        result.delivery === "sms"
          ? "OTP sent to your phone number."
          : result.debugOtp
          ? `Local test OTP: ${result.debugOtp}`
          : result.message
      );
      toast({ title: "OTP Sent", description: result.message });
    } catch (error: any) {
      toast({ title: "Could not send OTP", description: error.message, variant: "destructive" });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (signupOtp.length !== 4) {
      toast({ title: "OTP required", description: "Enter the 4-digit OTP.", variant: "destructive" });
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const result = await verifySignupOtp({
        email: signupData.email,
        phone: signupData.phone,
        otp: signupOtp,
      });
      setPhoneVerified(true);
      setOtpDeliveryHint(result.message);
      toast({ title: "Phone Verified", description: result.message });
    } catch (error: any) {
      toast({ title: "OTP Verification Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const result = await loginUser({
        ...loginData,
        sellerIntent: sellerLoginFlow,
      });
      if (adminApprovalFlow && result?.role !== "admin") {
        clearAuth();
        toast({ title: "Admin access required", description: "This account is not an admin.", variant: "destructive" });
        return;
      }
      if (sellerLoginFlow && result?.role !== "seller") {
        clearAuth();
        toast({
          title: "Seller access required",
          description: "Only approved seller accounts can login from this flow.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Welcome back!",
        description: adminApprovalFlow
          ? "Login successful. Opening listing approval."
          : sellerLoginFlow
          ? "Seller login successful."
          : intent === "plot-view"
          ? "Login successful. Opening your selected plot."
          : `Logged in as ${result.name}`,
      });
      navigate(redirectTo);
    } catch (error: any) {
      toast({ title: "Login Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupData.email || !signupData.phone) {
      toast({ title: "Error", description: "Please fill in your email and phone number", variant: "destructive" });
      return;
    }
    if (requiresOtpVerification && !phoneVerified) {
      toast({ title: "Phone verification required", description: "Verify your phone number with OTP before continuing.", variant: "destructive" });
      return;
    }
    if (!signupData.name || !signupData.password) {
      toast({ title: "Error", description: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    if (signupData.password !== signupData.confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (signupData.password.length < 6) {
      toast({ title: "Error", description: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const result = await registerUser({
        name: signupData.name,
        email: signupData.email,
        phone: signupData.phone,
        password: signupData.password,
        sellerIntent: sellerSignupFlow,
      });
      toast({
        title: "Account Created!",
        description: sellerSignupFlow
          ? `Seller account approved. Welcome, ${result.name}!`
          : `Welcome, ${result.name}! You are now logged in.`,
      });
      navigate(redirectTo);
    } catch (error: any) {
      toast({ title: "Signup Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-slate-900">
      {!adminApprovalFlow && <Header />}

      <div className={`w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pb-12 flex items-center justify-center min-h-screen ${adminApprovalFlow ? "pt-8" : "pt-20 md:pt-24"}`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Card className="shadow-2xl border-0">
            <CardHeader className="text-center pb-2">
              <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-accent transition-colors mb-4">
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
              <CardTitle className="text-2xl">
                {adminApprovalFlow ? "Admin Approval Login" : sellerSignupFlow ? "Seller Signup" : sellerLoginFlow ? "Seller Login" : "Welcome to PlotsFinder"}
              </CardTitle>
              <p className="text-muted-foreground">
                {adminApprovalFlow
                  ? "Enter admin password to review this listing."
                  : sellerSignupFlow
                  ? "Complete normal signup after admin approves your seller verification."
                  : sellerLoginFlow
                  ? "Only approved seller account can login here."
                  : "Find your perfect plot in Tamil Nadu"}
              </p>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue={sellerSignupFlow ? "signup" : "login"} className="w-full">
                {!adminApprovalFlow && !sellerSignupFlow && !sellerLoginFlow && (
                  <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                  </TabsList>
                )}

                {/* Login Tab */}
                <TabsContent value="login" hidden={sellerSignupFlow}>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder="Enter your email"
                          className="pl-10"
                          value={loginData.email}
                          onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                          readOnly={adminApprovalFlow}
                          disabled={isLoading}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          className="pl-10 pr-10"
                          value={loginData.password}
                          onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5 text-muted-foreground" />
                          ) : (
                            <Eye className="w-5 h-5 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="rounded border-slate-300" />
                        Remember me
                      </label>
                      <a href="#" className="text-sm text-accent hover:underline">
                        Forgot password?
                      </a>
                    </div>

                    <Button type="submit" className="w-full btn-gold py-6" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Logging in...
                        </>
                      ) : (
                        "Login"
                      )}
                    </Button>

                    {!adminApprovalFlow && !sellerLoginFlow && (
                      <>
                        <div className="relative my-6">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-200"></div>
                          </div>
                          <div className="relative flex justify-center text-sm">
                            <span className="px-4 bg-white text-muted-foreground">Or continue with</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <Button variant="outline" type="button" className="py-5">
                            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 mr-2" />
                            Google
                          </Button>
                          <Button variant="outline" type="button" className="py-5">
                            <Phone className="w-5 h-5 mr-2" />
                            Phone OTP
                          </Button>
                        </div>
                      </>
                    )}
                  </form>
                </TabsContent>

                {/* Signup Tab */}
                <TabsContent value="signup" hidden={sellerLoginFlow}>
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="Enter your full name"
                          className="pl-10"
                          value={signupData.name}
                          onChange={(e) => updateSignupField("name", e.target.value)}
                          disabled={isLoading || (requiresOtpVerification && !phoneVerified)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder="Enter your email"
                          className="pl-10"
                          value={signupData.email}
                          onChange={(e) => updateSignupField("email", e.target.value)}
                          onBlur={() => {
                            if (requiresOtpVerification && signupData.email && signupData.phone && !phoneVerified) {
                              void checkAvailability().catch(() => undefined);
                            }
                          }}
                          disabled={isLoading || isSendingOtp || isVerifyingOtp}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="tel"
                          placeholder="Enter your phone number"
                          className="pl-10"
                          value={signupData.phone}
                          onChange={(e) => updateSignupField("phone", e.target.value)}
                          onBlur={() => {
                            if (requiresOtpVerification && signupData.email && signupData.phone && !phoneVerified) {
                              void checkAvailability().catch(() => undefined);
                            }
                          }}
                          disabled={isLoading || isSendingOtp || isVerifyingOtp}
                        />
                      </div>
                    </div>

                    {requiresOtpVerification && !phoneVerified && (
                      <div className="space-y-3 rounded-xl border border-slate-200 p-4 bg-slate-50/70">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div>
                            <p className="text-sm font-medium">Verify phone number</p>
                            <p className="text-xs text-muted-foreground">
                              We’ll check whether the email already exists and send a 4-digit OTP to your phone.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleSendOtp}
                            disabled={isLoading || isSendingOtp || isVerifyingOtp || isCheckingAvailability}
                          >
                            {isSendingOtp ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending OTP...</> : otpSent ? "Resend OTP" : "Send OTP"}
                          </Button>
                        </div>

                        {(availabilityHint || otpDeliveryHint) && (
                          <p className="text-xs text-muted-foreground">
                            {otpDeliveryHint || availabilityHint}
                          </p>
                        )}

                        {otpSent && (
                          <div className="space-y-3">
                            <label className="block text-sm font-medium">Enter 4-digit OTP</label>
                            <InputOTP maxLength={4} value={signupOtp} onChange={setSignupOtp} disabled={isVerifyingOtp || isLoading}>
                              <InputOTPGroup>
                                <InputOTPSlot index={0} />
                                <InputOTPSlot index={1} />
                                <InputOTPSlot index={2} />
                                <InputOTPSlot index={3} />
                              </InputOTPGroup>
                            </InputOTP>
                            <Button
                              type="button"
                              className="w-full"
                              onClick={handleVerifyOtp}
                              disabled={isLoading || isVerifyingOtp || signupOtp.length !== 4}
                            >
                              {isVerifyingOtp ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Verifying OTP...</> : "Verify OTP"}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    {requiresOtpVerification && phoneVerified && (
                      <p className="text-sm text-green-600">Phone number verified. You can continue with the remaining signup fields.</p>
                    )}

                    {sellerSignupFlow && (
                      <p className="text-sm text-muted-foreground">
                        OTP verification is not required for seller signup. Your seller approval has already been handled by admin review.
                      </p>
                    )}

                    <div>
                      <label className="block text-sm font-medium mb-2">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a password"
                          className="pl-10 pr-10"
                          value={signupData.password}
                          onChange={(e) => updateSignupField("password", e.target.value)}
                          disabled={isLoading || (requiresOtpVerification && !phoneVerified)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5 text-muted-foreground" />
                          ) : (
                            <Eye className="w-5 h-5 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Confirm Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="password"
                          placeholder="Confirm your password"
                          className="pl-10"
                          value={signupData.confirmPassword}
                          onChange={(e) => updateSignupField("confirmPassword", e.target.value)}
                          disabled={isLoading || (requiresOtpVerification && !phoneVerified)}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="w-full btn-gold py-6" disabled={isLoading || (requiresOtpVerification && !phoneVerified)}>
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        requiresOtpVerification ? (phoneVerified ? "Create Account" : "Verify Phone To Continue") : "Create Seller Account"
                      )}
                    </Button>

                    <p className="text-center text-sm text-muted-foreground">
                      By signing up, you agree to our{" "}
                      <a href="#" className="text-accent hover:underline">Terms</a> and{" "}
                      <a href="#" className="text-accent hover:underline">Privacy Policy</a>
                    </p>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
