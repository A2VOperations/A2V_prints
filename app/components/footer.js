"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a5a0f5]";

const categoryLinks = [
  { name: "Visiting Cards", href: "/visiting-cards" },
  { name: "Logo Design Packages", href: "/logo-design" },
  { name: "Banners & Posters", href: "/banner-poster" },
  { name: "Custom T-Shirts & Apparel", href: "/custom-tshirts" },
  { name: "Flex Boards & Signages", href: "/flex-board" },
  { name: "Packaging & Labeling", href: "/packaging-labeling" },
  { name: "Mugs & Drinkware", href: "/mugs-drinkware" },
  { name: "Hoodies & Winterwear", href: "/hoodies-jackets" },
];

const companyLinks = [
  { name: "About A2V Prints", href: "#" },
  { name: "How custom printing works", href: "#" },
  { name: "Design studio & templates", href: "#" },
  { name: "Bulk & corporate quotes", href: "#" },
  { name: "Sample kit request", href: "#" },
  { name: "Customer reviews", href: "#" },
  { name: "Artwork & bleed guidelines", href: "#" },
  { name: "Careers", href: "#" },
];

const supportLinks = [
  { name: "Help center & FAQ", href: "#" },
  { name: "Track your order", href: "#" },
  { name: "Shipping & delivery", href: "#" },
  { name: "Reprint & refund policy", href: "#" },
  { name: "File preparation & DPI check", href: "#" },
  { name: "Contact us", href: "#" },
];

const legalLinks = [
  { name: "Privacy Policy", href: "#" },
  { name: "Terms of Service", href: "#" },
  { name: "Cookie Preferences", href: "#" },
  { name: "Sitemap", href: "#" },
];

const socials = [
  {
    name: "Facebook",
    href: "#",
    path: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  },
  {
    name: "X (Twitter)",
    href: "#",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    name: "Instagram",
    href: "#",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
  },
  {
    name: "LinkedIn",
    href: "#",
    path: "M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z",
  },
];

function LinkColumn({ title, links }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              className={`rounded-sm text-sm text-slate-400 underline-offset-4 transition-colors hover:text-white hover:underline ${focusRing}`}
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const pathname = usePathname();

  if (
    pathname &&
    (pathname.startsWith("/admin") || pathname.startsWith("/Editer"))
  )
    return null;

  return (
    <footer className="w-full border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-400 px-4 pb-8 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-x-10">
          {/* Brand + contact */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1 lg:pr-6">
            <Link href="/" className={`inline-block rounded-sm ${focusRing}`}>
              <img
                src="/A2V  Groups Logo.png"
                alt="A2V Prints"
                className="h-auto w-[140px] object-contain"
              />
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
              Custom printing, branding materials, corporate apparel and
              signage, from visiting cards and packaging to wide-format banners.
            </p>

            <div className="mt-6 text-sm">
              <p className="text-slate-400">Questions about an order?</p>
              <a
                href="tel:+918001234567"
                className={`mt-1 inline-block rounded-sm font-semibold text-white underline-offset-4 hover:underline ${focusRing}`}
              >
                +91 800 123 4567
              </a>
              <p className="mt-1 text-slate-400">
                Mon–Sat, 9:00 AM to 8:00 PM IST
              </p>
            </div>

            <ul className="mt-6 flex items-center gap-2">
              {socials.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    aria-label={s.name}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
                  >
                    <svg
                      aria-hidden="true"
                      className="h-[18px] w-[18px] fill-current"
                      viewBox="0 0 24 24"
                    >
                      <path d={s.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <LinkColumn title="Print catalog" links={categoryLinks} />
          <LinkColumn title="Company" links={companyLinks} />
          <LinkColumn title="Support" links={supportLinks} />
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-slate-800 pt-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p
              suppressHydrationWarning
            >{`© ${new Date().getFullYear()} A2V Prints & Groups. All rights reserved.`}</p>
            <p>Pay by UPI, card or net banking.</p>
          </div>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {legalLinks.map((link) => (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className={`rounded-sm underline-offset-4 transition-colors hover:text-white hover:underline ${focusRing}`}
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
