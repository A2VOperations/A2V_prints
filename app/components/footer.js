"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F06800]";

const columns = [
  {
    title: "Print catalog",
    links: [
      ["All printing products", "/printing-categories"],
      ["Visiting cards", "/visiting-cards"],
      ["Banners and posters", "/banner-poster"],
      ["Custom T-shirts", "/custom-tshirts"],
      ["Flex boards and signage", "/flex-board"],
      ["Packaging and labels", "/packaging-labeling"],
      ["Mugs and drinkware", "/mugs-drinkware"],
      ["Hoodies and winterwear", "/hoodies-jackets"],
    ],
  },
  {
    title: "Design studio",
    links: [
      ["Graphic design services", "/graphics-categories"],
      ["Logo design packages", "/logo-design"],
      ["Design templates", "/template"],
      ["Online design studio", "/Editer"],
      ["Search catalog", "/search"],
    ],
  },
  {
    title: "Account and orders",
    links: [
      ["My account and orders", "/dashboard"],
      ["Saved drafts", "/drafts"],
      ["Wishlist", "/wishlist"],
      ["Shopping cart", "/cart"],
      ["Sign in", "/login"],
    ],
  },
];

// Add your real profile URLs here
const socials = [
  ["Facebook", "#"],
  ["Instagram", "#"],
  ["LinkedIn", "#"],
  ["X", "#"],
];

// Cyan, magenta, yellow, black (shown as white on dark) and brand orange
const inks = ["#00AEEF", "#EC008C", "#FFD400", "#FFFFFF", "#F06800"];

function CropMarks() {
  const corners = [
    "-top-3 -left-3 border-b border-r",
    "-top-3 -right-3 border-b border-l",
    "-bottom-3 -left-3 border-t border-r",
    "-bottom-3 -right-3 border-t border-l",
  ];
  return corners.map((c) => (
    <span
      key={c}
      aria-hidden="true"
      className={`pointer-events-none absolute h-3 w-3 border-slate-500 ${c}`}
    />
  ));
}

export default function Footer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/Editer"))
    return null;

  return (
    <footer className="w-full bg-[#10131C] text-slate-300">
      {/* Print colour bar */}
      <div aria-hidden="true" className="flex h-2">
        {inks.map((ink) => (
          <span key={ink} className="flex-1" style={{ background: ink }} />
        ))}
      </div>

      <div className="mx-auto max-w-400 px-4 pb-8 pt-14 sm:px-6 lg:px-8">
        {/* Order prompt, framed like a sheet ready for trimming */}
        <div className="relative mx-1">
          <CropMarks />
          <div className="flex flex-col gap-6 bg-white p-6 text-[#10131C] sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                Have something to print?
              </h2>
              <p className="mt-2 max-w-xl text-slate-600">
                Start from a template, or send us your artwork and we’ll help
                you get it print-ready.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/template"
                className={`rounded-md bg-[#F06800] px-6 py-3 text-center font-bold text-white transition-colors hover:bg-[#ff7d1a] ${focusRing}`}
              >
                Browse templates
              </Link>
              <a
                href="https://wa.me/919625177615"
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-md border-2 border-[#10131C] px-6 py-3 text-center font-bold transition-colors hover:bg-[#10131C] hover:text-white ${focusRing}`}
              >
                Send artwork on WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1 lg:pr-8">
            <Link href="/" className={`inline-block ${focusRing}`}>
              <img
                src="/A2V  Groups Logo.png"
                alt="A2V Prints"
                className="h-auto w-[140px] object-contain"
              />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Custom printing, graphic design, corporate apparel, packaging and
              wide-format signage.
            </p>

            <a
              href="tel:+919625177615"
              className={`mt-6 block w-fit text-2xl font-bold text-white hover:text-[#F06800] ${focusRing}`}
            >
              +91 96251 77615
            </a>
            <p className="mt-1 text-sm text-slate-400">
              Monday to Saturday, 9 AM to 8 PM IST
            </p>
            <a
              href="mailto:a2vprints.info@gmail.com"
              className={`mt-3 block w-fit text-sm underline underline-offset-4 hover:text-white ${focusRing}`}
            >
              a2vprints.info@gmail.com
            </a>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-base font-bold text-white">{col.title}</h2>
              <ul className="mt-4 space-y-3">
                {col.links.map(([name, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`text-sm text-slate-400 underline-offset-4 transition-colors hover:text-white hover:underline hover:decoration-[#F06800] hover:decoration-2 ${focusRing}`}
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
          <p suppressHydrationWarning>
            {`© ${new Date().getFullYear()} A2V Prints & Groups. All rights reserved.`}
          </p>
          <p>Pay by UPI, card or net banking.</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {socials.map(([name, href]) => (
              <li key={name}>
                <a href={href} className={`hover:text-white ${focusRing}`}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}