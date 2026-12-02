import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Brand } from "@/components/brand/brand";
import { copyright, siteConfig } from "@/config/site";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "./social-icons";

const SOCIALS = [
  { key: "facebook", label: "Facebook", Icon: FacebookIcon },
  { key: "instagram", label: "Instagram", Icon: InstagramIcon },
  { key: "youtube", label: "YouTube", Icon: YoutubeIcon },
] as const;

/**
 * Public-site footer. Everything comes from `siteConfig`, so a rebrand needs no
 * edits here: blank contact fields and social links are simply left out.
 */
export function SiteFooter() {
  const { contact, social, marketingNav } = siteConfig;
  const socials = SOCIALS.filter((s) => social[s.key]);

  return (
    <footer className="border-t border-border/60 bg-muted/30">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr]">
        <div className="space-y-4">
          <Brand />
          <p className="max-w-sm text-sm text-pretty text-muted-foreground">
            {siteConfig.description}
          </p>
          {socials.length > 0 && (
            <div className="flex gap-2">
              {socials.map(({ key, label, Icon }) => (
                <a
                  key={key}
                  href={social[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex size-10 items-center justify-center rounded-full border border-border/80 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-4 text-sm font-semibold">Explore</h2>
          <ul className="space-y-1 text-sm">
            {marketingNav.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/login"
                className="inline-block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                Sign in
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-sm font-semibold">Contact</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {contact.email && (
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-start gap-2.5 py-1.5 transition-colors hover:text-foreground"
                >
                  <Mail className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="break-all">{contact.email}</span>
                </a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                  className="flex items-start gap-2.5 py-1.5 transition-colors hover:text-foreground"
                >
                  <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {contact.phone}
                </a>
              </li>
            )}
            {contact.address && (
              <li className="flex items-start gap-2.5 py-1.5">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{contact.address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-6 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{copyright()}</p>
          <p>{siteConfig.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
