"use client";

import React, {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  Suspense,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDatabaseData } from "../lib/useDatabaseData";

/* -------------------------------------------------------------------------- */
/*  Pure helpers (kept outside the component so they never re-create)         */
/* -------------------------------------------------------------------------- */

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const parsePrice = (price) => {
  const n = parseInt(String(price || "").replace(/\D/g, ""), 10);
  return Number.isNaN(n) ? 0 : n;
};

const formatPrice = (price) => {
  const p = String(price || "");
  return p.startsWith("From") ? p : `From ${p}`;
};

const matchesCategory = (service, selected) =>
  selected === "all" ||
  service.categorySlug === selected ||
  slugify(service.categoryName) === selected;

const matchesSearch = (service, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    (service.name || "").toLowerCase().includes(q) ||
    (service.desc || "").toLowerCase().includes(q) ||
    (service.categoryName || "").toLowerCase().includes(q)
  );
};

const matchesTurnaround = (item, key) => {
  const t = (item.turnaround || "").toLowerCase();
  if (key === "turnaround24") return t.includes("24") || t.includes("hour");
  if (key === "turnaround23") return t.includes("2-3") || t.includes("48");
  if (key === "turnaround35")
    return t.includes("3-5") || t.includes("4-5") || t.includes("day");
  return false;
};

const matchesDeliverable = (item, key) => {
  const text = (item.deliverables || []).join(" ").toLowerCase();
  if (key === "vector")
    return (
      text.includes("vector") ||
      text.includes("ai") ||
      text.includes("eps") ||
      text.includes("svg")
    );
  if (key === "printReady")
    return (
      text.includes("print") || text.includes("pdf") || text.includes("cmyk")
    );
  if (key === "sourceFile")
    return (
      text.includes("source") ||
      text.includes("psd") ||
      text.includes("figma") ||
      text.includes("word") ||
      text.includes("docx")
    );
  return false;
};

const matchesBadge = (item, key) => {
  const b = (item.badge || "").toLowerCase();
  const d = (item.desc || item.description || "").toLowerCase();
  const n = (item.name || item.title || "").toLowerCase();
  if (key === "bestseller") return b.includes("best");
  if (key === "popular") return b.includes("popular");
  if (key === "trending") return b.includes("trending") || b.includes("new");
  if (key === "featured")
    return item.isFeatured === true || b.includes("featured");
  if (key === "premium")
    return (
      b.includes("premium") || d.includes("premium") || n.includes("premium")
    );
  return false;
};

const MATCHERS = {
  turnaround: matchesTurnaround,
  deliverable: matchesDeliverable,
  badge: matchesBadge,
};

/* Filter groups are data, so the sidebar, drawer, counts and pills all stay in sync */
const FILTER_GROUPS = [
  {
    id: "turnaround",
    title: "Turnaround time",
    options: [
      { key: "turnaround24", label: "24 hours express" },
      { key: "turnaround23", label: "2-3 days standard" },
      { key: "turnaround35", label: "3-5+ days extended" },
    ],
  },
  {
    id: "deliverable",
    title: "Files you receive",
    options: [
      { key: "vector", label: "Vector source (AI / EPS)" },
      { key: "printReady", label: "Print-ready high-res PDF" },
      { key: "sourceFile", label: "Editable files (PSD / DOCX)" },
    ],
  },
  {
    id: "badge",
    title: "Highlights",
    options: [
      { key: "bestseller", label: "Bestseller" },
      { key: "popular", label: "Popular choice" },
      { key: "trending", label: "New & trending" },
      { key: "featured", label: "Featured" },
      { key: "premium", label: "Premium quality" },
    ],
  },
];

const FILTER_LABELS = {};
const INITIAL_FILTERS = {};
FILTER_GROUPS.forEach((g) =>
  g.options.forEach((o) => {
    FILTER_LABELS[o.key] = o.label;
    INITIAL_FILTERS[o.key] = false;
  }),
);

const PACKAGES = (basePrice) => [
  { id: "basic", label: "Basic", price: basePrice, note: "2 revisions" },
  {
    id: "standard",
    label: "Standard",
    price: "₹3,499",
    note: "Unlimited revisions",
  },
  {
    id: "premium",
    label: "Premium suite",
    price: "₹5,999",
    note: "Priority + source files",
  },
];

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='100%' height='100%' fill='#EEF1F5'/><text x='50%' y='50%' fill='#94A3B8' font-family='sans-serif' font-size='28' text-anchor='middle' dominant-baseline='middle'>Preview unavailable</text></svg>",
  );

const handleImgError = (e) => {
  if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG;
};

/* -------------------------------------------------------------------------- */
/*  Small icons                                                               */
/* -------------------------------------------------------------------------- */

const Icon = ({ d, className = "w-4 h-4" }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const SearchIcon = (p) => (
  <Icon d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" {...p} />
);
const CloseIcon = (p) => <Icon d="M6 18L18 6M6 6l12 12" {...p} />;
const ClockIcon = (p) => (
  <Icon d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" {...p} />
);
const FilterIcon = (p) => <Icon d="M3 5h18M6 12h12M10 19h4" {...p} />;
const EyeIcon = (p) => (
  <Icon
    d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z"
    {...p}
  />
);

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CC3B10] focus-visible:ring-offset-2";

/* -------------------------------------------------------------------------- */
/*  Filter panel (shared by desktop sidebar and mobile drawer)                */
/* -------------------------------------------------------------------------- */

function FilterPanel({
  filters,
  toggleFilter,
  getCount,
  onClear,
  activeCount,
}) {
  return (
    <div>
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900">
          Filters
          {activeCount > 0 && (
            <span className="ml-2 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#CC3B10] text-white text-[11px] font-bold">
              {activeCount}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={onClear}
          disabled={activeCount === 0}
          className={`text-sm font-semibold text-[#CC3B10] hover:underline disabled:text-slate-300 disabled:no-underline disabled:cursor-not-allowed cursor-pointer rounded ${focusRing}`}
        >
          Reset
        </button>
      </div>

      {FILTER_GROUPS.map((group) => (
        <fieldset
          key={group.id}
          className="py-5 border-b border-slate-200 last:border-b-0"
        >
          <legend className="text-sm font-bold text-slate-900 mb-3 float-left w-full">
            {group.title}
          </legend>
          <div className="space-y-1 clear-both">
            {group.options.map((opt) => {
              const count = getCount(group.id, opt.key);
              const checked = filters[opt.key];
              const disabled = count === 0 && !checked;
              return (
                <label
                  key={opt.key}
                  className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm select-none transition-colors ${
                    disabled
                      ? "text-slate-300 cursor-not-allowed"
                      : "text-slate-700 hover:bg-slate-50 cursor-pointer"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleFilter(opt.key)}
                      className="w-4 h-4 rounded border-slate-300 text-[#CC3B10] focus:ring-[#CC3B10]"
                    />
                    <span
                      className={checked ? "font-semibold text-slate-900" : ""}
                    >
                      {opt.label}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-slate-400">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Product card                                                              */
/* -------------------------------------------------------------------------- */

function ServiceCard({ service, onQuickView }) {
  const href = `/${service.categorySlug}/${service.numericId ?? service.id}`;
  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-slate-300 hover:shadow-lg transition-shadow duration-200">
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Link
          href={href}
          className={`block w-full h-full ${focusRing}`}
          aria-label={`View ${service.name}`}
        >
          <img
            src={service.image || FALLBACK_IMG}
            alt={service.name}
            loading="lazy"
            onError={handleImgError}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {service.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#031A30] text-white text-xs font-semibold">
            {service.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => onQuickView(service)}
          className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-800 text-xs font-semibold shadow-sm hover:bg-white cursor-pointer opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity ${focusRing}`}
        >
          <EyeIcon className="w-3.5 h-3.5" />
          Quick view
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <p className="text-xs font-medium text-slate-500 mb-1">
          {service.categoryName}
        </p>
        <Link href={href} className={`rounded ${focusRing}`}>
          <h3 className="text-lg font-bold text-slate-900 leading-snug group-hover:text-[#CC3B10] transition-colors">
            {service.name}
          </h3>
        </Link>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
          {service.desc}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between mb-4">
            <div>
              <p className="text-xl font-extrabold text-slate-900 leading-none">
                {formatPrice(service.price)}
              </p>
            </div>
            {service.turnaround && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ClockIcon className="w-3.5 h-3.5" />
                {service.turnaround}
              </p>
            )}
          </div>
          <Link
            href={href}
            className={`w-full inline-flex items-center justify-center py-3 rounded-xl bg-[#031A30] hover:bg-[#0A2D4E] text-white text-sm font-bold transition-colors ${focusRing}`}
          >
            Start designing
          </Link>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Quick view modal                                                          */
/* -------------------------------------------------------------------------- */

function QuickView({ service, packageTier, setPackageTier, onClose, onAdd }) {
  const closeRef = useRef(null);
  const href = `/${service.categorySlug}/${service.numericId ?? service.id}`;
  const packages = PACKAGES(formatPrice(service.price).replace("From ", ""));

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${service.name} quick view`}
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className={`absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow flex items-center justify-center cursor-pointer ${focusRing}`}
        >
          <CloseIcon className="w-5 h-5" />
        </button>

        <div className="grid sm:grid-cols-2">
          <div className="relative aspect-[16/10] sm:aspect-auto sm:min-h-full bg-slate-100">
            <img
              src={service.image || FALLBACK_IMG}
              alt={service.name}
              onError={handleImgError}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col">
            <p className="text-xs font-semibold text-[#CC3B10]">
              {service.categoryName}
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-slate-900 leading-tight pr-8">
              {service.name}
            </h3>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {service.desc}
            </p>

            <dl className="mt-5 space-y-3 text-sm">
              {service.turnaround && (
                <div className="flex items-center gap-2 text-slate-700">
                  <ClockIcon className="w-4 h-4 text-slate-400" />
                  <dt className="sr-only">Turnaround</dt>
                  <dd className="font-semibold">{service.turnaround}</dd>
                </div>
              )}
              {service.deliverables && service.deliverables.length > 0 && (
                <div>
                  <dt className="font-semibold text-slate-900 mb-1.5">
                    What you get
                  </dt>
                  <dd>
                    <ul className="space-y-1 text-slate-600">
                      {service.deliverables.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="text-emerald-600 font-bold"
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-6 sm:pb-8">
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            Choose a design package
          </h4>
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            role="radiogroup"
            aria-label="Design package"
          >
            {packages.map((tier) => {
              const active = packageTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPackageTier(tier.id)}
                  className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer ${focusRing} ${
                    active
                      ? "border-[#CC3B10] bg-orange-50/60"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">
                    {tier.label}
                  </p>
                  <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {tier.price}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{tier.note}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <Link
              href={href}
              className={`text-sm font-semibold text-slate-600 hover:text-[#CC3B10] text-center rounded ${focusRing}`}
            >
              View full details
            </Link>
            <button
              type="button"
              onClick={onAdd}
              className={`px-6 py-3 rounded-xl bg-[#CC3B10] hover:bg-[#B33310] text-white font-bold text-sm transition-colors cursor-pointer ${focusRing}`}
            >
              Add to order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page content                                                              */
/* -------------------------------------------------------------------------- */

function AllCategoriesContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams ? searchParams.get("category") : null;
  const { printingCategories, printingServicesList } = useDatabaseData();

  const allCatalogServices = useMemo(
    () => [...(printingServicesList || [])],
    [printingServicesList],
  );
  const allCatalogCategories = useMemo(
    () => [
      ...(printingCategories || []),
      { id: "logo-design", name: "Logo & Identity", slug: "logo-design" },
    ],
    [printingCategories],
  );

  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || "all",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedService, setSelectedService] = useState(null);
  const [packageTier, setPackageTier] = useState("standard");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const toastTimer = useRef(null);
  const searchRef = useRef(null);

  /* Keep the selected category in sync when the URL query changes */
  useEffect(() => {
    setSelectedCategory(initialCategory || "all");
  }, [initialCategory]);

  /* Toast with proper cleanup */
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 3500);
  }, []);
  useEffect(
    () => () => toastTimer.current && clearTimeout(toastTimer.current),
    [],
  );

  /* Lock page scroll + Escape to close while an overlay is open */
  const overlayOpen = drawerOpen || Boolean(selectedService);
  useEffect(() => {
    if (!overlayOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setSelectedService(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [overlayOpen]);

  /* Press "/" to jump to search */
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFilter = (key) =>
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));

  const clearFilters = () => setFilters(INITIAL_FILTERS);

  const clearAll = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setFilters(INITIAL_FILTERS);
  };

  /* Products matched by category + search (used for sidebar counts) */
  const baseServices = useMemo(
    () =>
      allCatalogServices.filter(
        (s) =>
          matchesCategory(s, selectedCategory) && matchesSearch(s, searchQuery),
      ),
    [selectedCategory, searchQuery, allCatalogServices],
  );

  const getCount = (type, key) =>
    baseServices.filter((item) => MATCHERS[type](item, key)).length;

  /* Category chip counts respect the current search */
  const categoryCounts = useMemo(() => {
    const counts = { all: 0 };
    const searched = allCatalogServices.filter((s) =>
      matchesSearch(s, searchQuery),
    );
    counts.all = searched.length;
    allCatalogCategories.forEach((cat) => {
      counts[cat.slug] = searched.filter((s) =>
        matchesCategory(s, cat.slug),
      ).length;
    });
    return counts;
  }, [allCatalogServices, allCatalogCategories, searchQuery]);

  /* Final list: groups are AND-ed together, options inside a group are OR-ed */
  const filteredServices = useMemo(() => {
    const list = baseServices.filter((item) =>
      FILTER_GROUPS.every((group) => {
        const active = group.options.filter((o) => filters[o.key]);
        return (
          active.length === 0 ||
          active.some((o) => MATCHERS[group.id](item, o.key))
        );
      }),
    );

    if (sortBy === "price-low") {
      return [...list].sort(
        (a, b) => parsePrice(a.price) - parsePrice(b.price),
      );
    }
    if (sortBy === "price-high") {
      return [...list].sort(
        (a, b) => parsePrice(b.price) - parsePrice(a.price),
      );
    }
    return list;
  }, [baseServices, filters, sortBy]);

  const activeFilterKeys = Object.keys(filters).filter((k) => filters[k]);
  const activeCount = activeFilterKeys.length;
  const hasAnyRefinement =
    activeCount > 0 || searchQuery.trim() !== "" || selectedCategory !== "all";

  const selectedCategoryName =
    selectedCategory === "all"
      ? null
      : allCatalogCategories.find((c) => c.slug === selectedCategory)?.name ||
        selectedCategory;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Toast */}
      <div
        aria-live="polite"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[60]"
      >
        {toastMessage && (
          <div className="flex items-center gap-3 bg-slate-900 text-white pl-4 pr-3 py-3 rounded-xl shadow-2xl max-w-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-sm font-medium">{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss"
              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Hero */}
      <header className="bg-[#031A30] text-white">
        <div className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 lg:pb-16">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-slate-400"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-200">Printing catalog</span>
          </nav>

          <div className="mt-8 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Everything you need printed,{" "}
                <span className="text-[#FF6B3D]">ready to design.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                Choose from {allCatalogServices.length || "60+"} print products
                across {allCatalogCategories.length || 8} categories, from
                business cards and apparel to signage and packaging.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#catalog-grid"
                  className={`px-6 py-3 rounded-xl bg-[#FF4A17] hover:bg-[#E63F10] text-white font-bold text-sm transition-colors ${focusRing} focus-visible:ring-offset-[#031A30]`}
                >
                  Browse the catalog
                </a>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Upload design started. Add your artwork to continue.",
                    )
                  }
                  className={`px-6 py-3 rounded-xl border border-white/25 hover:bg-white/10 text-white font-bold text-sm transition-colors cursor-pointer ${focusRing} focus-visible:ring-offset-[#031A30]`}
                >
                  Upload your design
                </button>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden ring-1 ring-white/15 bg-slate-800">
                <img
                  src="https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80"
                  alt="Printed design samples"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky toolbar: search, sort, category chips */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-xl">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, e.g. visiting cards"
                aria-label="Search products"
                className="w-full bg-slate-100 border border-transparent focus:bg-white focus:border-[#CC3B10] rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 cursor-pointer ${focusRing}`}
            >
              <FilterIcon className="w-4 h-4" />
              Filters
              {activeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#CC3B10] text-white text-[11px] font-bold">
                  {activeCount}
                </span>
              )}
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className={`ml-auto bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 cursor-pointer ${focusRing}`}
            >
              <option value="recommended">Recommended</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <main
        id="catalog-grid"
        className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 scroll-mt-32"
      >
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop filters */}
          <aside className="hidden lg:block lg:col-span-1">
            <div className="sticky top-36 bg-white rounded-2xl border border-slate-200 p-5 max-h-[calc(100vh-10rem)] overflow-y-auto">
              <FilterPanel
                filters={filters}
                toggleFilter={toggleFilter}
                getCount={getCount}
                onClear={clearFilters}
                activeCount={activeCount}
              />
            </div>
          </aside>

          {/* Results */}
          <section className="lg:col-span-3" aria-label="Search results">
            <div className="flex flex-wrap items-center gap-2 mb-5 min-h-8">
              <p className="text-sm text-slate-600 mr-2" role="status">
                <strong className="text-slate-900 font-bold">
                  {filteredServices.length}
                </strong>{" "}
                {filteredServices.length === 1 ? "product" : "products"}
                {selectedCategoryName ? ` in ${selectedCategoryName}` : ""}
              </p>

              {searchQuery.trim() && (
                <Pill onRemove={() => setSearchQuery("")}>
                  “{searchQuery.trim()}”
                </Pill>
              )}
              {activeFilterKeys.map((key) => (
                <Pill key={key} onRemove={() => toggleFilter(key)}>
                  {FILTER_LABELS[key] || key}
                </Pill>
              ))}
              {hasAnyRefinement && (
                <button
                  type="button"
                  onClick={clearAll}
                  className={`text-sm font-semibold text-[#CC3B10] hover:underline cursor-pointer rounded ${focusRing}`}
                >
                  Clear all
                </button>
              )}
            </div>

            {filteredServices.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredServices.map((service, idx) => (
                  <ServiceCard
                    key={`${service.categorySlug}-${service.id}-${idx}`}
                    service={service}
                    onQuickView={(s) => {
                      setPackageTier("standard");
                      setSelectedService(s);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-16 px-6 text-center">
                <h3 className="text-lg font-bold text-slate-900">
                  No products match these filters
                </h3>
                <p className="mt-2 text-sm text-slate-600 max-w-sm mx-auto">
                  Try a different keyword, remove a filter, or browse every
                  category.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className={`mt-6 px-5 py-2.5 rounded-xl bg-[#031A30] hover:bg-[#0A2D4E] text-white text-sm font-bold cursor-pointer ${focusRing}`}
                >
                  Show all products
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile filter drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
        >
          <div
            className="absolute inset-0 bg-slate-900/60"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] flex flex-col bg-white rounded-t-3xl shadow-2xl">
            <div className="flex-1 overflow-y-auto px-5 pt-5">
              <FilterPanel
                filters={filters}
                toggleFilter={toggleFilter}
                getCount={getCount}
                onClear={clearFilters}
                activeCount={activeCount}
              />
            </div>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={`w-full py-3 rounded-xl bg-[#031A30] text-white text-sm font-bold cursor-pointer ${focusRing}`}
              >
                Show {filteredServices.length}{" "}
                {filteredServices.length === 1 ? "product" : "products"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick view */}
      {selectedService && (
        <QuickView
          service={selectedService}
          packageTier={packageTier}
          setPackageTier={setPackageTier}
          onClose={() => setSelectedService(null)}
          onAdd={() => {
            const name = selectedService.name;
            const tier = PACKAGES(selectedService.price).find(
              (t) => t.id === packageTier,
            );
            setSelectedService(null);
            showToast(
              `Added ${name} (${tier ? tier.label : "Standard"} package) to your order.`,
            );
          }}
        />
      )}
    </div>
  );
}

function Pill({ children, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove filter"
        className="p-0.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
      >
        <CloseIcon className="w-3.5 h-3.5" />
      </button>
    </span>
  );
}

export default function AllCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#CC3B10] border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-semibold text-slate-600">
              Loading catalog...
            </span>
          </div>
        </div>
      }
    >
      <AllCategoriesContent />
    </Suspense>
  );
}
