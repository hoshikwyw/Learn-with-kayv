import {
  BookOpen,
  Calendar,
  ClipboardList,
  Clock,
  GraduationCap,
  Newspaper,
  School,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Icons an admin can give an About item. The key is what the database holds. */
export const ABOUT_ICONS: Record<string, { label: string; icon: LucideIcon }> = {
  BookOpen: { label: "Book", icon: BookOpen },
  Users: { label: "People", icon: Users },
  Newspaper: { label: "Newspaper", icon: Newspaper },
  GraduationCap: { label: "Graduation cap", icon: GraduationCap },
  ClipboardList: { label: "Checklist", icon: ClipboardList },
  Calendar: { label: "Calendar", icon: Calendar },
  School: { label: "School", icon: School },
  Sparkles: { label: "Sparkles", icon: Sparkles },
  Star: { label: "Star", icon: Star },
  Clock: { label: "Clock", icon: Clock },
};

/** Any key that isn't listed, such as an old typo, counts as Sparkles. */
export function aboutIconKey(key: string): string {
  return Object.hasOwn(ABOUT_ICONS, key) ? key : "Sparkles";
}
