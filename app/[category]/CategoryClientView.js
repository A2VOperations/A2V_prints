'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';

/* -------------------------------------------------------------------------- */
/*  Tokens + static filter definitions                                        */
/* -------------------------------------------------------------------------- */

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5348e2]';

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5348e2] focus:outline-none focus:ring-2 focus:ring-[#5348e2]/30';

const PRICE_OPTIONS = [
  { key: 'under500', label: 'Under ₹500' },
  { key: '500to1000', label: '₹500 – ₹1,000' },
  { key: '1000to2500', label: '₹1,000 – ₹2,500' },
  { key: 'above2500', label: 'Above ₹2,500' },
];

const TAG_OPTIONS = [
  { key: 'bestseller', label: 'Bestseller' },
  { key: 'popular', label: 'Popular choice' },
  { key: 'trending', label: 'New & trending' },
  { key: 'featured', label: 'Featured' },
  { key: 'premium', label: 'Premium quality' },
];

const TYPE_OPTIONS = [
  { key: 'printing', label: 'Printing & physical' },
  { key: 'graphic', label: 'Graphic design service' },
  { key: 'custom', label: 'Custom & bespoke' },
];

const EMPTY_FILTERS = { pricePresets: [], minPrice: '', maxPrice: '', tags: [], types: [] };

const icons = {
  search: 'M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z',
  close: 'M6 6l12 12M18 6L6 18',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
};

function Icon({ name, className = 'h-4 w-4' }) {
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

function FilterGroup({ title, id, children }) {
  return (
    <div role="group" aria-labelledby={id} className="border-t border-slate-200 py-5 first:border-t-0 first:pt-0">
      <p id={id} className="mb-3 text-sm font-semibold text-slate-900">
        {title}
      </p>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function CheckRow({ label, count, checked, onChange }) {
  return (
    <label className="flex cursor-pointer select-none items-center justify-between gap-3 text-sm text-slate-700 hover:text-slate-900">
      <span className="flex items-center gap-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="h-4 w-4 rounded border-slate-300 accent-[#5348e2]"
        />
        {label}
      </span>
      <span className="text-sm tabular-nums text-slate-400">{count}</span>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function CategoryClientView({ category, slug, initialProducts = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('Recommended');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const toggleArrayFilter = (key, value) => {
    setFilters((prev) => {
      const current = prev[key] || [];
      const updated = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...prev, [key]: updated };
    });
  };

  const handlePriceInputChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearchQuery('');
  };

  const formatSlugTitle = (s) => {
    if (!s) return 'Catalog';
    const map = {
      'visiting-cards': 'Visiting Cards',
      'custom-tshirts': 'Custom T-Shirts',
      'banner-poster': 'Banner & Poster',
      'flex-board': 'Flex Board',
      'packaging-labeling': 'Packaging & Labeling',
      'mugs-drinkware': 'Mugs & Drinkware',
      'hoodies-jackets': 'Hoodies & Winterwear',
      'logo-identity-design': 'Logo & Identity Design',
      'brand-guidelines': 'Brand Guidelines',
      'social-media-design': 'Social Media Design',
      'packaging-design': 'Packaging Design',
    };
    return map[s] || s.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const baseServices = useMemo(() => {
    return initialProducts.filter(
      (s) =>
        searchQuery.trim() === '' ||
        (s.name && s.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.desc && s.desc.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [initialProducts, searchQuery]);

  const getNumericPrice = (item) => {
    if (typeof item.numericPrice === 'number' && item.numericPrice > 0) return item.numericPrice;
    const str = (item.price || item.unitPriceText || '').toString();
    const clean = str.replace(/[^0-9.]/g, '');
    return parseFloat(clean) || 0;
  };

  const matchesPrice = (item, presetOrMinMax) => {
    const p = getNumericPrice(item);
    if (presetOrMinMax === 'under500') return p > 0 && p < 500;
    if (presetOrMinMax === '500to1000') return p >= 500 && p <= 1000;
    if (presetOrMinMax === '1000to2500') return p > 1000 && p <= 2500;
    if (presetOrMinMax === 'above2500') return p > 2500;
    return true;
  };

  const matchesTag = (item, tagKey) => {
    const b = (item.badge || '').toLowerCase();
    const d = (item.desc || item.description || '').toLowerCase();
    const n = (item.name || item.title || '').toLowerCase();

    if (tagKey === 'bestseller') return b.includes('best') || b.includes('bestseller');
    if (tagKey === 'popular') return b.includes('popular');
    if (tagKey === 'trending') return b.includes('trending') || b.includes('new');
    if (tagKey === 'featured') return item.isFeatured === true || b.includes('featured');
    if (tagKey === 'premium') return b.includes('premium') || d.includes('premium') || n.includes('premium');
    return false;
  };

  const matchesType = (item, typeKey) => {
    const st = (item.serviceType || '').toLowerCase();
    const cs = (item.categorySlug || item.categoryName || slug || '').toLowerCase();

    if (typeKey === 'printing') return st === 'printing' || (!st && (cs.includes('card') || cs.includes('print') || cs.includes('tshirt') || cs.includes('mug') || cs.includes('banner')));
    if (typeKey === 'graphic') return st === 'graphic' || (!st && (cs.includes('design') || cs.includes('logo') || cs.includes('brand') || cs.includes('social')));
    if (typeKey === 'custom') return st === 'custom' || (!st && (cs.includes('custom') || cs.includes('pack') || cs.includes('hoodie')));
    return false;
  };

  const getCount = (type, key) => {
    return baseServices.filter((item) => {
      if (type === 'price') return matchesPrice(item, key);
      if (type === 'tag') return matchesTag(item, key);
      if (type === 'type') return matchesType(item, key);
      return true;
    }).length;
  };

  const categoryServices = useMemo(() => {
    const filtered = baseServices.filter((item) => {
      // 1. Price Filter
      const p = getNumericPrice(item);
      let matchPrice = true;
      if (filters.minPrice !== '' && !isNaN(parseFloat(filters.minPrice))) {
        if (p < parseFloat(filters.minPrice)) matchPrice = false;
      }
      if (filters.maxPrice !== '' && !isNaN(parseFloat(filters.maxPrice))) {
        if (p > parseFloat(filters.maxPrice)) matchPrice = false;
      }
      if (filters.pricePresets.length > 0) {
        const matchAnyPreset = filters.pricePresets.some((preset) => matchesPrice(item, preset));
        if (!matchAnyPreset) matchPrice = false;
      }

      // 2. Tags Filter
      let matchTags = true;
      if (filters.tags.length > 0) {
        matchTags = filters.tags.some((tagKey) => matchesTag(item, tagKey));
      }

      // 3. Types Filter
      let matchTypes = true;
      if (filters.types.length > 0) {
        matchTypes = filters.types.some((typeKey) => matchesType(item, typeKey));
      }

      return matchPrice && matchTags && matchTypes;
    });

    const sorted = [...filtered];
    if (sortBy === 'Price: Low to High') {
      sorted.sort((a, b) => getNumericPrice(a) - getNumericPrice(b));
    } else if (sortBy === 'Price: High to Low') {
      sorted.sort((a, b) => getNumericPrice(b) - getNumericPrice(a));
    }
    return sorted;
  }, [baseServices, filters, sortBy]);

  const title = category ? category.name : formatSlugTitle(slug);
  const description = category
    ? category.description
    : 'Choose your size, material, and finish to customize this product for your brand or event.';

  const hrefFor = (service) =>
    `/${category ? category.slug : service.categorySlug || slug}/${service.numericId ?? service.id}`;

  /* Applied-filter chips (each one removable) */
  const labelOf = (options, key) => options.find((o) => o.key === key)?.label || key;
  const activeChips = [
    ...filters.pricePresets.map((k) => ({ key: `price-${k}`, label: labelOf(PRICE_OPTIONS, k), remove: () => toggleArrayFilter('pricePresets', k) })),
    ...(filters.minPrice !== '' ? [{ key: 'min', label: `Min ₹${filters.minPrice}`, remove: () => handlePriceInputChange('minPrice', '') }] : []),
    ...(filters.maxPrice !== '' ? [{ key: 'max', label: `Max ₹${filters.maxPrice}`, remove: () => handlePriceInputChange('maxPrice', '') }] : []),
    ...filters.tags.map((k) => ({ key: `tag-${k}`, label: labelOf(TAG_OPTIONS, k), remove: () => toggleArrayFilter('tags', k) })),
    ...filters.types.map((k) => ({ key: `type-${k}`, label: labelOf(TYPE_OPTIONS, k), remove: () => toggleArrayFilter('types', k) })),
    ...(searchQuery.trim() ? [{ key: 'q', label: `“${searchQuery.trim()}”`, remove: () => setSearchQuery('') }] : []),
  ];

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <div className="mx-auto max-w-400 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-500">
          <Link href="/" className={`rounded-sm hover:text-slate-900 ${focusRing}`}>
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-slate-900">
            {title}
          </span>
        </nav>

        {/* Page heading */}
        <div className="mt-6 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
          {description && <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p>}
        </div>

        {/* Toolbar */}
        <div className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}`}
              aria-label={`Search ${title}`}
              className={`${inputClass} pl-10`}
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-controls="filter-panel"
              className={`inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 hover:border-slate-400 lg:hidden ${focusRing}`}
            >
              <Icon name="sliders" />
              Filters
              {activeChips.length > 0 && (
                <span className="rounded-full bg-[#5348e2] px-1.5 text-xs font-semibold tabular-nums text-white">
                  {activeChips.length}
                </span>
              )}
            </button>
            <label htmlFor="sort-by" className="sr-only">
              Sort by
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-[#5348e2] focus:outline-none focus:ring-2 focus:ring-[#5348e2]/30"
            >
              <option>Recommended</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
          {/* Filters */}
          <aside
            id="filter-panel"
            className={`${filtersOpen ? 'block' : 'hidden'} border-b border-slate-200 pb-6 lg:sticky lg:top-24 lg:block lg:self-start lg:border-b-0 lg:pb-0`}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Filters</h2>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className={`rounded-sm text-sm font-semibold text-[#5348e2] hover:text-[#4339c9] ${focusRing}`}
                >
                  Reset all
                </button>
              )}
            </div>

            <FilterGroup title="Price" id="filter-price">
              {PRICE_OPTIONS.map((p) => (
                <CheckRow
                  key={p.key}
                  label={p.label}
                  count={getCount('price', p.key)}
                  checked={filters.pricePresets.includes(p.key)}
                  onChange={() => toggleArrayFilter('pricePresets', p.key)}
                />
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <label htmlFor="min-price" className="mb-1 block text-xs text-slate-500">
                    Min (₹)
                  </label>
                  <input
                    id="min-price"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="0"
                    value={filters.minPrice}
                    onChange={(e) => handlePriceInputChange('minPrice', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="max-price" className="mb-1 block text-xs text-slate-500">
                    Max (₹)
                  </label>
                  <input
                    id="max-price"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="Any"
                    value={filters.maxPrice}
                    onChange={(e) => handlePriceInputChange('maxPrice', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </FilterGroup>

            <FilterGroup title="Tags" id="filter-tags">
              {TAG_OPTIONS.map((t) => (
                <CheckRow
                  key={t.key}
                  label={t.label}
                  count={getCount('tag', t.key)}
                  checked={filters.tags.includes(t.key)}
                  onChange={() => toggleArrayFilter('tags', t.key)}
                />
              ))}
            </FilterGroup>

            <FilterGroup title="Type" id="filter-types">
              {TYPE_OPTIONS.map((tp) => (
                <CheckRow
                  key={tp.key}
                  label={tp.label}
                  count={getCount('type', tp.key)}
                  checked={filters.types.includes(tp.key)}
                  onChange={() => toggleArrayFilter('types', tp.key)}
                />
              ))}
            </FilterGroup>
          </aside>

          {/* Results */}
          <section aria-label="Results">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <p role="status" aria-live="polite" className="text-sm text-slate-600">
                Showing <span className="font-semibold tabular-nums text-slate-900">{categoryServices.length}</span>{' '}
                {categoryServices.length === 1 ? 'result' : 'results'}
              </p>
              {activeChips.length > 0 && (
                <ul className="flex flex-wrap items-center gap-2">
                  {activeChips.map((chip) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        onClick={chip.remove}
                        aria-label={`Remove filter: ${chip.label}`}
                        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-300 py-1 pl-3 pr-2 text-sm text-slate-700 hover:border-slate-400 hover:text-slate-900 ${focusRing}`}
                      >
                        {chip.label}
                        <Icon name="close" className="h-3.5 w-3.5 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {categoryServices.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-slate-300 px-6 py-14 text-center">
                <p className="text-base font-semibold text-slate-900">No products match these filters</p>
                <p className="mt-1 text-sm text-slate-600">Try removing a filter or widening the price range.</p>
                <button
                  type="button"
                  onClick={clearAll}
                  className={`mt-5 inline-flex rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:border-slate-400 hover:bg-slate-50 ${focusRing}`}
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {categoryServices.map((service, idx) => (
                  <Link
                    key={`${service.categorySlug || slug}-${service.id}-${idx}`}
                    href={hrefFor(service)}
                    className={`group block ${focusRing}`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={service.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold leading-snug text-slate-900 decoration-[#5348e2] decoration-2 underline-offset-4 group-hover:underline">
                        {service.name}
                      </h3>
                      {service.badge && <Badge>{service.badge}</Badge>}
                    </div>
                    {service.price && (
                      <p className="mt-1 text-sm font-medium text-slate-900">
                        {service.price.toString().startsWith('From') ? service.price : `From ${service.price}`}
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{service.desc}</p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}