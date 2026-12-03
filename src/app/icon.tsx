import { brandIconImage } from "@/lib/share-image";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

/** Browser tab and search results. Follows the brand icon and colour. */
export default function Icon() {
  return brandIconImage(size.width, true);
}
