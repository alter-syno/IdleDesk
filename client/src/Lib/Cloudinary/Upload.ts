import crypto from "node:crypto";
import { getEnv, isCloudinaryConfigured } from "@/Lib/Config/Env";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const ALLOWED_AVATAR_FORMATS = ["png", "jpg", "jpeg", "webp"] as const;

export function getUserCloudinaryFolder(userId: string): string {
  const env = getEnv();
  const namespace = env.APP_NAME.toLowerCase().replace(/[^a-z0-9]/g, "") || "app";
  return `${namespace}/users/${userId}`;
}

export interface CloudinarySignaturePayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
  maxBytes: number;
}

export function createCloudinarySignature(userId: string): CloudinarySignaturePayload {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured");
  }
  const env = getEnv();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = getUserCloudinaryFolder(userId);
  const allowedFormats = ALLOWED_AVATAR_FORMATS.join(",");

  const toSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME ?? "",
    apiKey: env.CLOUDINARY_API_KEY ?? "",
    timestamp,
    folder,
    allowedFormats,
    signature,
    maxBytes: MAX_AVATAR_BYTES,
  };
}

export async function deleteUserCloudinaryAssets(userId: string): Promise<void> {
  if (!isCloudinaryConfigured()) {
    return;
  }
  const env = getEnv();
  const cloudName = env.CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = env.CLOUDINARY_API_KEY ?? "";
  const apiSecret = env.CLOUDINARY_API_SECRET ?? "";
  const folder = getUserCloudinaryFolder(userId);
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/upload?prefix=${encodeURIComponent(folder)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  ).catch(() => {});
}
