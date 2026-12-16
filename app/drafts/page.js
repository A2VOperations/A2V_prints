"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  getDrafts,
  removeFromDrafts,
  moveToCartFromDraft,
  clearDrafts,
} from "../lib/cartWishlist";
import { renderDesignPreview } from "../lib/designPreview";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F06800]";
const btn = `cursor-pointer rounded-md px-4 py-2.5 text-center text-sm font-bold transition-colors ${focusRing}`;
const primary = `${btn} bg-[#F06800] text-white hover:bg-[#ff7d1a]`;
const secondary = `${btn} border border-slate-300 bg-white text-[#10131C] hover:border-[#10131C]`;
const danger = `${btn} bg-red-700 text-white hover:bg-red-800`;

const titleOf = (d) => d.title || "Untitled design";
const timeOf = (d) => new Date(d.updatedAt || 0).getTime() || 0;

export default function DraftsPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [confirmId, setConfirmId] = useState(null); // draft id or "all"
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const uid = user?.id || null;

  const showToast = (text, toCart = false) => {
    clearTimeout(timer.current);
    setToast({ text, toCart });
    timer.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    async function load() {
      let found = null;
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) found = (await res.json())?.user || null;
      } catch {
        // Not signed in or offline: show guest drafts
      }
      setUser(found);
      setDrafts(getDrafts(found?.id || null));
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (loading) return;
    const refresh = () => setDrafts(getDrafts(uid));
    const events = ["cart-draft-change", "cart-wishlist-change"];
    events.forEach((e) => window.addEventListener(e, refresh));
    return () =>
      events.forEach((e) => window.removeEventListener(e, refresh));
  }, [uid, loading]);

  const remove = (id) => {
    setDrafts(removeFromDrafts(uid, id));
    setConfirmId(null);
    showToast("Draft deleted");
  };

  const moveToCart = (draft) => {
    moveToCartFromDraft(uid, draft);
    setDrafts(getDrafts(uid));
    showToast(`${titleOf(draft)} added to your cart`, true);
  };

  const deleteAll = () => {
    clearDrafts(uid);
    setDrafts([]);
    setConfirmId(null);
    showToast("All drafts deleted");
  };

  const visible = drafts
    .filter((d) => titleOf(d).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) =>
      sort === "name"
        ? titleOf(a).localeCompare(titleOf(b))
        : timeOf(b) - timeOf(a),
    );

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-[#10131C] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-400">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Saved drafts
            </h1>
            <p className="mt-2 text-slate-600" aria-live="polite">
              {loading
                ? "Loading your designs"
                : `${drafts.length} ${drafts.length === 1 ? "design" : "designs"}`}
            </p>
          </div>
          <Link href="/Editer" className={primary}>
            New design
          </Link>
        </header>

        {drafts.length > 0 && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name"
              aria-label="Search drafts by name"
              className={`w-full rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm sm:max-w-xs ${focusRing}`}
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort drafts"
              className={`rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm ${focusRing}`}
            >
              <option value="recent">Last edited</option>
              <option value="name">Name (A to Z)</option>
            </select>

            <div className="flex items-center gap-2 sm:ml-auto">
              {confirmId === "all" ? (
                <>
                  <span className="text-sm font-semibold">
                    Delete all {drafts.length}?
                  </span>
                  <button type="button" onClick={deleteAll} className={danger}>
                    Delete all
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className={secondary}
                  >
                    Keep
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId("all")}
                  className={`text-sm text-slate-600 underline underline-offset-4 hover:text-red-700 ${focusRing}`}
                >
                  Delete all
                </button>
              )}
            </div>
          </div>
        )}

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading &&
            [0, 1, 2, 3].map((i) => (
              <li
                key={i}
                aria-hidden="true"
                className="h-80 animate-pulse rounded-lg bg-slate-200 motion-reduce:animate-none"
              />
            ))}

          {!loading &&
            visible.map((draft) => {
              const image = draft.previewImage || draft.image;
              const twoSided =
                draft.isBackCustomized || draft.backElements?.length > 0;
              const hasCanvasDesign =
                Array.isArray(draft.frontElements) ||
                Boolean(draft.frontBackground);
              const orientation = draft.productOptions?.orientation || "";
              const corners =
                draft.corners || draft.productOptions?.corners || "";
              const size = draft.size || draft.productOptions?.size || "";
              const isVertical = orientation.toLowerCase().includes("vertical");
              const meta = [
                twoSided ? "Front and back" : "Front only",
                draft.size,
              ].filter(Boolean);

              return (
                <li
                  key={draft.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <Link
                    href={`/Editer?draftId=${draft.id}`}
                    aria-label={`Edit ${titleOf(draft)}`}
                    className={`flex h-52 items-center justify-center bg-slate-200 p-4 ${focusRing}`}
                  >
                    {hasCanvasDesign ? (
                      renderDesignPreview(
                        draft.frontElements || [],
                        draft.frontBackground || "#ffffff",
                        corners,
                        orientation,
                        size,
                        isVertical ? 165 : 230,
                      )
                    ) : image ? (
                      <img
                        src={image}
                        alt=""
                        className="max-h-full max-w-full object-contain shadow-lg"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            "/categories/categories (3).webp";
                        }}
                      />
                    ) : (
                      <span className="text-sm text-slate-500">
                        No preview yet
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="truncate font-bold">{titleOf(draft)}</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {meta.join(", ")}
                    </p>
                    <p className="text-sm text-slate-500">
                      {timeOf(draft)
                        ? `Edited ${new Date(draft.updatedAt).toLocaleDateString(
                            "en-IN",
                            { day: "numeric", month: "short", year: "numeric" },
                          )}`
                        : "Edit date not saved"}
                    </p>

                    {confirmId === draft.id ? (
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => remove(draft.id)}
                          className={danger}
                        >
                          Delete draft
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className={secondary}
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <Link
                            href={`/Editer?draftId=${draft.id}`}
                            className={primary}
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => moveToCart(draft)}
                            className={secondary}
                          >
                            Add to cart
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmId(draft.id)}
                          className={`mt-3 self-start text-sm text-slate-500 hover:text-red-700 ${focusRing}`}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
        </ul>

        {!loading && drafts.length === 0 && (
          <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-bold">No drafts yet</h2>
            <p className="mx-auto mt-2 max-w-md text-slate-600">
              Choose “Save Draft” in the editor and your design will appear here.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/Editer" className={primary}>
                Open the editor
              </Link>
              <Link href="/template" className={secondary}>
                Browse templates
              </Link>
            </div>
          </div>
        )}

        {drafts.length > 0 && visible.length === 0 && (
          <p className="py-12 text-center text-slate-600">
            No draft matches “{query}”. Try another name.
          </p>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-4 right-4 z-50 flex items-center justify-between gap-4 rounded-md bg-[#10131C] px-5 py-3 text-sm text-white shadow-xl sm:left-auto"
        >
          <span>{toast.text}</span>
          {toast.toCart && (
            <Link href="/cart" className="font-bold text-[#F06800] underline">
              View cart
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
