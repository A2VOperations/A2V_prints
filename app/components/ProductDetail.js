"use client";

import React, { useState, useEffect, Suspense, useMemo, useRef } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useDatabaseData } from "../lib/useDatabaseData";
import { addToCart, compressImageForStorage } from "../lib/cartWishlist";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useNavigation } from "../../components/NavigationProvider";

const singleProductCache = new Map();
const inFlightSingleProduct = new Map();

/* -------------------------------------------------------------------------- */
/*  Design tokens + small UI helpers                                          */
/* -------------------------------------------------------------------------- */

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5348e2]";

const fieldLabel = "text-sm font-semibold text-slate-900";

const primaryBtn = `inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5348e2] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#4339c9] ${focusRing}`;
const secondaryBtn = `inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50 ${focusRing}`;

const selectClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm font-medium text-slate-900 focus:border-[#5348e2] focus:outline-none focus:ring-2 focus:ring-[#5348e2]/30";

const icons = {
  upload: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12",
  cart: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
  left: "M15 19l-7-7 7-7",
  right: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  arrowRight: "M5 12h14m-6-6l6 6-6 6",
  arrowLeft: "M19 12H5m6-6l-6 6 6 6",
  file: "M7 3h7l5 5v13H7zM14 3v5h5",
  check: "M5 13l4 4L19 7",
  template: "M4 5h16v4H4zM4 13h6v6H4zM14 13h6v6h-6z",
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={icons[name]} />
    </svg>
  );
}

function Badge({ children }) {
  return (
    <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">
      {children}
    </span>
  );
}

const choiceLabel = (c) => (typeof c === "object" ? c.label : c);
const choiceMod = (c) =>
  typeof c === "object" && c.priceModifier ? Number(c.priceModifier) : 0;

function ChoiceMod({ mod }) {
  return mod > 0 ? (
    <span className="text-sm font-semibold tabular-nums text-slate-900">
      +₹{mod}
    </span>
  ) : (
    <span className="text-sm text-slate-400">Included</span>
  );
}

function renderFormattedDescription(
  text,
  fallback = "Make a lasting impression with premium quality prints and custom branding.",
) {
  const content = text || fallback;
  if (!content) return null;
  const lines = content
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const hasBullets = lines.some(
    (l) => l.startsWith("•") || l.startsWith("-") || l.startsWith("*"),
  );

  if (hasBullets) {
    return (
      <ul className="mt-4 space-y-2">
        {lines.map((line, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 text-base leading-relaxed text-slate-700"
          >
            <span
              aria-hidden="true"
              className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
            />
            <span>{line.replace(/^[•\-\*]\s*/, "")}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      {lines.map((line, idx) => (
        <p key={idx} className="text-base leading-relaxed text-slate-600">
          {line}
        </p>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Upload zone (used by both the graphic-service and print upload flows)     */
/* -------------------------------------------------------------------------- */

function UploadZone({ files, urls, onBrowse, onRemove, onClear, hint }) {
  if (files.length === 0) {
    return (
      <button
        type="button"
        onClick={onBrowse}
        className={`flex w-full flex-col items-center rounded-xl border border-dashed border-slate-300 px-6 py-9 text-center transition-colors hover:border-[#5348e2] hover:bg-slate-50 ${focusRing}`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <Icon name="upload" />
        </span>
        <span className="mt-3 text-sm font-semibold text-slate-900">
          Choose files to upload
        </span>
        <span className="mt-1 text-sm text-slate-500">{hint}</span>
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200">
      <ul className="divide-y divide-slate-200">
        {files.map((file, idx) => {
          const imgUrl = urls[idx];
          return (
            <li key={idx} className="flex items-center gap-3 p-3">
              {imgUrl ? (
                <img
                  src={imgUrl}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <Icon name="file" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">
                  {idx === 0 ? "Front" : "Back"}
                </p>
                <p className="truncate text-sm font-semibold text-slate-900">
                  {file.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 ${focusRing}`}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-3 py-2.5">
        {files.length < 2 ? (
          <button
            type="button"
            onClick={onBrowse}
            className={`rounded-md px-1 text-sm font-semibold text-[#5348e2] hover:text-[#4339c9] ${focusRing}`}
          >
            Add a second file
          </button>
        ) : (
          <span className="text-sm text-slate-500">
            Maximum of 2 files added
          </span>
        )}
        <button
          type="button"
          onClick={onClear}
          className={`rounded-md px-1 text-sm font-medium text-slate-500 hover:text-rose-700 ${focusRing}`}
        >
          Clear all
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  One configurable option (dropdown / radio / checkbox / pills)             */
/* -------------------------------------------------------------------------- */

function CustomOptionField({ opt, idx, selection, onChange }) {
  const rawType = (opt.type || "dropdown").toLowerCase();
  const isDropdown = rawType.includes("dropdown") || rawType === "select";
  const isRadio = rawType.includes("radio") && !rawType.includes("multi");
  const isCheckbox = rawType.includes("checkbox") || rawType.includes("check");
  const isMultiPills =
    rawType.includes("multi-pills") ||
    rawType.includes("multi-pill") ||
    (rawType.includes("multi") && !isCheckbox);
  const isMulti = isCheckbox || isMultiPills;
  const choices = opt.choices || [];
  const labelId = `custom-opt-${idx}`;

  const toggle = (label) => {
    const list = Array.isArray(selection)
      ? selection
      : selection
        ? [selection]
        : [];
    onChange(
      list.includes(label)
        ? list.filter((item) => item !== label)
        : [...list, label],
    );
  };

  const rowClass = (active) =>
    `flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#5348e2] ${
      active
        ? "border-[#5348e2] bg-[#5348e2]/5"
        : "border-slate-200 hover:border-slate-300"
    }`;

  return (
    <div role="group" aria-labelledby={labelId}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p id={labelId} className={fieldLabel}>
          {opt.name || `Option ${idx + 1}`}
        </p>
        <div className="flex items-center gap-3 text-xs">
          {isMulti && <span className="text-slate-500">Select multiple</span>}
          {opt.required && (
            <span className="font-medium text-orange-700">Required</span>
          )}
        </div>
      </div>

      {isDropdown ? (
        <select
          aria-labelledby={labelId}
          value={
            typeof selection === "string" ? selection : selection?.[0] || ""
          }
          onChange={(e) => onChange(e.target.value)}
          className={selectClass}
        >
          {choices.map((c, cIdx) => {
            const label = choiceLabel(c);
            const mod = choiceMod(c);
            return (
              <option key={cIdx} value={label}>
                {label} {mod > 0 ? `(+₹${mod})` : ""}
              </option>
            );
          })}
        </select>
      ) : isCheckbox || isRadio ? (
        <div className="space-y-2">
          {choices.map((c, cIdx) => {
            const label = choiceLabel(c);
            const active = isCheckbox
              ? Array.isArray(selection)
                ? selection.includes(label)
                : selection === label
              : selection === label;
            return (
              <label key={cIdx} className={rowClass(active)}>
                <span className="flex items-center gap-3">
                  <input
                    type={isCheckbox ? "checkbox" : "radio"}
                    name={isRadio ? `custom_opt_${idx}` : undefined}
                    checked={active}
                    onChange={() =>
                      isCheckbox ? toggle(label) : onChange(label)
                    }
                    className="h-4 w-4 accent-[#5348e2]"
                  />
                  <span className="font-medium text-slate-900">{label}</span>
                </span>
                <ChoiceMod mod={choiceMod(c)} />
              </label>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {choices.map((c, cIdx) => {
            const label = choiceLabel(c);
            const mod = choiceMod(c);
            const active = isMulti
              ? Array.isArray(selection) && selection.includes(label)
              : selection === label;
            return (
              <button
                key={cIdx}
                type="button"
                aria-pressed={active}
                onClick={() => (isMulti ? toggle(label) : onChange(label))}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${focusRing} ${
                  active
                    ? "border-[#5348e2] bg-[#5348e2]/5 text-slate-900"
                    : "border-slate-200 text-slate-700 hover:border-slate-300"
                }`}
              >
                {isMulti && active && (
                  <Icon name="check" className="h-3.5 w-3.5 text-[#5348e2]" />
                )}
                {label}
                {mod > 0 && (
                  <span className="text-xs font-semibold tabular-nums text-slate-500">
                    +₹{mod}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

function ProductDetailInner({
  category: propCategory,
  id: propId,
  initialCategory = null,
  initialProduct = null,
  initialRecommendations = [],
}) {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { startNavigating } = useNavigation();
  const {
    graphicServicesList,
    printingServicesList,
    printingCategories,
    graphicCategories,
  } = useDatabaseData();

  const categoryKey = propCategory || params?.category || "visiting-cards";
  const productId =
    propId || params?.id || searchParams?.get("product") || categoryKey || "1";
  const cacheKey = `${categoryKey}:${productId}`;

  const [dbProduct, setDbProduct] = useState(
    () => initialProduct || singleProductCache.get(cacheKey) || null,
  );

  useEffect(() => {
    if (!productId || initialProduct || singleProductCache.has(cacheKey))
      return;

    let promise = inFlightSingleProduct.get(cacheKey);
    if (!promise) {
      promise = fetch(
        `/api/products/${encodeURIComponent(productId)}?category=${encodeURIComponent(categoryKey)}`,
      )
        .then((res) => res.json())
        .then((json) => {
          if (json?.success && json?.data) {
            singleProductCache.set(cacheKey, json.data);
            return json.data;
          }
          return null;
        })
        .finally(() => {
          inFlightSingleProduct.delete(cacheKey);
        });
      inFlightSingleProduct.set(cacheKey, promise);
    }

    let isMounted = true;
    promise
      .then((data) => {
        if (isMounted && data) {
          setDbProduct(data);
        }
      })
      .catch((err) =>
        console.warn("Failed to fetch single product from database:", err),
      );

    return () => {
      isMounted = false;
    };
  }, [productId, categoryKey, cacheKey, initialProduct]);

  const allList = [...graphicServicesList, ...printingServicesList];
  const matchedService =
    allList.find(
      (s) =>
        String(s.categorySlug || "").toLowerCase() ===
          String(categoryKey).toLowerCase() &&
        (String(s.id).toLowerCase() === String(productId).toLowerCase() ||
          String(s.numericId) === String(productId) ||
          String(s.slug || "").toLowerCase() ===
            String(productId).toLowerCase()),
    ) ||
    (!categoryKey
      ? allList.find(
          (s) =>
            String(s.id).toLowerCase() === String(productId).toLowerCase() ||
            String(s._id) === String(productId),
        )
      : null);

  const matchedGraphicService =
    matchedService && matchedService.serviceType === "graphic"
      ? matchedService
      : null;

  const dynamicCatInfo = matchedGraphicService
    ? {
        name: matchedGraphicService.categoryName,
        link: `/${matchedGraphicService.categorySlug}`,
        qualityLabel:
          matchedGraphicService.qualityLabel || "Quality / Package Tier",
        styleLabel: matchedGraphicService.styleLabel || "Style / Delivery",
        defaultQtyOptions: Array.isArray(
          matchedGraphicService.defaultQtyOptions,
        )
          ? matchedGraphicService.defaultQtyOptions
          : [],
        defaultQualityOptions: Array.isArray(
          matchedGraphicService.defaultQualityOptions,
        )
          ? matchedGraphicService.defaultQualityOptions
          : [],
        defaultStyleOptions: Array.isArray(
          matchedGraphicService.defaultStyleOptions,
        )
          ? matchedGraphicService.defaultStyleOptions
          : [],
        defaultSpecs: Array.isArray(matchedGraphicService.defaultSpecs)
          ? matchedGraphicService.defaultSpecs
          : [],
      }
    : null;

  const allCategories = [
    ...(printingCategories || []),
    ...(graphicCategories || []),
  ];
  const dbCategory =
    initialCategory ||
    allCategories.find(
      (c) =>
        String(c.slug || "").toLowerCase() ===
          String(categoryKey).toLowerCase() ||
        String(c.id || "").toLowerCase() === String(categoryKey).toLowerCase(),
    );

  const isGraphicCategory = Boolean(
    matchedGraphicService ||
    (dbCategory && dbCategory.serviceType === "graphic") ||
    (graphicCategories &&
      graphicCategories.some(
        (c) =>
          String(c.slug || c.id || "").toLowerCase() ===
          String(categoryKey).toLowerCase(),
      )),
  );

  const catInfo = dynamicCatInfo || {
    name: dbCategory?.name || "",
    link: dbCategory?.slug ? `/${dbCategory.slug}` : "/",
    products: Array.isArray(dbCategory?.products) ? dbCategory.products : [],
    qualityLabel: dbCategory?.qualityLabel || "",
    styleLabel: dbCategory?.styleLabel || "",
    defaultQtyOptions: Array.isArray(dbCategory?.defaultQtyOptions)
      ? dbCategory.defaultQtyOptions
      : [],
    defaultQualityOptions: Array.isArray(dbCategory?.defaultQualityOptions)
      ? dbCategory.defaultQualityOptions
      : [],
    defaultStyleOptions: Array.isArray(dbCategory?.defaultStyleOptions)
      ? dbCategory.defaultStyleOptions
      : [],
    defaultSpecs: Array.isArray(dbCategory?.defaultSpecs)
      ? dbCategory.defaultSpecs
      : [],
  };

  const activeFaqs = Array.isArray(dbCategory?.faqs) ? dbCategory.faqs : [];
  const productList = catInfo.products || [];
  const staticProduct = matchedService
    ? {
        ...matchedService,
        id: matchedService.id,
        title: matchedService.title || matchedService.name || "",
        price: matchedService.price || "",
        description: matchedService.description || matchedService.desc || "",
        image: matchedService.image || "",
        images: Array.isArray(matchedService.images)
          ? matchedService.images
          : [],
        badge: matchedService.badge || "",
      }
    : productList.find(
        (p) =>
          String(p.id) === String(productId) ||
          String(p.numericId) === String(productId),
      ) ||
      productList[0] ||
      {};

  const product = dbProduct
    ? {
        ...staticProduct,
        ...dbProduct,
        title: dbProduct.title || dbProduct.name || staticProduct.title,
        description:
          dbProduct.description || dbProduct.desc || staticProduct.description,
      }
    : staticProduct;

  const effectiveQtyOptions = useMemo(() => {
    if (
      product.quantityTiers &&
      Array.isArray(product.quantityTiers) &&
      product.quantityTiers.length > 0
    ) {
      return product.quantityTiers;
    }
    return (
      Array.isArray(catInfo.defaultQtyOptions) ? catInfo.defaultQtyOptions : []
    ).map((q) => (typeof q === "string" ? { label: q, priceModifier: 0 } : q));
  }, [product.quantityTiers, catInfo.defaultQtyOptions]);

  const effectiveQualityOptions = useMemo(() => {
    if (
      product.qualityOptions &&
      Array.isArray(product.qualityOptions) &&
      product.qualityOptions.length > 0
    ) {
      return product.qualityOptions;
    }
    return catInfo.defaultQualityOptions || [];
  }, [product.qualityOptions, catInfo.defaultQualityOptions]);

  const effectiveStyleOptions = useMemo(() => {
    if (
      product.styleOptions &&
      Array.isArray(product.styleOptions) &&
      product.styleOptions.length > 0
    ) {
      return product.styleOptions;
    }
    return catInfo.defaultStyleOptions || [];
  }, [product.styleOptions, catInfo.defaultStyleOptions]);

  const effectiveSpecs = useMemo(() => {
    if (
      product.specifications &&
      Array.isArray(product.specifications) &&
      product.specifications.length > 0
    ) {
      return product.specifications;
    }
    return catInfo.defaultSpecs || [];
  }, [product.specifications, catInfo.defaultSpecs]);

  const effectiveCustomOptions = useMemo(() => {
    return Array.isArray(product.customOptions) ? product.customOptions : [];
  }, [product.customOptions]);

  const [selectedQty, setSelectedQty] = useState(() => {
    const first =
      Array.isArray(catInfo.defaultQtyOptions) && catInfo.defaultQtyOptions[0];
    return typeof first === "object" ? first?.label || "" : first || "";
  });
  const [selectedQuality, setSelectedQuality] = useState(
    () =>
      (Array.isArray(catInfo.defaultQualityOptions) &&
        catInfo.defaultQualityOptions[0]?.id) ||
      "",
  );
  const [selectedStyle, setSelectedStyle] = useState(
    () =>
      (Array.isArray(catInfo.defaultStyleOptions) &&
        catInfo.defaultStyleOptions[0]?.id) ||
      "",
  );
  const [selectedCustomOptions, setSelectedCustomOptions] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]); // Up to 2 File objects
  const [uploadedImageUrls, setUploadedImageUrls] = useState([]); // Up to 2 preview data URLs
  const uploadedImageUrl = uploadedImageUrls[0] || null;
  const [orderPathway, setOrderPathway] = useState("choose"); // 'choose' | 'upload'
  const fileInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState("Description");
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [categoryKey, productId]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    if (
      effectiveQtyOptions.length > 0 &&
      !effectiveQtyOptions.some(
        (q) => (typeof q === "object" ? q.label : q) === selectedQty,
      )
    ) {
      const first = effectiveQtyOptions[0];
      setSelectedQty(typeof first === "object" ? first.label : first);
    }
    if (
      effectiveQualityOptions.length > 0 &&
      !effectiveQualityOptions.some((q) => q.id === selectedQuality)
    ) {
      setSelectedQuality(effectiveQualityOptions[0].id);
    }
    if (
      effectiveStyleOptions.length > 0 &&
      !effectiveStyleOptions.some((s) => s.id === selectedStyle)
    ) {
      setSelectedStyle(effectiveStyleOptions[0].id);
    }
    if (effectiveCustomOptions.length > 0) {
      setSelectedCustomOptions((prev) => {
        const next = { ...prev };
        let changed = false;
        effectiveCustomOptions.forEach((opt, idx) => {
          if (!next[idx] && opt.choices && opt.choices.length > 0) {
            next[idx] = opt.choices[0].label;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [
    effectiveQtyOptions,
    effectiveQualityOptions,
    effectiveStyleOptions,
    effectiveCustomOptions,
    selectedQty,
    selectedQuality,
    selectedStyle,
  ]);

  const calculatedTotalPrice = useMemo(() => {
    let base = Number(product.numericPrice);
    if (!base && product.price) {
      const match = product.price.toString().replace(/[^0-9.]/g, "");
      base = match ? parseFloat(match) : 249;
    }
    if (!base || isNaN(base)) base = 249;

    const selectedQtyObj = effectiveQtyOptions.find(
      (q) => (typeof q === "object" ? q.label : q) === selectedQty,
    );
    const qtyMod =
      selectedQtyObj &&
      typeof selectedQtyObj === "object" &&
      selectedQtyObj.priceModifier
        ? Number(selectedQtyObj.priceModifier)
        : 0;

    const selectedQualityObj = effectiveQualityOptions.find(
      (q) => q.id === selectedQuality,
    );
    const qualityMod = selectedQualityObj?.priceModifier
      ? Number(selectedQualityObj.priceModifier)
      : 0;

    const selectedStyleObj = effectiveStyleOptions.find(
      (s) => s.id === selectedStyle,
    );
    const styleMod = selectedStyleObj?.priceModifier
      ? Number(selectedStyleObj.priceModifier)
      : 0;

    let customMod = 0;
    effectiveCustomOptions.forEach((opt, idx) => {
      const rawType = (opt.type || "dropdown").toLowerCase();
      const isMulti = rawType.includes("multi") || rawType.includes("checkbox");
      const sel = selectedCustomOptions[idx];

      if (isMulti && Array.isArray(sel)) {
        sel.forEach((choiceLabel) => {
          const choiceObj = (opt.choices || []).find(
            (c) => (typeof c === "object" ? c.label : c) === choiceLabel,
          );
          if (choiceObj && choiceObj.priceModifier) {
            customMod += Number(choiceObj.priceModifier) || 0;
          }
        });
      } else {
        const choiceLabel =
          typeof sel === "string" ? sel : Array.isArray(sel) ? sel[0] : "";
        const choiceObj = (opt.choices || []).find(
          (c) => (typeof c === "object" ? c.label : c) === choiceLabel,
        );
        if (choiceObj && choiceObj.priceModifier) {
          customMod += Number(choiceObj.priceModifier) || 0;
        }
      }
    });

    return base + qtyMod + qualityMod + styleMod + customMod;
  }, [
    product,
    effectiveQtyOptions,
    effectiveQualityOptions,
    effectiveStyleOptions,
    effectiveCustomOptions,
    selectedQty,
    selectedQuality,
    selectedStyle,
    selectedCustomOptions,
  ]);
  const currentProductId = String(product?.id || "");
  const sameCategoryRecommendations = useMemo(() => {
    if (initialRecommendations && initialRecommendations.length > 0) {
      return initialRecommendations;
    }
    const allKnown = [
      ...(graphicServicesList || []),
      ...(printingServicesList || []),
    ];
    const list = allKnown.filter(
      (item) =>
        String(item.categorySlug || "").toLowerCase() ===
          String(categoryKey).toLowerCase() &&
        String(item.id) !== String(currentProductId) &&
        String(item.numericId) !== String(currentProductId),
    );
    if (list.length > 0) return list.slice(0, 4);
    return allKnown
      .filter((item) => String(item.id) !== String(currentProductId))
      .slice(0, 4);
  }, [
    initialRecommendations,
    graphicServicesList,
    printingServicesList,
    categoryKey,
    currentProductId,
  ]);

  const getProductGallery = (prod) => {
    if (prod.images && Array.isArray(prod.images) && prod.images.length > 0) {
      return prod.images;
    }
    const mainImg =
      prod.image ||
      "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80";
    return [mainImg];
  };

  const galleryImages = getProductGallery(product);
  const currentImage = galleryImages[activeImageIndex] || product.image;

  const handlePrevImage = () => {
    setActiveImageIndex(
      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length,
    );
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
  };

  const [currentUser, setCurrentUser] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user || null))
      .catch(() => setCurrentUser(null));
  }, []);

  const showProductToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2500);
  };

  const handleAddToCart = () => {
    if (
      orderPathway === "upload" &&
      uploadedFiles.length === 0 &&
      !isGraphicCategory
    ) {
      if (
        !confirm(
          "You have not attached a custom design file yet. Do you want to continue adding this item to your cart?",
        )
      ) {
        return;
      }
    }
    const userId = currentUser ? currentUser.id : null;
    const qualityObj = effectiveQualityOptions.find(
      (q) => q.id === selectedQuality,
    );
    const styleObj = effectiveStyleOptions.find((s) => s.id === selectedStyle);
    const customSelectionsList = effectiveCustomOptions.map((opt, idx) => {
      const rawType = (opt.type || "dropdown").toLowerCase();
      const isMulti = rawType.includes("multi") || rawType.includes("checkbox");
      const sel = selectedCustomOptions[idx];
      let choiceVal = "";
      if (isMulti && Array.isArray(sel)) {
        choiceVal = sel.length > 0 ? sel.join(", ") : "None";
      } else {
        choiceVal =
          typeof sel === "string" ? sel : opt.choices?.[0]?.label || "";
      }
      return {
        name: opt.name || "Option",
        choice: choiceVal,
      };
    });
    const itemPayload = {
      productId: product.id || product.numericId || "1",
      title: product.title,
      price: `₹${calculatedTotalPrice.toLocaleString("en-IN")}`,
      numericPrice: calculatedTotalPrice,
      image: uploadedImageUrl || product.image,
      category: categoryKey,
      qtyOption: isGraphicCategory ? "1 Custom Design Service" : selectedQty,
      quality: isGraphicCategory
        ? uploadedFiles.length > 0
          ? `Uploaded Files (${uploadedFiles.length}): ${uploadedFiles.map((f) => f.name).join(", ")}`
          : "Custom Artwork Requirement"
        : qualityObj
          ? qualityObj.title
          : selectedQuality,
      style: isGraphicCategory
        ? "Custom Design Requirement"
        : styleObj
          ? styleObj.title
          : selectedStyle,
      customSelections: customSelectionsList,
      quantity: 1,
      uploadedFile:
        uploadedFiles.length > 0
          ? uploadedFiles.map((f) => f.name).join(" | ")
          : null,
      uploadedFiles: uploadedFiles.map((f) => f.name),
      uploadedImageUrl: uploadedImageUrl || null,
      uploadedImageUrls: uploadedImageUrls.filter(Boolean),
      orderPathway:
        uploadedFiles.length > 0 || orderPathway === "upload"
          ? "Upload Custom Design"
          : "Browse Studio Templates",
    };
    addToCart(userId, itemPayload);
    if (userId !== null) {
      addToCart(null, itemPayload);
    }
    showProductToast("Added to cart. Redirecting…");
    setTimeout(() => {
      router.push("/cart");
    }, 700);
  };

  const handleRemoveFile = (indexToRemove) => {
    setUploadedFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setUploadedImageUrls((prev) =>
      prev.filter((_, idx) => idx !== indexToRemove),
    );
  };

  const handleClearFiles = () => {
    setUploadedFiles([]);
    setUploadedImageUrls([]);
  };

  const handleUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    } else {
      alert(
        `Opening File Uploader for "${product.title}"...\nSelected Quantity: ${selectedQty}\nQuality ID: ${selectedQuality}\nStyle ID: ${selectedStyle}`,
      );
    }
  };

  const handleOnlineEditor = () => {
    try {
      startNavigating();
      if (typeof window !== "undefined") {
        const qualityObj = effectiveQualityOptions.find(
          (q) => q.id === selectedQuality,
        );
        const styleObj = effectiveStyleOptions.find(
          (s) => s.id === selectedStyle,
        );
        const customSelectionsObj = {};
        effectiveCustomOptions.forEach((opt, idx) => {
          const name = opt.name || `Option_${idx}`;
          customSelectionsObj[name] =
            selectedCustomOptions[idx] || opt.choices?.[0]?.label || "";
        });

        sessionStorage.setItem(
          "a2v_product_options",
          JSON.stringify({
            productId: product.id || product.numericId || "1",
            productTitle: product.title,
            categoryKey,
            qualityLabel: catInfo.qualityLabel || "Quality / Stock",
            styleLabel: catInfo.styleLabel || "Style / Printing",
            effectiveQtyOptions,
            effectiveQualityOptions,
            effectiveStyleOptions,
            effectiveCustomOptions,
            selectedQty,
            selectedQuality: qualityObj
              ? qualityObj.title || qualityObj.id
              : selectedQuality,
            selectedStyle: styleObj
              ? styleObj.title || styleObj.id
              : selectedStyle,
            customSelections: customSelectionsObj,
            selectedPrice: calculatedTotalPrice,
            formattedPrice: `₹${calculatedTotalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          }),
        );
      }
    } catch (e) {}
    router.push(`/template/${categoryKey || "visiting-cards"}`);
  };

  const isProductDataLoading = !initialProduct && !dbProduct && !matchedService;
  if (!isMounted || isProductDataLoading) {
    return <LoadingSpinner />;
  }

  const catalogHref = `/${matchedGraphicService ? matchedGraphicService.categorySlug : categoryKey}`;
  const hasOptionMarkup =
    calculatedTotalPrice > (Number(product.numericPrice) || 249);
  const tabs = ["Description", "Paper & Specs", "Shipping Info"];

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const selected = files.slice(0, 2);
      setUploadedFiles((prevFiles) => {
        return files.length >= 2
          ? selected
          : [...prevFiles, ...selected].slice(0, 2);
      });
      for (let idx = 0; idx < selected.length; idx++) {
        const file = selected[idx];
        try {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("folder", "a2v_customer_uploads");
          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          if (data.success && data.url) {
            setUploadedImageUrls((prevUrls) => {
              const updated = [...(prevUrls || [])];
              updated[idx] = data.url;
              return updated;
            });
            continue;
          }
        } catch (err) {
          console.error("Customer file upload to Cloudinary error:", err);
        }
        if (file.type && file.type.startsWith("image/")) {
          compressImageForStorage(file, 600, 600, 0.65).then(
            (compressedUrl) => {
              setUploadedImageUrls((prevUrls) => {
                const updated = [...(prevUrls || [])];
                updated[idx] = compressedUrl;
                return updated;
              });
            },
          );
        } else {
          setUploadedImageUrls((prevUrls) => {
            const updated = [...(prevUrls || [])];
            updated[idx] = null;
            return updated;
          });
        }
      }
      const names = selected.map((f) => f.name).join(", ");
      showProductToast(`Attached "${names}" to your order`);
    }
  };

  return (
    <div className="min-h-screen bg-white py-8 sm:py-12">
      <div className="mx-auto max-w-400 px-4 sm:px-6 lg:px-8">
        <Link
          href={catInfo.link}
          className={`inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 ${focusRing}`}
        >
          <Icon name="arrowLeft" className="h-4 w-4" />
          Back to {catInfo.name || "catalog"}
        </Link>

        {/* ------------------------------------------------------------------ */}
        {/*  Product: gallery + purchase panel                                  */}
        {/* ------------------------------------------------------------------ */}
        <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Gallery */}
          <div className="select-none lg:sticky lg:top-24 lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100">
              {product.badge && (
                <span className="absolute left-4 top-4 z-10">
                  <Badge>{product.badge}</Badge>
                </span>
              )}

              <img
                key={currentImage}
                src={currentImage}
                alt={`${product.title} - view ${activeImageIndex + 1}`}
                className="h-full w-full object-contain"
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                    className={`absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:text-[#5348e2] ${focusRing}`}
                  >
                    <Icon name="left" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    className={`absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:text-[#5348e2] ${focusRing}`}
                  >
                    <Icon name="right" className="h-4 w-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/70 px-2.5 py-1 text-xs font-medium tabular-nums text-white">
                    {activeImageIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-3 flex items-center gap-2.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {galleryImages.map((imgUrl, idx) => {
                  const active = activeImageIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Show image ${idx + 1}`}
                      aria-current={active}
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100 transition-opacity ${focusRing} ${
                        active
                          ? "ring-2 ring-[#5348e2]"
                          : "opacity-70 ring-1 ring-slate-200 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Purchase panel */}
          <div className="lg:col-span-6">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {product.title}
            </h1>
            {renderFormattedDescription(product.description)}

            <div className="mt-6 flex items-end justify-between gap-6 border-y border-slate-200 py-5">
              <div>
                <p className="text-sm text-slate-500">Total price</p>
                <p className="mt-0.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
                  ₹{calculatedTotalPrice.toLocaleString("en-IN")}
                </p>
                {hasOptionMarkup && (
                  <p className="mt-0.5 text-sm text-slate-500">
                    Includes selected options
                  </p>
                )}
              </div>
              <p className="max-w-[13rem] text-right text-sm text-slate-500">
                Updates as you change quantity and options.
              </p>
            </div>

            <div className="mt-8">
              {isGraphicCategory ? (
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <p className={fieldLabel}>Upload your design or brief</p>
                    <span className="text-sm tabular-nums text-slate-500">
                      {uploadedFiles.length} of 2 files
                    </span>
                  </div>
                  <UploadZone
                    files={uploadedFiles}
                    urls={uploadedImageUrls}
                    onBrowse={handleUpload}
                    onRemove={handleRemoveFile}
                    onClear={handleClearFiles}
                    hint="Front and back photos, PDF, AI, PSD, PNG, JPG or a ZIP brief."
                  />
                </div>
              ) : orderPathway === "choose" ? (
                <div>
                  <p className={fieldLabel}>
                    How would you like to design this?
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setOrderPathway("upload")}
                      className={`group flex flex-col items-start rounded-xl border border-slate-200 p-5 text-left transition-colors hover:border-[#5348e2] ${focusRing}`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#5348e2]/10 group-hover:text-[#5348e2]">
                        <Icon name="upload" />
                      </span>
                      <span className="mt-4 text-base font-semibold text-slate-900">
                        Upload your design
                      </span>
                      <span className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        Have print-ready artwork? Upload it (PDF, AI, PSD, PNG,
                        JPG), choose quantity and options, then add to cart.
                      </span>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5348e2]">
                        Upload artwork
                        <Icon name="arrowRight" className="h-4 w-4" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOnlineEditor}
                      className={`group flex flex-col items-start rounded-xl border border-slate-200 p-5 text-left transition-colors hover:border-[#5348e2] ${focusRing}`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#5348e2]/10 group-hover:text-[#5348e2]">
                        <Icon name="template" />
                      </span>
                      <span className="mt-4 text-base font-semibold text-slate-900">
                        Browse studio templates
                      </span>
                      <span className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        Start from a professional template or build your own in
                        the online studio. Review your design and confirm
                        quantity before adding to cart.
                      </span>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5348e2]">
                        Open studio
                        <Icon name="arrowRight" className="h-4 w-4" />
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-7">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-base font-semibold text-slate-900">
                      Upload your own design
                    </p>
                    <button
                      type="button"
                      onClick={() => setOrderPathway("choose")}
                      className={`inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-slate-600 hover:text-slate-900 ${focusRing}`}
                    >
                      <Icon name="arrowLeft" className="h-4 w-4" />
                      Change option
                    </button>
                  </div>

                  <div>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <p className={fieldLabel}>Print-ready artwork</p>
                      <span className="text-sm tabular-nums text-slate-500">
                        {uploadedFiles.length} of 2 files
                      </span>
                    </div>
                    <UploadZone
                      files={uploadedFiles}
                      urls={uploadedImageUrls}
                      onBrowse={handleUpload}
                      onRemove={handleRemoveFile}
                      onClear={handleClearFiles}
                      hint="Up to 2 files (front and back). PNG, JPG, PDF, AI or PSD."
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="qty-select"
                      className={`${fieldLabel} mb-2 block`}
                    >
                      Quantity
                    </label>
                    <select
                      id="qty-select"
                      value={selectedQty}
                      onChange={(e) => setSelectedQty(e.target.value)}
                      className={selectClass}
                    >
                      {effectiveQtyOptions.map((qty, idx) => {
                        const label = typeof qty === "object" ? qty.label : qty;
                        const mod =
                          typeof qty === "object" && qty.priceModifier
                            ? Number(qty.priceModifier)
                            : 0;
                        return (
                          <option key={idx} value={label}>
                            {label} {mod > 0 ? `(+₹${mod})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {effectiveCustomOptions.length > 0 && (
                    <div className="space-y-6 border-t border-slate-200 pt-6">
                      {effectiveCustomOptions.map((opt, optIdx) => (
                        <CustomOptionField
                          key={optIdx}
                          opt={opt}
                          idx={optIdx}
                          selection={selectedCustomOptions[optIdx]}
                          onChange={(value) =>
                            setSelectedCustomOptions((prev) => ({
                              ...prev,
                              [optIdx]: value,
                            }))
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              multiple
              accept="image/*,.pdf,.ai,.psd,.png,.jpg,.jpeg,.zip,.doc,.docx"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Actions */}
            {isGraphicCategory ? (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleUpload}
                  className={secondaryBtn}
                >
                  <Icon name="upload" className="h-4 w-4" />
                  {uploadedFiles.length > 0
                    ? `Change files (${uploadedFiles.length} of 2)`
                    : "Upload design"}
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={primaryBtn}
                >
                  <Icon name="cart" className="h-4 w-4" />
                  Add to cart
                </button>
              </div>
            ) : (
              orderPathway === "upload" && (
                <div className="mt-8">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className={primaryBtn}
                  >
                    <Icon name="cart" className="h-4 w-4" />
                    Add to cart with uploaded design
                  </button>
                </div>
              )
            )}

            {toastMessage && (
              <div
                role="status"
                className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
              >
                <Icon name="check" className="h-4 w-4 text-emerald-400" />
                {toastMessage}
              </div>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/*  Details tabs                                                       */}
        {/* ------------------------------------------------------------------ */}
        <div className="mt-20 max-w-3xl border-t border-slate-200 pt-10">
          <div
            role="tablist"
            aria-label="Product details"
            className="mb-8 flex items-center gap-8 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`tab-${tab}`}
                  aria-selected={active}
                  aria-controls="product-tabpanel"
                  onClick={() => setActiveTab(tab)}
                  className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition-colors ${focusRing} ${
                    active
                      ? "border-[#5348e2] text-slate-900"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div
            id="product-tabpanel"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="text-base leading-relaxed text-slate-600"
          >
            {activeTab === "Description" && (
              <div className="space-y-4">
                {product.description &&
                  renderFormattedDescription(product.description)}
                <p>
                  Printed on durable stock with sharp text and accurate color.
                  Available in matte or glossy finishes to match your design.
                </p>
                <ul className="list-disc space-y-2 pl-5 text-slate-700">
                  <li>
                    Standard size: {effectiveSpecs[2]?.value || '3.5" x 2.0"'}
                  </li>
                  <li>
                    Full-color high-resolution printing on the front (back
                    optional)
                  </li>
                  <li>Thick, durable stock with a clean finish</li>
                </ul>
              </div>
            )}

            {activeTab === "Paper & Specs" && (
              <dl className="divide-y divide-slate-200 border-y border-slate-200">
                {effectiveSpecs.map((spec, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between gap-6 py-3.5 text-sm"
                  >
                    <dt className="text-slate-500">{spec.label}</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {activeTab === "Shipping Info" && (
              <dl className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
                {[
                  [
                    "Standard production",
                    "2-3 business days after design approval.",
                  ],
                  [
                    "Express delivery",
                    "Priority dispatch and shipping available at checkout (1-2 business days across major metro cities).",
                  ],
                  [
                    "Packaging",
                    "Orders are packed in moisture-resistant, reinforced boxes to prevent edge damage in transit.",
                  ],
                  [
                    "Order tracking",
                    "SMS and email tracking links are sent as soon as your package is dispatched.",
                  ],
                ].map(([term, detail]) => (
                  <div
                    key={term}
                    className="grid gap-1 py-3.5 sm:grid-cols-3 sm:gap-6"
                  >
                    <dt className="font-medium text-slate-900">{term}</dt>
                    <dd className="text-slate-600 sm:col-span-2">{detail}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/*  Recommendations                                                    */}
        {/* ------------------------------------------------------------------ */}
        {sameCategoryRecommendations.length > 0 && (
          <div className="mt-20 border-t border-slate-200 pt-12">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  More {catInfo.name || "products"}
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  Popular styles, finishes and options in{" "}
                  {catInfo.name || "this collection"}.
                </p>
              </div>
              <Link
                href={catalogHref}
                className={`group inline-flex items-center gap-2 text-sm font-semibold text-[#5348e2] hover:text-orange-600 ${focusRing}`}
              >
                View all {catInfo.name || "products"}
                <Icon
                  name="arrowRight"
                  className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {sameCategoryRecommendations.map((item, idx) => {
                const targetHref = `/${catalogHref.slice(1)}/${item.numericId ?? item.id}`;
                const itemImg =
                  item.image ||
                  item.images?.[0] ||
                  "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80";
                return (
                  <Link
                    key={`${item.id}-${idx}`}
                    href={targetHref}
                    className={`group block ${focusRing}`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={itemImg}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold leading-snug text-slate-900 decoration-[#5348e2] decoration-2 underline-offset-4 group-hover:underline">
                        {item.title || item.name}
                      </h3>
                      {item.badge && <Badge>{item.badge}</Badge>}
                    </div>
                    {item.price && (
                      <p className="mt-1 text-sm font-medium text-slate-900">
                        {item.price.startsWith("From")
                          ? item.price
                          : `From ${item.price}`}
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {item.description ||
                        item.desc ||
                        `Explore premium ${item.title || item.name}.`}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/*  FAQ                                                                */}
        {/* ------------------------------------------------------------------ */}
        {activeFaqs && activeFaqs.length > 0 && (
          <div className="mt-20 max-w-3xl border-t border-slate-200 pt-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Everything you need to know about ordering custom{" "}
              {catInfo.name || "prints"}.
            </p>

            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {activeFaqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      className={`flex w-full items-center justify-between gap-6 py-5 text-left ${focusRing}`}
                    >
                      <span className="text-base font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      <Icon
                        name={isOpen ? "minus" : "plus"}
                        className="h-4 w-4 shrink-0 text-slate-500"
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-panel-${idx}`}
                        className="pb-5 pr-10 text-base leading-relaxed text-slate-600"
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductDetail(props) {
  const params = useParams();
  const searchParams = useSearchParams();
  const categoryKey = props.category || params?.category || "visiting-cards";
  const productId =
    props.id ||
    params?.id ||
    searchParams?.get("product") ||
    categoryKey ||
    "1";
  const cacheKey = `${categoryKey}:${productId}`;

  return (
    <Suspense key={cacheKey} fallback={<LoadingSpinner />}>
      <ProductDetailInner key={cacheKey} {...props} />
    </Suspense>
  );
}
