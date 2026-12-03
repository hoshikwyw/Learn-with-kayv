import { asHero, getSetting } from "@/lib/site-settings";
import { shareImage } from "@/lib/share-image";

// The headline is edited in Site content, so it is read on request.
export const dynamic = "force-dynamic";

/** The picture shown when a link to the site is shared. */
export async function GET() {
  const hero = asHero(await getSetting("hero"));
  return shareImage({ title: hero.title });
}
