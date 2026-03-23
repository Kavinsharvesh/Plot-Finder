import { useRef, type ChangeEvent } from "react";
import { Camera, Loader2, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type ProfileAvatarProps = {
  name?: string;
  imageUrl?: string;
  isUploading?: boolean;
  onPickImage: (file: File) => void | Promise<void>;
};

const ProfileAvatar = ({ name, imageUrl, isUploading = false, onPickImage }: ProfileAvatarProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPicker = () => {
    if (isUploading) return;
    inputRef.current?.click();
  };

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    await onPickImage(file);
  };

  const initial = name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <button
      type="button"
      onClick={openPicker}
      className="group relative overflow-hidden rounded-full border border-white/10 bg-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.35)] ring-1 ring-white/5 transition-transform duration-300 hover:-translate-y-0.5"
      aria-label="Change profile photo"
    >
      <Avatar className="h-24 w-24 sm:h-28 sm:w-28">
        <AvatarImage src={imageUrl || undefined} alt={name || "Profile avatar"} className="object-cover" />
        <AvatarFallback className="bg-gradient-to-br from-slate-800 to-slate-950 text-slate-200">
          <User className="h-10 w-10" />
        </AvatarFallback>
      </Avatar>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/0 opacity-0 transition-all duration-300 group-hover:bg-slate-950/55 group-hover:opacity-100">
        {isUploading ? (
          <Loader2 className="h-5 w-5 animate-spin text-white" />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20">
            <Camera className="h-5 w-5" />
          </div>
        )}
      </div>

      <span className="sr-only">{initial}</span>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => void handleChange(event)} />
    </button>
  );
};

export default ProfileAvatar;
