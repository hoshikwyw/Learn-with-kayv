import toast from "react-hot-toast";
import { imageFileError, type ImageKind } from "@/config/uploads";

/**
 * For a file input's onChange: returns the picked image if it passes the
 * shared upload rules, otherwise shows why in a toast, clears the input (so
 * the bad file is not submitted with the form) and returns null.
 *
 * Checking here means a too-large file never leaves the browser — on Vercel
 * it would otherwise hit the platform's request-size cap and fail with an
 * unhelpful error.
 */
export function pickImage(
  e: React.ChangeEvent<HTMLInputElement>,
  kind: ImageKind,
): File | null {
  const file = e.target.files?.[0];
  if (!file) return null;
  const error = imageFileError(file, kind);
  if (error) {
    toast.error(error);
    e.target.value = "";
    return null;
  }
  return file;
}
