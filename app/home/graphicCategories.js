'use client'

import Link from 'next/link'
import React, { useCallback, useEffect, useRef, useState } from 'react'

const categories = [
    {
        id: 1,
        name: 'Logo & Identity',
        image: 'https://cdn.dribbble.com/userupload/43836191/file/original-b8a0689eac221e7251b6d3003b9b8d4c.png?resize=1504x1127&vertical=center',
        badge: 'Popular',
        link: '/logo-identity-design',
    },
    {
        id: 2,
        name: 'Graphic Design',
        image: 'https://cdn.dribbble.com/userupload/42531516/file/original-c1d3716043e3a426e1e1471197fb08c5.jpg?resize=1504x1177&vertical=center',
        badge: 'Trending',
        link: '/graphic-design',
    },
    {
        id: 3,
        name: 'Web Design',
        image: 'https://cdn.dribbble.com/userupload/41515672/file/original-d7b0d58ba561acc5f345b261493db68b.png?resize=1504x1128&vertical=center',
        badge: 'High ROI',
        link: '/web-design',
    },
    {
        id: 4,
        name: 'Digital Marketing',
        image: 'https://cdn.dribbble.com/userupload/27119923/file/original-c3c1a4ce8d1792261d73e97127530ec6.png?resize=1504x1128&vertical=center',
        badge: 'New',
        link: '/digital-marketing',
    },
    {
        id: 5,
        name: 'Outdoor & Signage',
        image: 'https://cdn.dribbble.com/userupload/46584152/file/4d07c465cf0084c269ac9af4f8cf234d.jpg?resize=1504x1203&vertical=center',
        badge: 'High Impact',
        link: '/outdoor-signage',
    },
    {
        id: 6,
        name: 'Print Design',
        // NOTE: same image as Outdoor & Signage. Swap in a print-specific one.
        image: 'https://cdn.dribbble.com/userupload/46584152/file/4d07c465cf0084c269ac9af4f8cf234d.jpg?resize=1504x1203&vertical=center',
        badge: 'Best Seller',
        link: '/print-design',
    },
    {
        id: 7,
        name: 'Product & Merchandise',
        image: 'https://cdn.dribbble.com/userupload/46205579/file/2f3e2f7e3469ad598ba64c4bacc0133a.jpg?resize=1504x1128&vertical=center',
        link: '/Product-Merchandize',
    },
    {
        id: 8,
        name: 'Art & Illustration',
        image: 'https://cdn.dribbble.com/userupload/45324630/file/d3979b62cfcf4cf3e4bae37f8e67e578.png?resize=1504x1128&vertical=center',
        link: '/Art-Illustration',
    },
]

const focusRing =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5348e2]'

function ArrowButton({ direction, disabled, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={direction === 'left' ? 'Previous services' : 'Next services'}
            className={`flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-700 transition-colors hover:border-[#5348e2] hover:text-[#5348e2] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:border-slate-200 disabled:hover:text-slate-300 ${focusRing}`}
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                {direction === 'left' ? <path d="M10 3L5 8l5 5" /> : <path d="M6 3l5 5-5 5" />}
            </svg>
        </button>
    )
}

export default function GraphicCategories() {
    const trackRef = useRef(null)
    const [canPrev, setCanPrev] = useState(false)
    const [canNext, setCanNext] = useState(true)

    const updateEdges = useCallback(() => {
        const el = trackRef.current
        if (!el) return
        setCanPrev(el.scrollLeft > 4)
        setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    }, [])

    useEffect(() => {
        updateEdges()
        window.addEventListener('resize', updateEdges)
        return () => window.removeEventListener('resize', updateEdges)
    }, [updateEdges])

    const scrollByPage = (dir) => {
        const el = trackRef.current
        if (!el) return
        el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
    }

    return (
        <section
            aria-labelledby="graphic-categories-heading"
            className="overflow-hidden border-b border-slate-100 bg-white py-14 sm:py-20"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Heading + controls */}
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <h2
                            id="graphic-categories-heading"
                            className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
                        >
                            What do you need designed?
                        </h2>
                        <p className="mt-3 text-base text-slate-600">
                            Logos to signage, illustration to ads. Choose a service to get started.
                        </p>
                    </div>

                    <div className="flex items-center gap-5">
                        <Link
                            href="/graphics-categories"
                            className={`group inline-flex items-center gap-2 text-sm font-semibold text-[#5348e2] hover:text-orange-600 ${focusRing}`}
                        >
                            View all services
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
                        </Link>
                        <div className="hidden items-center gap-2 lg:flex">
                            <ArrowButton direction="left" disabled={!canPrev} onClick={() => scrollByPage(-1)} />
                            <ArrowButton direction="right" disabled={!canNext} onClick={() => scrollByPage(1)} />
                        </div>
                    </div>
                </div>

                {/* Track: bleeds to the screen edge on mobile so the next card peeks in */}
                <div
                    ref={trackRef}
                    onScroll={updateEdges}
                    role="region"
                    aria-label="Graphic design services"
                    className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
                    style={{ scrollPaddingInline: '1rem' }}
                >
                    {categories.map((cat) => (
                        <Link
                            key={cat.id}
                            href={cat.link}
                            className={`group w-[72%] shrink-0 snap-start sm:w-[300px] lg:w-[340px] ${focusRing}`}
                        >
                            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={cat.image}
                                    alt=""
                                    loading="lazy"
                                    draggable={false}
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
                                />
                            </div>
                            <div className="mt-3 flex items-start justify-between gap-3">
                                <h3 className="text-base font-semibold leading-snug text-slate-900 decoration-[#5348e2] decoration-2 underline-offset-4 group-hover:underline">
                                    {cat.name}
                                </h3>
                                {cat.badge && (
                                    <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">
                                        {cat.badge}
                                    </span>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    )
}