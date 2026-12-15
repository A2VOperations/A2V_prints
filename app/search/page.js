"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Query parameters from URL
  const initialQuery =
    searchParams.get("q") || searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "all";
  const initialServiceType = searchParams.get("serviceType") || "all";

  // Component state
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedServiceType, setSelectedServiceType] =
    useState(initialServiceType);
  const [selectedSort, setSelectedSort] = useState("recommended");

  // Products and Categories data
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [selectedBadges, setSelectedBadges] = useState([]);
  const [pricePreset, setPricePreset] = useState("all");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [selectedTurnarounds, setSelectedTurnarounds] = useState([]);
  const [minRating, setMinRating] = useState(0);

  // Mobile Filter Drawer State
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Keep state synced with URL changes
  useEffect(() => {
    setSearchQuery(searchParams.get("q") || searchParams.get("search") || "");
    setSelectedCategory(searchParams.get("category") || "all");
    setSelectedServiceType(searchParams.get("serviceType") || "all");
  }, [searchParams]);

  // Fetch initial categories and products
  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch("/api/products?limit=500").then((r) => r.json()),
          fetch("/api/categories").then((r) => r.json()),
        ]);

        if (isMounted) {
          if (prodRes?.success && Array.isArray(prodRes.data)) {
            setProducts(prodRes.data);
          }
          if (catRes?.success && Array.isArray(catRes.data)) {
            setCategories(catRes.data);
          }
        }
      } catch (err) {
        console.error("Failed to load search data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Update URL search query
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedCategory && selectedCategory !== "all")
      params.set("category", selectedCategory);
    if (selectedServiceType && selectedServiceType !== "all")
      params.set("serviceType", selectedServiceType);
    router.push(`/search?${params.toString()}`);
  };

  // Helper to extract numeric price
  const getNumericPrice = (product) => {
    if (typeof product.numericPrice === "number" && product.numericPrice > 0) {
      return product.numericPrice;
    }
    const str = (product.price || "").toString();
    const clean = str.replace(/[^0-9.]/g, "");
    return parseFloat(clean) || 0;
  };

  // Toggle helper for arrays
  const toggleArrayItem = (setter, item) => {
    setter((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedServiceType("all");
    setSelectedBadges([]);
    setPricePreset("all");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSelectedTurnarounds([]);
    setMinRating(0);
    setSelectedSort("recommended");
    router.push("/search");
  };

  // Filter products locally for instant performance
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (product.name || "").toLowerCase().includes(q);
        const matchesTitle = (product.title || "").toLowerCase().includes(q);
        const matchesDesc = (product.desc || product.description || "")
          .toLowerCase()
          .includes(q);
        const matchesCategory = (
          product.categoryName ||
          product.categorySlug ||
          ""
        )
          .toLowerCase()
          .includes(q);
        if (!matchesName && !matchesTitle && !matchesDesc && !matchesCategory) {
          return false;
        }
      }

      // Service Type Filter
      if (selectedServiceType !== "all") {
        if (
          (product.serviceType || "printing").toLowerCase() !==
          selectedServiceType.toLowerCase()
        ) {
          return false;
        }
      }

      // Category Filter
      if (selectedCategory !== "all") {
        const catSlug = (product.categorySlug || "").toLowerCase();
        if (catSlug !== selectedCategory.toLowerCase()) {
          return false;
        }
      }

      // Price Range Filter
      const price = getNumericPrice(product);
      if (pricePreset === "under500" && (price <= 0 || price > 500))
        return false;
      if (pricePreset === "500to1000" && (price < 500 || price > 1000))
        return false;
      if (pricePreset === "1000to2500" && (price < 1000 || price > 2500))
        return false;
      if (pricePreset === "above2500" && price < 2500) return false;

      const customMin = parseFloat(minPriceInput);
      if (!isNaN(customMin) && price < customMin) return false;

      const customMax = parseFloat(maxPriceInput);
      if (!isNaN(customMax) && price > customMax) return false;

      // Badges Filter
      if (selectedBadges.length > 0) {
        const b = (product.badge || "").toLowerCase();
        const matchesBadge = selectedBadges.some((badgeKey) => {
          if (badgeKey === "bestseller")
            return b.includes("best") || b.includes("bestseller");
          if (badgeKey === "trending")
            return b.includes("trending") || b.includes("hot");
          if (badgeKey === "popular") return b.includes("popular");
          if (badgeKey === "featured")
            return product.isFeatured || b.includes("featured");
          if (badgeKey === "premium") return b.includes("premium");
          return false;
        });
        if (!matchesBadge) return false;
      }

      // Turnaround Filter
      if (selectedTurnarounds.length > 0) {
        const t = (product.turnaround || "").toLowerCase();
        const matchesTurnaround = selectedTurnarounds.some((turnKey) => {
          if (turnKey === "24h")
            return (
              t.includes("24") || t.includes("same day") || t.includes("1 day")
            );
          if (turnKey === "2-3days")
            return t.includes("2-3") || t.includes("48");
          if (turnKey === "3-5days")
            return t.includes("3-5") || t.includes("4-5") || t.includes("days");
          return false;
        });
        if (!matchesTurnaround) return false;
      }

      // Rating Filter
      if (minRating > 0) {
        const r = product.rating || 4.8;
        if (r < minRating) return false;
      }

      return true;
    });
  }, [
    products,
    searchQuery,
    selectedServiceType,
    selectedCategory,
    pricePreset,
    minPriceInput,
    maxPriceInput,
    selectedBadges,
    selectedTurnarounds,
    minRating,
  ]);

  // Sort products
  const sortedProducts = useMemo(() => {
    const copy = [...filteredProducts];
    if (selectedSort === "price_asc") {
      return copy.sort((a, b) => getNumericPrice(a) - getNumericPrice(b));
    }
    if (selectedSort === "price_desc") {
      return copy.sort((a, b) => getNumericPrice(b) - getNumericPrice(a));
    }
    if (selectedSort === "rating") {
      return copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    if (selectedSort === "name_asc") {
      return copy.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    return copy;
  }, [filteredProducts, selectedSort]);

  // Category counts map
  const categoryCounts = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const slug = p.categorySlug || "other";
      map[slug] = (map[slug] || 0) + 1;
    });
    return map;
  }, [products]);

  // Active filters list for display pills
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedCategory !== "all") count++;
    if (selectedServiceType !== "all") count++;
    if (pricePreset !== "all" || minPriceInput || maxPriceInput) count++;
    if (selectedBadges.length > 0) count += selectedBadges.length;
    if (selectedTurnarounds.length > 0) count += selectedTurnarounds.length;
    if (minRating > 0) count++;
    return count;
  }, [
    searchQuery,
    selectedCategory,
    selectedServiceType,
    pricePreset,
    minPriceInput,
    maxPriceInput,
    selectedBadges,
    selectedTurnarounds,
    minRating,
  ]);

  return (
    <div className="min-h-screen bg-[#fafafd] text-slate-800 pb-20">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1a1c2e] via-[#2d1b4e] to-[#431853] text-white py-10 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-400 mx-auto">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-semibold text-purple-200/80 mb-4">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-white">Search Results</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {searchQuery ? (
                  <>
                    Search results for{" "}
                    <span className="text-[#f54278]">"{searchQuery}"</span>
                  </>
                ) : (
                  "Explore All Products & Printing Services"
                )}
              </h1>
              <p className="text-sm text-purple-200/90 mt-2">
                Found{" "}
                <strong className="text-white font-bold">
                  {sortedProducts.length}
                </strong>{" "}
                {sortedProducts.length === 1 ? "product" : "products"} matching
                your criteria
              </p>
            </div>

            {/* Quick Search Form */}
            <form onSubmit={handleSearchSubmit} className="w-full md:w-96">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, cards, t-shirts..."
                  className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-full py-2.5 pl-4 pr-24 text-sm text-white placeholder-purple-200/60 focus:outline-none focus:ring-2 focus:ring-[#9842dc]"
                />
                <button
                  type="submit"
                  className="absolute right-1 px-4 py-1.5 bg-gradient-to-r from-[#F06800] to-[#f54278] text-white rounded-full text-xs font-bold shadow-sm hover:opacity-95 transition-all"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Top Control Bar: Active Pills, Mobile Filter Trigger, Sort Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200/80 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Toggle Button */}
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <svg
                className="w-4 h-4 text-[#9842dc]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filters ({activeFiltersCount})
            </button>

            {/* Active Filter Tags */}
            {selectedServiceType !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-[#9842dc] border border-purple-100 text-xs font-semibold">
                Service:{" "}
                {selectedServiceType === "printing"
                  ? "Printing"
                  : "Graphic Design"}
                <button
                  onClick={() => setSelectedServiceType("all")}
                  className="hover:text-purple-900 font-bold ml-1"
                >
                  ×
                </button>
              </span>
            )}

            {selectedCategory !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 text-[#f54278] border border-pink-100 text-xs font-semibold">
                Category:{" "}
                {categories.find((c) => c.slug === selectedCategory)?.name ||
                  selectedCategory}
                <button
                  onClick={() => setSelectedCategory("all")}
                  className="hover:text-pink-900 font-bold ml-1"
                >
                  ×
                </button>
              </span>
            )}

            {pricePreset !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-[#F06800] border border-orange-100 text-xs font-semibold">
                Price: {pricePreset}
                <button
                  onClick={() => setPricePreset("all")}
                  className="hover:text-orange-900 font-bold ml-1"
                >
                  ×
                </button>
              </span>
            )}

            {activeFiltersCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="text-xs font-semibold text-slate-500 hover:text-red-600 underline underline-offset-2 ml-2 transition-colors cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-3 ml-auto">
            <label className="text-xs font-semibold text-slate-500">
              Sort by:
            </label>
            <select
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#9842dc] shadow-xs cursor-pointer"
            >
              <option value="recommended">Featured & Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Content Layout: Left Sidebar + Right Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6 sticky top-24">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-[#9842dc]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                    />
                  </svg>
                  Filter Products
                </h3>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs font-bold text-[#f54278] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Service Type Filter */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Service Type
                </h4>
                <div className="space-y-2">
                  {[
                    { id: "all", label: "All Services" },
                    { id: "printing", label: "Printing Services" },
                    { id: "graphic", label: "Graphic Design" },
                  ].map((st) => (
                    <label
                      key={st.id}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="radio"
                        name="serviceType"
                        checked={selectedServiceType === st.id}
                        onChange={() => setSelectedServiceType(st.id)}
                        className="w-4 h-4 text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>{st.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Categories
                </h4>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="category"
                        checked={selectedCategory === "all"}
                        onChange={() => setSelectedCategory("all")}
                        className="w-4 h-4 text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>All Categories</span>
                    </div>
                    <span className="text-slate-400 text-[11px]">
                      ({products.length})
                    </span>
                  </label>
                  {categories.map((cat) => (
                    <label
                      key={cat._id || cat.id || cat.slug}
                      className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="category"
                          checked={selectedCategory === cat.slug}
                          onChange={() => setSelectedCategory(cat.slug)}
                          className="w-4 h-4 text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                        />
                        <span className="truncate max-w-[130px]">
                          {cat.name}
                        </span>
                      </div>
                      <span className="text-slate-400 text-[11px]">
                        ({categoryCounts[cat.slug] || 0})
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Presets & Inputs */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Price Range
                </h4>
                <div className="space-y-2 mb-3">
                  {[
                    { id: "all", label: "All Prices" },
                    { id: "under500", label: "Under ₹500" },
                    { id: "500to1000", label: "₹500 - ₹1,000" },
                    { id: "1000to2500", label: "₹1,000 - ₹2,500" },
                    { id: "above2500", label: "Above ₹2,500" },
                  ].map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="radio"
                        name="pricePreset"
                        checked={pricePreset === p.id}
                        onChange={() => setPricePreset(p.id)}
                        className="w-4 h-4 text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>

                {/* Custom Min / Max Inputs */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="number"
                    placeholder="Min ₹"
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#9842dc]"
                  />
                  <span className="text-slate-400 text-xs">-</span>
                  <input
                    type="number"
                    placeholder="Max ₹"
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#9842dc]"
                  />
                </div>
              </div>

              {/* Product Badges */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Highlights & Badges
                </h4>
                <div className="space-y-2">
                  {[
                    { id: "bestseller", label: "Bestseller" },
                    { id: "trending", label: "Trending / Hot" },
                    { id: "popular", label: "Popular" },
                    { id: "featured", label: "Featured" },
                    { id: "premium", label: "Premium Quality" },
                  ].map((badge) => (
                    <label
                      key={badge.id}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBadges.includes(badge.id)}
                        onChange={() =>
                          toggleArrayItem(setSelectedBadges, badge.id)
                        }
                        className="w-4 h-4 rounded text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>{badge.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Turnaround Time */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Turnaround Time
                </h4>
                <div className="space-y-2">
                  {[
                    { id: "24h", label: "24 Hours Express" },
                    { id: "2-3days", label: "2 - 3 Business Days" },
                    { id: "3-5days", label: "3 - 5 Business Days" },
                  ].map((t) => (
                    <label
                      key={t.id}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTurnarounds.includes(t.id)}
                        onChange={() =>
                          toggleArrayItem(setSelectedTurnarounds, t.id)
                        }
                        className="w-4 h-4 rounded text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>{t.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Rating Filter */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Minimum Rating
                </h4>
                <div className="space-y-2">
                  {[
                    { val: 0, label: "Any Rating" },
                    { val: 4.5, label: "4.5 ★ & Above" },
                    { val: 4.0, label: "4.0 ★ & Above" },
                    { val: 3.5, label: "3.5 ★ & Above" },
                  ].map((r) => (
                    <label
                      key={r.val}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="radio"
                        name="rating"
                        checked={minRating === r.val}
                        onChange={() => setMinRating(r.val)}
                        className="w-4 h-4 text-[#9842dc] focus:ring-[#9842dc] border-slate-300"
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Products Grid */}
          <main className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-3xl p-5 border border-slate-100 animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-slate-200 rounded-2xl mb-4" />
                    <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-slate-200 rounded w-1/2 mb-4" />
                    <div className="h-8 bg-slate-200 rounded-full w-full" />
                  </div>
                ))}
              </div>
            ) : sortedProducts.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-xs max-w-lg mx-auto my-12">
                <div className="w-16 h-16 bg-purple-50 text-[#9842dc] rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  No matching products found
                </h3>
                <p className="text-sm text-slate-500 mb-6">
                  We couldn't find any products matching your current search or
                  filter criteria. Try adjusting your filters or search terms.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#F06800] to-[#f54278] text-white font-bold text-xs rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedProducts.map((product, idx) => (
                  <div
                    key={`${product._id || product.id}-${idx}`}
                    className="group bg-white rounded-3xl p-5 border border-slate-100/90 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      {/* Product Image & Badges */}
                      <Link
                        href={`/${product.categorySlug || "visiting-cards"}/${product.numericId ?? product.id}`}
                        className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-100 block mb-4"
                      >
                        <img
                          src={product.image || "/placeholder.png"}
                          alt={product.name || product.title}
                          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        {/* Service Tag Left Top */}
                        <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white font-bold text-[10px] uppercase tracking-wider">
                          {product.serviceType === "graphic"
                            ? "Graphic Design"
                            : "Printing"}
                        </span>

                        {/* Price Badge Right Top */}
                        {product.price && (
                          <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-white text-[#f54278] font-extrabold text-[11px] shadow-sm">
                            {product.price.toString().startsWith("From")
                              ? product.price
                              : `From ${product.price}`}
                          </span>
                        )}

                        {/* Highlight Badge Left Bottom */}
                        {product.badge && (
                          <span className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F06800] to-[#f54278] text-white font-extrabold text-[10px]">
                            {product.badge}
                          </span>
                        )}
                      </Link>

                      {/* Title & Rating */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-bold text-[#9842dc] uppercase tracking-wider truncate">
                          {product.categoryName ||
                            product.categorySlug?.replace(/-/g, " ")}
                        </span>
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500 shrink-0">
                          <span>★</span>
                          <span className="text-slate-800">
                            {product.rating || 4.8}
                          </span>
                          {product.reviews && (
                            <span className="text-slate-400 text-[10px]">
                              ({product.reviews})
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/${product.categorySlug || "visiting-cards"}/${product.numericId ?? product.id}`}
                      >
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#9842dc] transition-colors line-clamp-1 mb-2">
                          {product.name || product.title}
                        </h3>
                      </Link>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
                        {(
                          product.desc ||
                          product.description ||
                          "High quality customized printing and design services."
                        ).replace(/\n/g, " ")}
                      </p>
                    </div>

                    {/* Action Button */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      {product.turnaround && (
                        <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                          <svg
                            className="w-3.5 h-3.5 text-emerald-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {product.turnaround}
                        </span>
                      )}
                      <Link
                        href={`/${product.categorySlug || "visiting-cards"}/${product.numericId ?? product.id}`}
                        className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#9842dc] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                      >
                        View Product
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto z-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <h3 className="text-lg font-extrabold text-slate-900">
                  Filters
                </h3>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="text-slate-400 hover:text-slate-700 font-bold text-xl cursor-pointer"
                >
                  ×
                </button>
              </div>

              {/* Service Type */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Service Type
                </h4>
                <div className="space-y-2">
                  {[
                    { id: "all", label: "All Services" },
                    { id: "printing", label: "Printing Services" },
                    { id: "graphic", label: "Graphic Design" },
                  ].map((st) => (
                    <label
                      key={st.id}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700"
                    >
                      <input
                        type="radio"
                        name="mServiceType"
                        checked={selectedServiceType === st.id}
                        onChange={() => setSelectedServiceType(st.id)}
                        className="w-4 h-4 text-[#9842dc]"
                      />
                      <span>{st.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Category
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  <label className="flex items-center gap-3 text-xs font-semibold text-slate-700">
                    <input
                      type="radio"
                      name="mCategory"
                      checked={selectedCategory === "all"}
                      onChange={() => setSelectedCategory("all")}
                      className="w-4 h-4 text-[#9842dc]"
                    />
                    <span>All Categories</span>
                  </label>
                  {categories.map((cat) => (
                    <label
                      key={cat._id || cat.id || cat.slug}
                      className="flex items-center gap-3 text-xs font-semibold text-slate-700"
                    >
                      <input
                        type="radio"
                        name="mCategory"
                        checked={selectedCategory === cat.slug}
                        onChange={() => setSelectedCategory(cat.slug)}
                        className="w-4 h-4 text-[#9842dc]"
                      />
                      <span className="truncate">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full py-3 bg-gradient-to-r from-[#F06800] to-[#f54278] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
              >
                Show {sortedProducts.length} Results
              </button>
              <button
                onClick={() => {
                  clearAllFilters();
                  setIsMobileFilterOpen(false);
                }}
                className="w-full py-2.5 border border-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fafafd] flex items-center justify-center p-8">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-[#9842dc] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-600">
              Loading Search Results...
            </p>
          </div>
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
