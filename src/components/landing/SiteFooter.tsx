import {
  RiInstagramLine,
  RiLinkedinBoxFill,
  RiTwitterXFill,
} from "@remixicon/react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";

// Columns from gladefinance.co's footer. Product items jump to the features
// section on this page.
// TODO: real URLs for the company and resources pages and social profiles;
// the main site doesn't link them yet.
const COLUMNS = [
  {
    title: "Product",
    links: [
      "Trade Financing",
      "Global Payments",
      "Smart Yield",
      "Smart Invoicing",
      "Card & Expense",
      "Seamless API",
    ].map((text) => ({ text, href: "#features" })),
  },
  {
    title: "Company",
    links: ["About Us", "Careers", "Partners", "Press", "Contact"].map(
      (text) => ({ text, href: "#" }),
    ),
  },
  {
    title: "Resources",
    links: [
      "Help Center",
      "Blog",
      "Developer Docs",
      "API Status",
      "Security",
    ].map((text) => ({ text, href: "#" })),
  },
];

const SOCIALS = [
  { name: "X (Twitter)", Icon: RiTwitterXFill },
  { name: "LinkedIn", Icon: RiLinkedinBoxFill },
  { name: "Instagram", Icon: RiInstagramLine },
];

// Cached so the page can still be prerendered; refreshed daily, so the year
// rolls over on its own.
async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export const SiteFooter = async () => {
  const year = await getCurrentYear();
  return (
    <footer className="border-t border-black/[0.06] bg-[#f8f8f7]">
      <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-6 py-16 lg:grid-cols-[1fr_auto] lg:gap-24 lg:px-[72px] lg:py-20">
        <div>
          <Link href="/" className="inline-block">
            <Image
              src="/logos/gladefinance.png"
              alt="Gladefinance"
              width={261}
              height={28}
              className="h-[21px] w-auto lg:h-[25px]"
            />
          </Link>
          <p className="mt-4 max-w-[320px] font-inter text-[15px] leading-[1.5] text-muted">
            The onchain infrastructure for instant global trade finance.
          </p>
          <ul
            aria-label="Social media"
            className="mt-6 flex items-center gap-5"
          >
            {SOCIALS.map(({ name, Icon }) => (
              <li key={name}>
                <Link
                  href="#"
                  aria-label={name}
                  className="text-muted transition-colors hover:text-ink"
                >
                  <Icon aria-hidden="true" className="size-5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-10 gap-y-12 sm:grid-cols-3 lg:gap-x-20"
        >
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="text-lg font-semibold text-ink">{column.title}</h2>
              <ul className="mt-4 space-y-3 font-inter text-[15px]">
                {column.links.map((link) => (
                  <li key={link.text}>
                    <Link
                      href={link.href}
                      className="text-muted transition-colors hover:text-ink"
                    >
                      {link.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-black/[0.06]">
        <p className="mx-auto w-full max-w-[1440px] px-6 py-6 font-inter text-[13px] text-muted lg:px-[72px]">
          © {year} Gladefinance. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
