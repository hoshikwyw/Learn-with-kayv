import { NotFoundMessage } from "@/components/layout/not-found-message";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col">
      <NotFoundMessage />
    </main>
  );
}
