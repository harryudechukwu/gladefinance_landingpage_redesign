import Image from "next/image";
import Link from "next/link";
import { LOGIN_URL } from "./links";
import { MobileMenu } from "./MobileMenu";

const LINKS = [
  { text: "Solutions", href: "#solutions" },
  { text: "Industries", href: "#industries" },
  { text: "Developers", href: "#developers" },
  { text: "Company", href: "#company" },
];

export const SiteNav = () => (
  <header className="mx-auto grid h-[76px] w-full max-w-[1440px] grid-cols-[1fr_auto] items-center px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-[72px]">
    <Link href="/" className="justify-self-start">
      <Image
        src="/logos/gladefinance.png"
        alt="Gladefinance"
        width={261}
        height={28}
        preload
        className="h-[21px] w-auto lg:h-[25px]"
      />
    </Link>

    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-8">
        {LINKS.map((link) => (
          <li key={link.text}>
            <Link
              href={link.href}
              className="text-xl text-muted transition-colors hover:text-ink"
            >
              {link.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>

    <Link
      href={LOGIN_URL}
      className="hidden h-[42px] items-center justify-self-end rounded-[7px] border border-brand-dark bg-brand px-9 text-xl font-medium text-white transition-colors hover:bg-brand-dark lg:inline-flex"
    >
      Login
    </Link>

    <MobileMenu links={LINKS} />
  </header>
);
