"use client";

import React, { useState } from "react";
import { Kumbh_Sans } from "next/font/google";

const kumbh = Kumbh_Sans({ subsets: ["latin"], weight: ["400", "700"] });

const ASSETS = "https://bobmatyas.github.io/fm-faq-accordion/images";

const faqCategories = [
  "All Questions",
  "Ordering & Design",
  "Shipping & Delivery",
  "Quality & Pricing",
];

const faqsData = [
  {
    category: "Ordering & Design",
    question: "What services and print categories does A2V Prints offer?",
    answer:
      "We print corporate visiting cards, custom apparel and t-shirts, wide-format flex banners, retail packaging and labels, ceramic mugs, and winterwear, and we also offer custom logo design packages.",
  },
  {
    category: "Ordering & Design",
    question: "How does the online design and ordering process work?",
    answer:
      "Pick a product, choose your specs (such as quantity, paper GSM, or fabric type), and either upload print-ready artwork or customize a template in our online editor.",
  },
  {
    category: "Shipping & Delivery",
    question: "What is your standard turnaround and shipping timeline?",
    answer:
      "Standard orders are produced and dispatched within 2 to 3 business days after design approval. We also offer express priority dispatch at checkout with 1–2 business day delivery across major metro cities.",
  },
  {
    category: "Quality & Pricing",
    question: "Do you offer bulk discounts or corporate B2B pricing?",
    answer:
      "Yes. Volume discounts apply automatically as your order quantity increases, and you can request a custom quote for large corporate or recurring orders.",
  },
  {
    category: "Ordering & Design",
    question: "How do I ensure my uploaded artwork prints clearly?",
    answer:
      'We recommend submitting high-resolution vector files (AI, EPS, PDF) or 300 DPI transparent PNG/JPG files in CMYK color mode with a standard 3mm (0.125") bleed margin. Our pre-press team checks every file before printing!',
  },
  {
    category: "Quality & Pricing",
    question: "What is your quality guarantee and reprint policy?",
    answer:
      "If your order arrives with a printing defect, color mismatch, or transit damage, we will reprint and ship a replacement at no extra cost.",
  },
  {
    category: "Shipping & Delivery",
    question: "How can I track my print order status once placed?",
    answer:
      "As soon as your order moves to our production floor, you will receive real-time SMS and email updates. Once dispatched, a live courier tracking link is provided so you can monitor delivery to your doorstep.",
  },
];

export default function HomeFaqs() {
  const [selectedCategory, setSelectedCategory] = useState("All Questions");

  const filteredFaqs =
    selectedCategory === "All Questions"
      ? faqsData
      : faqsData.filter((f) => f.category === selectedCategory);

  return (
    <section
      className={`${kumbh.className} flex justify-center bg-linear-to-b from-[hsl(273,75%,66%)] to-[hsl(240,73%,65%)] px-4 py-12 min-[1080px]:px-22.5 min-[1080px]:py-18`}
    >
      <div className="mt-27 w-full max-w-lg rounded-[25px] bg-white px-6 pb-10 pt-12 shadow-[0_30px_60px_-15px_rgba(29,30,54,0.35)] min-[1080px]:mt-0 min-[1080px]:flex min-[1080px]:w-full min-[1080px]:max-w-7xl min-[1080px]:items-center min-[1080px]:justify-between min-[1080px]:gap-12 min-[1080px]:p-0">
        <div className="shrink-0 min-[1080px]:flex min-[1080px]:items-center min-[1080px]:justify-center">
          <div className="mx-auto -mt-38.75 max-w-70 bg-[url('https://bobmatyas.github.io/fm-faq-accordion/images/bg-pattern-mobile.svg')] bg-bottom bg-no-repeat min-[1080px]:relative min-[1080px]:m-0 min-[1080px]:flex min-[1080px]:h-127.5 min-[1080px]:w-115 min-[1080px]:max-w-115 min-[1080px]:items-center min-[1080px]:bg-[url('https://bobmatyas.github.io/fm-faq-accordion/images/illustration-woman-online-desktop.svg'),url('https://bobmatyas.github.io/fm-faq-accordion/images/bg-pattern-desktop.svg')] min-[1080px]:bg-position-[-70px_center,-540px_-260px] min-[1080px]:bg-size-[100%,200%]">
            <img
              src={`${ASSETS}/illustration-woman-online-mobile.svg`}
              alt=""
              className="mx-auto mb-3.25 block min-[1080px]:hidden"
            />
            <img
              src={`${ASSETS}/illustration-box-desktop.svg`}
              alt=""
              className="pointer-events-none absolute -left-19 top-51.25 hidden min-[1080px]:block"
            />
          </div>
        </div>

        <div className="mt-6 flex-1 min-[1080px]:mt-0 min-[1080px]:py-14 min-[1080px]:pr-14">
          <h2 className="text-center text-[26px] font-bold leading-tight text-[hsl(238,29%,16%)] min-[1080px]:text-left min-[1080px]:text-[28px]">
            Frequently Asked Questions
          </h2>
          <p className="mt-2.5 text-center text-[13px] leading-relaxed text-[hsl(240,6%,50%)] min-[1080px]:text-left">
            Answers on ordering custom prints, artwork specs, bulk pricing, and
            delivery across India.
          </p>

          <div className="mb-3 mt-5 flex flex-wrap justify-center gap-2 min-[1080px]:justify-start">
            {faqCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  selectedCategory === cat
                    ? "border-[hsl(238,29%,16%)] bg-[hsl(238,29%,16%)] text-white"
                    : "border-[hsl(240,5%,91%)] bg-white text-[hsl(238,29%,16%)] hover:text-[hsl(14,88%,65%)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* key remounts the list so the first item opens after a filter change */}
          <div key={selectedCategory}>
            {filteredFaqs.map((faq, idx) => (
              <details
                key={faq.question}
                name="home-faq"
                open={idx === 0}
                className="group border-b border-[hsl(240,5%,91%)] py-3.5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm leading-normal text-[hsl(238,29%,16%)] hover:text-[hsl(14,88%,65%)] focus-visible:text-[hsl(14,88%,65%)] group-open:font-bold [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-4.5 shrink-0 bg-[url('https://bobmatyas.github.io/fm-faq-accordion/images/icon-arrow-down.svg')] bg-center bg-no-repeat transition-transform group-open:-scale-y-100"
                  />
                </summary>
                <p className="mt-2.5 text-left text-xs leading-relaxed text-[hsl(240,6%,50%)]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-7 text-center min-[1080px]:text-left">
            <h3 className="text-[15px] font-bold text-[hsl(238,29%,16%)]">
              Still have a specific question?
            </h3>
            <p className="mb-3.5 mt-1.5 text-xs leading-relaxed text-[hsl(240,6%,50%)]">
              Our print specialists are available 24/7 to help you with custom
              quotes and artwork checks.
            </p>
            <a
              href="tel:+918001234567"
              className="inline-block rounded-full bg-[hsl(14,88%,65%)] px-5.5 py-2.5 text-[13px] font-bold text-[hsl(238,29%,16%)] transition-opacity hover:opacity-90"
            >
              Contact Support
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
