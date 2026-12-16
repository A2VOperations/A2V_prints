"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  getCart,
  addToCart,
  updateCartQty,
  removeFromCart,
  clearCart,
} from "../lib/cartWishlist";
import { renderDesignPreview } from "../lib/designPreview";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F06800]";
const btn = `cursor-pointer rounded-md px-5 py-3 text-center text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const primary = `${btn} bg-[#F06800] text-white hover:bg-[#ff7d1a]`;
const secondary = `${btn} border border-slate-300 bg-white hover:border-[#10131C]`;
const textBtn = `cursor-pointer text-sm font-semibold underline underline-offset-4 ${focusRing}`;

const PROMOS = { A2V10: 10, WELCOME10: 10, PRINT20: 20 };
const EXPRESS_FEE = 149;

const parsePrice = (value) => {
  const n = parseFloat(String(value || "").replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? 299 : n;
};
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

async function fetchUser() {
  try {
    const res = await fetch("/api/auth/me", {
      credentials: "include",
      cache: "no-store",
    });
    return res.ok ? (await res.json())?.user || null : null;
  } catch {
    return null;
  }
}

function DesignPreview({ design }) {
  const options = design.productOptions;
  return (
    <div className="mt-4 flex flex-wrap gap-4 rounded-md bg-slate-100 p-4">
      {[
        ["Front", design.frontElements, design.frontBackground],
        ["Back", design.backElements, design.backBackground],
      ].map(([side, elements, background]) => (
        <figure key={side}>
          {renderDesignPreview(
            elements,
            background,
            design.corners || options?.corners,
            options?.orientation,
            options?.size,
            150,
          )}
          <figcaption className="mt-1 text-center text-xs text-slate-600">
            {side}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function UploadedArtwork({ item }) {
  const images = item.uploadedImageUrls?.length
    ? item.uploadedImageUrls
    : [item.uploadedImageUrl].filter(Boolean);
  const names = item.uploadedFiles?.length
    ? item.uploadedFiles
    : [item.uploadedFile].filter(Boolean);
  if (!images.length && !names.length) return null;

  return (
    <div className="mt-4 flex items-center gap-3 rounded-md bg-slate-100 p-3">
      {images.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`Artwork ${i + 1}`}
          className="h-16 w-16 rounded bg-white object-contain"
        />
      ))}
      <p className="min-w-0 break-words text-sm text-slate-700">
        {names.join(", ") || "Artwork attached"}
      </p>
    </div>
  );
}

export default function CartPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoError, setPromoError] = useState("");
  const [shipping, setShipping] = useState("standard");
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [placed, setPlaced] = useState(false);
  const uid = user?.id || null;

  useEffect(() => {
    async function load() {
      const found = await fetchUser();
      if (found) {
        const guest = getCart(null);
        if (guest.length) {
          guest.forEach((item) => addToCart(found.id, item));
          clearCart(null);
        }
      }
      setUser(found);
      setCart(getCart(found?.id || null));
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (loading) return;
    const refresh = () => setCart(getCart(uid));
    window.addEventListener("cart-wishlist-change", refresh);
    return () => window.removeEventListener("cart-wishlist-change", refresh);
  }, [uid, loading]);

  const subtotal = cart.reduce(
    (sum, i) => sum + parsePrice(i.price) * (i.quantity || 1),
    0,
  );
  const off = Math.round((subtotal * discount) / 100);
  const gst = Math.round((subtotal - off) * 0.18);
  const fee = shipping === "express" ? EXPRESS_FEE : 0;
  const total = subtotal - off + gst + fee;

  const applyPromo = (e) => {
    e.preventDefault();
    const percent = PROMOS[code.trim().toUpperCase()] || 0;
    setDiscount(percent);
    setPromoError(percent ? "" : "That code isn’t valid.");
  };

  const editDesign = (design) => {
    sessionStorage.setItem("a2v_editor_session", JSON.stringify(design));
    window.location.href = "/Editer";
  };

  const placeOrder = async () => {
    setPlacing(true);
    setOrderError("");
    const active = user || (await fetchUser());
    if (!active) {
      window.location.href = "/login?redirect=/cart";
      return;
    }
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name: active.name || "Customer", email: active.email },
          items: cart,
          itemsSummary: cart
            .map(
              (i) =>
                `${i.quantity || 1}x ${i.name || i.title || "Custom Print Product"}`,
            )
            .join(", "),
          total,
          status: "Processing",
          paymentStatus: "Pending",
          paymentMethod: "Gateway Future Ready",
        }),
      });
      if (!res.ok) throw new Error("Order request failed");
      clearCart(active.id);
      clearCart(null);
      setCart([]);
      setPlaced(true);
    } catch (err) {
      console.error(err);
      setOrderError(
        "We couldn’t confirm your order. Your cart is still saved. Check your dashboard before trying again.",
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-[#10131C] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-400">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Your cart
          </h1>
          <Link href="/printing-categories" className={textBtn}>
            Continue shopping
          </Link>
        </header>

        {loading ? (
          <p className="mt-10 text-slate-600" role="status">
            Loading your cart
          </p>
        ) : placed ? (
          <div role="status" className="mt-8 rounded-lg bg-white p-10 text-center">
            <h2 className="text-2xl font-bold">Order received</h2>
            <p className="mt-2 text-slate-600">
              Payment is still pending. You can follow the order in your
              dashboard.
            </p>
            <Link href="/dashboard" className={`${primary} mt-6 inline-block`}>
              View my orders
            </Link>
          </div>
        ) : cart.length === 0 ? (
          <div className="mt-8 rounded-lg border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-bold">Your cart is empty</h2>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/visiting-cards" className={primary}>
                Browse visiting cards
              </Link>
              <Link href="/banner-poster" className={secondary}>
                Browse banners and posters
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
            <ul className="space-y-4">
              {cart.map((item) => {
                const unit = parsePrice(item.price);
                const qty = item.quantity || 1;
                const details = [
                  item.qtyOption,
                  item.quality?.replace(
                    /Uploaded File[s]?(\s*\([0-9]+\))?: .*$/,
                    "Custom print quality",
                  ),
                  item.style,
                  ...(Array.isArray(item.customSelections)
                    ? item.customSelections.map((c) => `${c.name}: ${c.choice}`)
                    : []),
                ].filter(Boolean);

                return (
                  <li key={item.id} className="rounded-lg bg-white p-5 sm:p-6">
                    <div className="flex justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold">
                          {item.title || item.name}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                          {details.join(", ")}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-lg font-extrabold">
                          {rupees(unit * qty)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {rupees(unit)} each
                        </p>
                      </div>
                    </div>

                    {item.customDesign ? (
                      <DesignPreview design={item.customDesign} />
                    ) : (
                      <UploadedArtwork item={item} />
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-5">
                      <div className="flex items-center rounded-md border border-slate-300">
                        {[-1, 1].map((step) => (
                          <button
                            key={step}
                            type="button"
                            disabled={placing || (step < 0 && qty <= 1)}
                            aria-label={
                              step < 0 ? "Decrease quantity" : "Increase quantity"
                            }
                            onClick={() =>
                              setCart(updateCartQty(uid, item.id, qty + step))
                            }
                            className={`h-10 w-10 cursor-pointer text-lg disabled:opacity-30 ${step < 0 ? "order-1" : "order-3"} ${focusRing}`}
                          >
                            {step < 0 ? "−" : "+"}
                          </button>
                        ))}
                        <span className="order-2 w-10 text-center text-sm font-bold">
                          {qty}
                        </span>
                      </div>
                      {item.customDesign && (
                        <button
                          type="button"
                          onClick={() => editDesign(item.customDesign)}
                          className={textBtn}
                        >
                          Edit design
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={placing}
                        onClick={() => setCart(removeFromCart(uid, item.id))}
                        className={`${textBtn} text-red-700`}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="rounded-lg border-t-4 border-[#F06800] bg-white p-6 lg:sticky lg:top-24">
              <h2 className="text-xl font-bold">Order summary</h2>

              <fieldset className="mt-5 space-y-2">
                <legend className="mb-2 text-sm font-semibold">Delivery</legend>
                {[
                  ["standard", "Standard, 2–3 days production", "Free"],
                  ["express", "Express priority dispatch", rupees(EXPRESS_FEE)],
                ].map(([value, label, price]) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-300 p-3 text-sm has-checked:border-[#10131C] has-checked:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name="shipping"
                      checked={shipping === value}
                      onChange={() => setShipping(value)}
                      className="accent-[#F06800]"
                    />
                    <span className="flex-1">{label}</span>
                    <span className="font-semibold">{price}</span>
                  </label>
                ))}
              </fieldset>

              <form onSubmit={applyPromo} className="mt-5 flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Promo code"
                  aria-label="Promo code"
                  className={`min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm uppercase placeholder:normal-case ${focusRing}`}
                />
                <button type="submit" className={secondary}>
                  Apply
                </button>
              </form>
              {promoError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {promoError}
                </p>
              )}

              <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
                {[
                  ["Subtotal", rupees(subtotal)],
                  discount && [`Discount (${discount}%)`, `−${rupees(off)}`],
                  ["Delivery", fee ? rupees(fee) : "Free"],
                  ["GST (18%)", rupees(gst)],
                ]
                  .filter(Boolean)
                  .map(([label, value]) => (
                    <div key={label} className="flex justify-between">
                      <dt className="text-slate-600">{label}</dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  ))}
                <div className="flex justify-between border-t border-slate-200 pt-3 text-xl font-extrabold">
                  <dt>Total</dt>
                  <dd>{rupees(total)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={placeOrder}
                disabled={placing}
                className={`${primary} mt-5 w-full`}
              >
                {placing ? "Placing order" : "Place order"}
              </button>
              {orderError && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {orderError}
                </p>
              )}
              <p className="mt-3 text-center text-xs text-slate-500">
                Free reprint for printing defects or transit damage.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}