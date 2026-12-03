import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** A titled block on a detail page. */
export function Panel({
  title,
  count,
  description,
  flush = false,
  children,
}: {
  title: string;
  /** How many things are listed, shown after the title. */
  count?: number;
  description?: React.ReactNode;
  /** For a list whose rows run to the card's edges. */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className={flush ? "h-fit gap-0 pb-0" : "h-fit"}>
      <CardHeader className={flush ? "border-b" : undefined}>
        <CardTitle>
          <h2>
            {title}
            {count !== undefined && (
              <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                {count}
              </span>
            )}
          </h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className={flush ? "p-0" : undefined}>{children}</CardContent>
    </Card>
  );
}
