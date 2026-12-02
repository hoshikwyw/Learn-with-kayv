import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** A titled list on a dashboard home page, with a link to the full page. */
export function SectionCard({
  title,
  description,
  href,
  linkLabel = "View all",
  children,
}: {
  title: string;
  description?: string;
  href: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="h-fit gap-0 pb-0">
      <CardHeader className="border-b px-5">
        <CardTitle className="font-semibold">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        <CardAction className="-my-1 pointer-coarse:-my-2.5">
          <Link
            href={href}
            className="inline-flex items-center gap-1 rounded-md py-1 text-sm font-medium text-primary pointer-coarse:py-2.5 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {linkLabel}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}
