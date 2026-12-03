/** A full-page message for when there is nothing else to show. */
export function StatusMessage({
  title,
  children,
  actions,
}: {
  title: string;
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-20">
      <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">
        {title}
      </h1>
      <div className="mt-4 text-pretty leading-relaxed text-muted-foreground md:text-lg">
        {children}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
    </div>
  );
}
