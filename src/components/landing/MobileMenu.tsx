"use client";

import { RiCloseLine, RiMenuLine } from "@remixicon/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LOGIN_URL } from "./links";

/**
 * Below lg the header's links and Login move into a full-screen sheet behind
 * a menu button. A modal <dialog> gives Escape-to-close, a focus trap and
 * focus returning to the button for free; the page behind stops scrolling
 * while it's open.
 */
export const MobileMenu = ({
  links,
}: {
  links: { text: string; href: string }[];
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // Land on the close button rather than the logo.
      closeButton.current?.focus();
    }
    if (!open && el.open) el.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="-mr-2 grid size-11 place-items-center justify-self-end text-ink lg:hidden"
      >
        <RiMenuLine aria-hidden="true" className="size-7" />
      </button>

      <dialog
        ref={dialog}
        aria-label="Menu"
        onClose={close}
        className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-white p-0 text-ink lg:hidden"
      >
        <div className="flex h-[76px] items-center justify-between px-6">
          <Link href="/" onClick={close}>
            <Image
              src="/logos/gladefinance.png"
              alt="Gladefinance"
              width={261}
              height={28}
              className="h-[21px] w-auto"
            />
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            ref={closeButton}
            className="-mr-2 grid size-11 place-items-center"
          >
            <RiCloseLine aria-hidden="true" className="size-7" />
          </button>
        </div>

        <nav aria-label="Main" className="px-6 pt-4 motion-safe:animate-rise">
          <ul>
            {links.map((link) => (
              <li key={link.text} className="border-b border-black/[0.06]">
                <Link
                  href={link.href}
                  onClick={close}
                  className="block py-4 text-[28px] leading-tight font-medium"
                >
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={LOGIN_URL}
            className="mt-8 flex h-[50px] items-center justify-center rounded-[7px] border border-brand-dark bg-brand text-xl font-medium text-white transition-colors hover:bg-brand-dark"
          >
            Login
          </Link>
        </nav>
      </dialog>
    </>
  );
};
