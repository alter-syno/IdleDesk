"use client";

import { Check, Crop, ImagePlus, Trash2, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { UserAvatar } from "@/Components/Shell/UserAvatar";
import { Button } from "@/Components/Ui/Button";
import { Tooltip } from "@/Components/Ui/Tooltip";

interface ProfilePictureEditorProps {
  name: string;
  value: string;
  onChange: (nextUrl: string) => void;
  cloudinaryEnabled: boolean;
  googleImage?: string | null;
}

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

export function ProfilePictureEditor({
  name,
  value,
  onChange,
  cloudinaryEnabled,
  googleImage,
}: ProfilePictureEditorProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);

  function startCropFromFile(file: File) {
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Only PNG, JPEG, or WEBP images are allowed");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be 2 MB or smaller");
      return;
    }
    const url = URL.createObjectURL(file);
    setCropSrc(url);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }

  async function uploadBlobToCloudinary(blob: Blob) {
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
      formData.append("file", blob, "avatar.png");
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
      if (cropSrc) URL.revokeObjectURL(cropSrc);
      setCropSrc(null);
      toast.success("Profile picture uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmCrop() {
    if (!cropSrc) return;
    const img = new Image();
    img.src = cropSrc;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load image"));
    });

    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const minDim = Math.min(img.naturalWidth, img.naturalHeight);
    const cropSize = minDim / zoom;
    const maxShift = (minDim - cropSize) / 2;
    const sx = (img.naturalWidth - cropSize) / 2 - (offsetX / 50) * maxShift;
    const sy = (img.naturalHeight - cropSize) / 2 - (offsetY / 50) * maxShift;

    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png", 0.92)
    );
    if (!blob) {
      toast.error("Could not process cropped image");
      return;
    }
    await uploadBlobToCloudinary(blob);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-4">
          <UserAvatar name={name} image={value || null} size="xl" />
          <div className="space-y-1">
            <p className="text-[13px] font-medium text-muted-foreground">Sidebar preview</p>
            <div className="inline-flex items-center gap-2 rounded-[12px] border border-border bg-secondary px-2.5 py-1.5">
              <UserAvatar name={name} image={value || null} size="sm" />
              <span className="text-[13px] font-medium">{name || "Your name"}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cloudinaryEnabled ? (
            <>
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) startCropFromFile(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                {value ? "Replace photo" : "Upload photo"}
              </Button>
            </>
          ) : null}

          {value ? (
            <Tooltip
              content={
                googleImage && value !== googleImage
                  ? "Remove current photo and restore your Google profile picture"
                  : "Remove picture and show your initials instead"
              }
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={() => setRemoveConfirmOpen(true)}
              >
                <Trash2 className="size-3.5" />
                Remove
              </Button>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {cloudinaryEnabled && !cropSrc ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) startCropFromFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-dashed px-4 py-3 text-[13px] transition-colors ${
            dragging
              ? "border-primary bg-accent text-foreground"
              : "border-border bg-secondary/40 text-muted-foreground hover:bg-secondary/70"
          }`}
        >
          <ImagePlus className="size-4" />
          <span>Drag and drop PNG, JPEG, or WEBP here, or click to browse (max 2 MB)</span>
        </div>
      ) : null}

      {cropSrc ? (
        <div className="rounded-[12px] border border-border bg-secondary/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium">
              <Crop className="size-4 text-primary" />
              Crop &amp; adjust photo
            </span>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => {
                URL.revokeObjectURL(cropSrc);
                setCropSrc(null);
              }}
            >
              Cancel
            </Button>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative size-32 shrink-0 overflow-hidden rounded-full border border-border bg-background">
              <img
                src={cropSrc}
                alt="Crop preview"
                style={{
                  transform: `scale(${zoom}) translate(${offsetX}%, ${offsetY}%)`,
                }}
                className="size-full object-cover"
              />
            </div>

            <div className="w-full space-y-2.5 text-[13px]">
              <label className="flex items-center gap-2">
                <ZoomOut className="size-3.5 text-muted-foreground" />
                <input
                  type="range"
                  min="1"
                  max="2.5"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="flex-1"
                  aria-label="Zoom"
                />
                <ZoomIn className="size-3.5 text-muted-foreground" />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-16 text-muted-foreground">Horizontal</span>
                <input
                  type="range"
                  min="-40"
                  max="40"
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="flex-1"
                  aria-label="Horizontal position"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-16 text-muted-foreground">Vertical</span>
                <input
                  type="range"
                  min="-40"
                  max="40"
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="flex-1"
                  aria-label="Vertical position"
                />
              </label>
              <Button
                type="button"
                size="sm"
                disabled={uploading}
                onClick={handleConfirmCrop}
                className="w-full sm:w-auto"
              >
                <Check className="size-3.5" />
                {uploading ? "Uploading..." : "Apply & upload"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={removeConfirmOpen}
        title={
          googleImage && value !== googleImage
            ? "Restore Google profile photo?"
            : "Remove profile photo?"
        }
        description={
          googleImage && value !== googleImage
            ? "This will update your preview to your Google account photo. Click Save profile to confirm and save it to your account."
            : "This will clear your photo to initials in the preview. Click Save profile to confirm and save it to your account."
        }
        confirmLabel={googleImage && value !== googleImage ? "Restore Google photo" : "Remove"}
        cancelLabel="Cancel"
        destructive={!(googleImage && value !== googleImage)}
        onConfirm={() => {
          setRemoveConfirmOpen(false);
          if (googleImage && value !== googleImage) {
            onChange(googleImage);
            toast.info("Preview updated to Google photo — click Save profile to confirm");
          } else {
            onChange("");
            toast.info("Photo removed from preview — click Save profile to confirm");
          }
        }}
        onOpenChange={setRemoveConfirmOpen}
      />
    </div>
  );
}
