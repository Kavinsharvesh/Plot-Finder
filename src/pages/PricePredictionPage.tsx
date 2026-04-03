import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BrainCircuit, Calculator, ShieldCheck, Sparkles, TrendingUp, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchPricePrediction, checkPredictionHealth } from "@/lib/api";
import { tamilNaduDistricts } from "@/data/tnMarketplace";

const initialForm = {
    district: "",
    locality: "",
    plotType: "residential",
    facing: "",
    approvalType: "DTCP",
    sizeSqft: ""
};

const PricePredictionPage = () => {
    const [formData, setFormData] = useState(initialForm);
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [health, setHealth] = useState<{status: string, model_loaded?: boolean, message?: string, targetPort?: string}>({status: 'checking'});

    useEffect(() => {
        const checkHealth = async () => {
            try {
                const res = await checkPredictionHealth();
                setHealth(res);
            } catch (error: any) {
                setHealth({
                    status: 'error',
                    message: error.message,
                });
            }
        };
        checkHealth();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!formData.district || !formData.locality || !formData.sizeSqft) {
            toast.error("Please fill in required fields (District, Locality, Area)");
            return;
        }

        setIsLoading(true);
        try {
            const data = await fetchPricePrediction({
                ...formData,
                sizeSqft: Number(formData.sizeSqft)
            });
            setResult(data);
            if (data.status === 'success') {
                toast.success("Prediction retrieved successfully!");
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to generate prediction. ML service might be offline.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
            <Header />

            {/* Hero Section */}
            <section className="relative overflow-hidden bg-[#0a0f1d] pt-32 pb-20 text-white">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(56,189,248,0.15),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(52,211,153,0.15),_transparent_35%)]" />
                <div className="absolute bottom-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                
                <div className="container-custom relative z-10 text-center space-y-6">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-sky-400"
                    >
                        <BrainCircuit className="h-4 w-4" />
                        XGBoost AI Model
                    </motion.div>
                    
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl drop-shadow-sm"
                    >
                        Smart Price <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400">Prediction</span>
                    </motion.h1>
                    
                    <motion.p 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="mx-auto max-w-2xl text-lg text-slate-400"
                    >
                        Estimate your plot's true market value using our advanced predictive model trained on thousands of active listings.
                    </motion.p>
                </div>
            </section>

            <section className="container-custom -mt-10 mb-20 relative z-20">
                <div className="grid gap-8 lg:grid-cols-12 max-w-6xl mx-auto">
                    
                    {/* Form Section */}
                    <div className="lg:col-span-7">
                        <Card className="border-0 shadow-xl shadow-slate-200/50 bg-white rounded-3xl overflow-hidden">
                            <div className="h-2 w-full bg-gradient-to-r from-sky-500 to-emerald-400"></div>
                            <CardContent className="p-8 sm:p-10">
                                <div className="mb-8 flex items-center justify-between">
                                    <div>
                                        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700">Property Details</h2>
                                        <p className="text-sm text-slate-500 mt-1">Provide specifics to get an accurate estimate</p>
                                    </div>
                                    <div className={`p-2 rounded-full ${health.status === 'ok' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`} title={health.status === 'ok' ? 'ML Server Connected' : 'ML Server Offline'}>
                                        <ShieldCheck className="h-5 w-5" />
                                    </div>
                                </div>
                                
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="grid gap-6 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">District <span className="text-red-500">*</span></label>
                                            <Select value={formData.district} onValueChange={(val) => setFormData({...formData, district: val})}>
                                                <SelectTrigger className="h-12 border-slate-200 bg-slate-50 focus:ring-sky-500">
                                                    <SelectValue placeholder="Select District" />
                                                </SelectTrigger>
                                                <SelectContent className="max-h-60">
                                                    {tamilNaduDistricts.map(d => (
                                                        <SelectItem key={d} value={d}>{d}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">Locality <span className="text-red-500">*</span></label>
                                            <Input 
                                                placeholder="e.g. OMR, Anna Nagar" 
                                                className="h-12 border-slate-200 bg-slate-50 focus-visible:ring-sky-500"
                                                value={formData.locality}
                                                onChange={(e) => setFormData({...formData, locality: e.target.value})}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">Area (sq.ft) <span className="text-red-500">*</span></label>
                                            <Input 
                                                type="number" 
                                                placeholder="e.g. 1200" 
                                                min="1"
                                                className="h-12 border-slate-200 bg-slate-50 focus-visible:ring-sky-500"
                                                value={formData.sizeSqft}
                                                onChange={(e) => setFormData({...formData, sizeSqft: e.target.value})}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">Plot Type</label>
                                            <Select value={formData.plotType} onValueChange={(val) => setFormData({...formData, plotType: val})}>
                                                <SelectTrigger className="h-12 border-slate-200 bg-slate-50 focus:ring-sky-500">
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="residential">Residential</SelectItem>
                                                    <SelectItem value="commercial">Commercial</SelectItem>
                                                    <SelectItem value="agricultural">Agricultural</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">Facing</label>
                                            <Select value={formData.facing} onValueChange={(val) => setFormData({...formData, facing: val})}>
                                                <SelectTrigger className="h-12 border-slate-200 bg-slate-50 focus:ring-sky-500">
                                                    <SelectValue placeholder="Select facing" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="North">North</SelectItem>
                                                    <SelectItem value="South">South</SelectItem>
                                                    <SelectItem value="East">East</SelectItem>
                                                    <SelectItem value="West">West</SelectItem>
                                                    <SelectItem value="North-East">North-East</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">Approval Status</label>
                                            <Select value={formData.approvalType} onValueChange={(val) => setFormData({...formData, approvalType: val})}>
                                                <SelectTrigger className="h-12 border-slate-200 bg-slate-50 focus:ring-sky-500">
                                                    <SelectValue placeholder="Select approval" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="DTCP">DTCP</SelectItem>
                                                    <SelectItem value="CMDA">CMDA</SelectItem>
                                                    <SelectItem value="Panchayat">Panchayat</SelectItem>
                                                    <SelectItem value="Unapproved">Unapproved</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <Button 
                                        type="submit" 
                                        className="w-full h-14 mt-4 text-base font-semibold bg-slate-900 border-2 border-transparent hover:bg-white hover:text-slate-900 hover:border-slate-900 transition-all rounded-xl"
                                        disabled={isLoading || health.status === 'error'}
                                    >
                                        {isLoading ? (
                                            <><RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Analyzing Market Patterns...</>
                                        ) : (
                                            <><Sparkles className="mr-2 h-5 w-5" /> Generate AI Valuation</>
                                        )}
                                    </Button>

                                    {health.status === 'error' && (
                                        <div className="flex items-start gap-3 p-4 bg-red-50 text-red-700 rounded-xl text-sm">
                                            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                                            <p>{health.message || "The AI Prediction server is currently offline."}</p>
                                        </div>
                                    )}
                                </form>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Results Section */}
                    <div className="lg:col-span-5">
                        {result && result.status === 'success' ? (
                            <motion.div 
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="h-full"
                            >
                                <Card className="border-0 shadow-xl bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-white rounded-3xl overflow-hidden h-full">
                                    <div className="relative p-8 sm:p-10 flex flex-col h-full justify-between">
                                        <div className="absolute top-0 right-0 p-4 opacity-10">
                                            <Calculator className="w-48 h-48" />
                                        </div>
                                        
                                        <div className="relative z-10 space-y-8">
                                            <div>
                                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/30">
                                                    <TrendingUp className="w-3.5 h-3.5" /> Predicted Target
                                                </div>
                                                <p className="text-slate-400 font-medium mb-1">Estimated Value</p>
                                                <h3 className="text-5xl lg:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
                                                    ₹{result.prediction_lakhs.toLocaleString()} <span className="text-2xl text-slate-400">L</span>
                                                </h3>
                                            </div>

                                            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                                                <p className="text-sm text-slate-400 mb-2">Expected Range</p>
                                                <div className="flex items-center justify-between text-xl font-bold">
                                                    <span className="text-emerald-400">₹{result.range.min}L</span>
                                                    <span className="text-slate-500">-</span>
                                                    <span className="text-sky-400">₹{result.range.max}L</span>
                                                </div>
                                            </div>

                                            <div className="space-y-4 pt-4 border-t border-white/10">
                                                <h4 className="font-semibold text-slate-300">Analysis Summary</h4>
                                                <div className="grid grid-cols-2 gap-4 text-sm">
                                                    <div>
                                                        <p className="text-slate-500">Location</p>
                                                        <p className="font-medium truncate">{result.inputs.locality}, {result.inputs.district}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-500">Area</p>
                                                        <p className="font-medium">{result.inputs.sizeSqft} sq.ft</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="relative z-10 text-xs text-slate-500 mt-8 pt-4 border-t border-white/10">
                                            Estimates are based on historical and active listing data. Real market value may vary depending on exact location, road access, and legal parameters.
                                        </div>
                                    </div>
                                </Card>
                            </motion.div>
                        ) : (
                            <Card className="border-0 shadow-sm border border-slate-200 bg-white rounded-3xl h-full flex flex-col items-center justify-center text-center p-12 min-h-[400px]">
                                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mb-6">
                                    <BrainCircuit className="w-10 h-10 text-slate-300" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-700 mb-2">Awaiting Input</h3>
                                <p className="text-slate-500 max-w-xs mx-auto">
                                    Enter property details to trigger the AI valuation model and determine its target price block.
                                </p>
                            </Card>
                        )}
                    </div>
                </div>
            </section>
            
            <Footer />
        </div>
    );
};

export default PricePredictionPage;
