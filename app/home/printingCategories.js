'use client'

import Image from 'next/image'
import Link from 'next/link'
import React, { useState } from 'react'

const categories = [
    {
        id: 1,
        name: 'Visiting Cards',
        image: '/categories/categories (3).webp',
        badge: 'Popular',
        group: 'corporate',
        link: '/visiting-cards',
    },
    {
        id: 3,
        name: 'Banner and Poster',
        image: '/categories/categories (8).jpg',
        group: 'marketing',
        link: '/banner-poster',
    },
    {
        id: 4,
        name: 'Custom T-shirts',
        image: '/categories/categories (6).jpg',
        badge: 'New',
        group: 'apparel',
        link: '/custom-tshirts',
    },
    {
        id: 5,
        name: 'Flex Board',
        image: '/categories/categories (2).png',
        group: 'marketing',
        link: '/flex-board',
    },
    {
        id: 6,
        name: 'Packaging & labeling',
        image: '/categories/categories (9).webp',
        group: 'packaging',
        link: '/packaging-labeling',
    },
    {
        id: 7,
        name: 'Custom Mugs & Drinkware',
        image: '/categories/categories (7).webp',
        group: 'packaging',
        link: '/mugs-drinkware',
    },
    {
        id: 8,
        name: 'Custom Hoodies & Jackets',
        image: '/categories/categories (10).png',
        group: 'apparel',
        link: '/hoodies-jackets',
    },
]

const filters = [
    { id: 'all', label: 'All' },
    { id: 'corporate', label: 'Corporate' },
    { id: 'marketing', label: 'Marketing' },
    { id: 'apparel', label: 'Apparel' },
    { id: 'packaging', label: 'Packaging' },
]

const focusRing =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5348e2]'

function Badge({ children }) {
    return (
        <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">
            {children}
        </span>
    )
}

function CategoryTile({ cat, featured }) {
    return (
        <Link
            href={cat.link}
            className={`group flex h-full flex-col ${focusRing} ${
                featured ? 'lg:col-span-2 lg:row-span-2' : ''
            }`}
        >
            {/* Image: flat neutral ground so mixed product photos sit consistently */}
            <div
                className={`relative w-full overflow-hidden rounded-xl bg-slate-100 ${
                    featured ? 'aspect-[4/5] lg:aspect-auto lg:min-h-0 lg:flex-1' : 'aspect-[4/5]'
                }`}
            >
                <Image
                    src={cat.image}
                    alt=""
                    fill
                    sizes={
                        featured
                            ? '(min-width: 1024px) 50vw, (min-width: 768px) 33vw, 50vw'
                            : '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw'
                    }
                    className="object-cover sm:object-contain sm:p-3 transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
                />
            </div>

            {/* Caption */}
            <div className="mt-3 flex items-start justify-between gap-3">
                <h3
                    className={`font-semibold leading-snug text-slate-900 decoration-[#5348e2] decoration-2 underline-offset-4 group-hover:underline ${
                        featured ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
                    }`}
                >
                    {cat.name}
                </h3>
                {cat.badge && <Badge>{cat.badge}</Badge>}
            </div>
        </Link>
    )
}

function CatalogTile({ spanTwo }) {
    return (
        <Link
            href="/printing-categories"
            className={`group flex min-h-[10rem] flex-col justify-between rounded-xl border border-dashed border-slate-300 p-5 transition-colors hover:border-[#5348e2] hover:bg-slate-50 sm:p-6 ${focusRing} ${
                spanTwo ? 'lg:col-span-2' : ''
            }`}
        >
            <div>
                <p className="text-base font-semibold text-slate-900 sm:text-lg">
                    Not listed here?
                </p>
                <p className="mt-1 max-w-xs text-sm text-slate-600">
                    The full catalog covers every product we print.
                </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#5348e2] group-hover:text-orange-600">
                View full catalog
                <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
            </span>
        </Link>
    )
}

export default function Categories() {
    const [activeFilter, setActiveFilter] = useState('all')

    const isAll = activeFilter === 'all'
    const visible = categories.filter((c) => isAll || c.group === activeFilter)
    const countFor = (id) =>
        id === 'all' ? categories.length : categories.filter((c) => c.group === id).length

    return (
        <section
            aria-labelledby="categories-heading"
            className="border-b border-slate-100 bg-white py-14 sm:py-20"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Heading */}
                <div className="max-w-2xl">
                    <h2
                        id="categories-heading"
                        className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
                    >
                        What do you need printed?
                    </h2>
                    <p className="mt-3 text-base text-slate-600">
                        Business cards to banners, mugs to hoodies. Pick a category to get started.
                    </p>
                </div>

                {/* Filters */}
                <div className="-mx-4 mt-8 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                    <div className="flex min-w-max gap-6 border-b border-slate-200 sm:gap-8">
                        {filters.map((f) => {
                            const active = activeFilter === f.id
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setActiveFilter(f.id)}
                                    aria-pressed={active}
                                    className={`-mb-px flex items-center gap-1.5 border-b-2 pb-3 text-sm font-semibold transition-colors ${focusRing} ${
                                        active
                                            ? 'border-[#5348e2] text-slate-900'
                                            : 'border-transparent text-slate-500 hover:text-slate-900'
                                    }`}
                                >
                                    {f.label}
                                    <span
                                        className={`text-xs font-medium ${
                                            active ? 'text-[#5348e2]' : 'text-slate-400'
                                        }`}
                                    >
                                        {countFor(f.id)}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </div>

                <p className="sr-only" role="status" aria-live="polite">
                    Showing {visible.length} {visible.length === 1 ? 'category' : 'categories'}
                </p>

                {/* Grid: on large screens the first item leads at double size */}
                <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
                    {visible.map((cat, i) => (
                        <CategoryTile key={cat.id} cat={cat} featured={isAll && i === 0} />
                    ))}
                    <CatalogTile spanTwo={isAll} />
                </div>
            </div>
        </section>
    )
}
