import { brandIconImage } from "@/lib/share-image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Phone home screens, which round the corners themselves. */
export default function AppleIcon() {
  return brandIconImage(size.width, false);
}
