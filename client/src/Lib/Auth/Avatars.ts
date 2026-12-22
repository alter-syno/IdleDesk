export const AVATAR_NAMES = [
  "Female01",
  "Female02",
  "Female03",
  "Female04",
  "Female05",
  "Male01",
  "Male02",
  "Male03",
  "Male04",
  "Male05",
] as const;

export type AvatarName = (typeof AVATAR_NAMES)[number];

export const AVATAR_PATHS: readonly string[] = AVATAR_NAMES.map((name) => `/Avatars/${name}.svg`);

export function getDefaultAvatarForUser(userId: string): string {
  let sum = 0;
  for (let i = 0; i < userId.length; i++) {
    sum = (sum + userId.charCodeAt(i)) % AVATAR_PATHS.length;
  }
  return AVATAR_PATHS[sum] ?? AVATAR_PATHS[0];
}

export function isAllowedAvatarImage(
  image: string | null | undefined,
  cloudinaryCloudName?: string,
  currentUserImage?: string | null
): boolean {
  if (!image) {
    return true;
  }
  if (AVATAR_PATHS.includes(image)) {
    return true;
  }
  if (
    currentUserImage &&
    image === currentUserImage &&
    image.startsWith("https://lh3.googleusercontent.com/")
  ) {
    return true;
  }
  if (cloudinaryCloudName) {
    const prefix = `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/`;
    if (image.startsWith(prefix)) {
      return true;
    }
  }
  return false;
}
