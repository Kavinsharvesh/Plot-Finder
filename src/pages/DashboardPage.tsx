import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, LogOut, Mail, Pencil, Phone, Save, Shield, User, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProfileAvatar from "@/components/ProfileAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { clearAuth, fetchProfile, isAuthenticated, updateProfile, uploadProfileImage } from "@/lib/api";
import { toast } from "sonner";

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  avatar?: string;
  profileImage?: string;
  createdAt: string;
}

const DashboardPage = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "" });
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login?redirect=/dashboard");
      return;
    }

    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const profileData = await fetchProfile();
        setProfile(profileData);
        setAvatarPreview(profileData.profileImage || profileData.avatar || "");
        setEditForm({
          name: profileData.name || "",
          email: profileData.email || "",
          phone: profileData.phone || "",
        });
      } catch (error) {
        console.error("Profile load error:", error);
        toast.error("Failed to load profile");
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleSaveProfile = async () => {
    if (!editForm.name.trim()) {
      toast.error("Name is required");
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateProfile(editForm);
      setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
      setIsEditing(false);
      toast.success("Profile updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG, and WebP images are allowed");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10MB");
      return;
    }

    const nextPreview = URL.createObjectURL(file);
    const previousPreview = avatarPreview || profile?.profileImage || profile?.avatar || "";
    setAvatarPreview(nextPreview);
    setAvatarUploading(true);

    try {
      const result = await uploadProfileImage(file);
      if (result.imageUrl) {
        setAvatarPreview(result.imageUrl);
        setProfile((prev) => (prev ? { ...prev, avatar: result.imageUrl, profileImage: result.imageUrl } : prev));
        toast.success("Profile photo updated");
      }
    } catch (error: any) {
      setAvatarPreview(previousPreview);
      toast.error(error.message || "Failed to upload profile image");
    } finally {
      URL.revokeObjectURL(nextPreview);
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const currentPreview = avatarPreview || profile?.profileImage || profile?.avatar || "";
    if (!currentPreview) {
      toast.error("No profile photo to remove");
      return;
    }

    if (currentPreview.startsWith("blob:")) {
      URL.revokeObjectURL(currentPreview);
    }

    setIsRemovingAvatar(true);
    try {
      const updated = await updateProfile({ profileImage: "", avatar: "" });
      setProfile((prev) => (prev ? { ...prev, ...updated, avatar: "", profileImage: "" } : prev));
      setAvatarPreview("");
      toast.success("Profile photo removed");
    } catch (error: any) {
      toast.error(error.message || "Failed to remove profile image");
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate("/");
    toast.success("Logged out successfully");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f4f4f4]">
        <Header />
        <div className="pt-20 md:pt-24 flex items-center justify-center min-h-[60vh]">
          <div className="text-center space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto" />
            <p className="text-muted-foreground">Loading your profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4]">
      <Header />

      <section className="pt-20 pb-0">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 py-10 border-b-4 border-amber-400">
          <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative group"
              >
                <div className="flex flex-col items-center gap-3">
                  <ProfileAvatar
                    name={profile?.name}
                    imageUrl={avatarPreview || profile?.profileImage || profile?.avatar || ""}
                    isUploading={avatarUploading}
                    onPickImage={handleAvatarUpload}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white disabled:opacity-50"
                    onClick={() => void handleRemoveAvatar()}
                    disabled={avatarUploading || isRemovingAvatar || !(avatarPreview || profile?.profileImage || profile?.avatar)}
                  >
                    {isRemovingAvatar ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Remove photo
                  </Button>
                </div>
              </motion.div>

              <div className="flex-1">
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  {profile?.name || "Your profile"}
                </h1>
                <p className="text-white/60 mt-1 flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4" /> {profile?.email}
                </p>
                <p className="text-white/40 text-xs mt-1">
                  Member since{" "}
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
                        month: "long",
                        year: "numeric",
                      })
                    : "N/A"}
                </p>
              </div>

              <div className="flex gap-2">
                {profile?.role === "admin" && (
                  <Link to="/admin">
                    <Button className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30">
                      <Shield className="w-4 h-4 mr-2" /> Admin Panel
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  className="bg-amber-500/100 border-amber-500/20 text-black hover:bg-amber-500/50"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" /> Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-8">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Personal Information</CardTitle>
            {!isEditing ? (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Pencil className="w-4 h-4 mr-2" /> Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditing(false);
                    setEditForm({
                      name: profile?.name || "",
                      email: profile?.email || "",
                      phone: profile?.phone || "",
                    });
                  }}
                >
                  <X className="w-4 h-4 mr-2" /> Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                >
                  {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Save
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Full Name</label>
                {isEditing ? (
                  <Input
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                ) : (
                  <p className="text-lg font-medium flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" /> {profile?.name}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Email Address</label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                ) : (
                  <p className="text-lg font-medium flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" /> {profile?.email}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Phone Number</label>
                {isEditing ? (
                  <Input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                ) : (
                  <p className="text-lg font-medium flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" /> {profile?.phone || "Not provided"}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Account Role</label>
                <p className="text-lg font-medium flex items-center gap-2">
                  <Shield className="w-4 h-4 text-muted-foreground" />
                  <span className="capitalize">{profile?.role}</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Footer />
    </div>
  );
};

export default DashboardPage;
