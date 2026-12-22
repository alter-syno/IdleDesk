"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/Components/Ui/Button";
import { AVATAR_PATHS } from "@/Lib/Auth/Avatars";
import { cn } from "@/Lib/Utils";

interface AvatarPickerProps {
  value: string;
  onChange: (value: string) => void;
  cloudinaryEnabled: boolean;
}

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

export function AvatarPicker({ value, onChange, cloudinaryEnabled }: AvatarPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Only PNG, JPEG, or WEBP images are allowed");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be 2 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const sigRes = await fetch("/api/upload/signature", { method: "POST" });
      if (!sigRes.ok) {
        throw new Error("Could not prepare upload");
      }
      const sig = (await sigRes.json()) as {
        cloudName: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        allowedFormats: string;
        signature: string;
      };

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("folder", sig.folder);
      formData.append("allowed_formats", sig.allowedFormats);
      formData.append("signature", sig.signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );
      if (!uploadRes.ok) {
        throw new Error("Upload failed");
      }
      const uploaded = (await uploadRes.json()) as { secure_url?: string };
      if (!uploaded.secure_url) {
        throw new Error("Missing uploaded URL");
      }
      onChange(uploaded.secure_url);
      toast.success("Photo uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Choose a picture" className="grid grid-cols-5 gap-2">
        {AVATAR_PATHS.map((path, index) => {
          const selected = value === path;
          return (
            <button
              key={path}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`Avatar ${index + 1}`}
              onClick={() => onChange(path)}
              className={cn(
                "relative flex aspect-square items-center justify-center overflow-hidden rounded-md border bg-muted/40 p-1 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-[#5BB8FF] ring-2 ring-[#5BB8FF]"
                  : "border-border hover:border-foreground/40"
              )}
            >
              <img src={path} alt={`Avatar ${index + 1}`} className="size-full object-contain" />
            </button>
          );
        })}
      </div>

      {cloudinaryEnabled ? (
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-3.5" />
            {uploading ? "Uploading..." : "Upload photo"}
          </Button>
          <span className="text-xs text-muted-foreground">PNG, JPEG, or WEBP up to 2 MB</span>
        </div>
      ) : null}
    </div>
  );
}
