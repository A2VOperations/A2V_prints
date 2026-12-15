// app/dashboard/page.js
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getDrafts,
  removeFromDrafts,
  moveToCartFromDraft,
} from "../lib/cartWishlist";
import {
  downloadDesignAsPDF,
  downloadDesignAsJPG,
  downloadPhotoAsPDF,
  downloadPhotoAsJPG,
} from "../lib/designExport";

const renderShapeIcon = (shapeType, fill = "#000000") => {
  switch (shapeType) {
    case "square":
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-none"
        />
      );
    case "circle":
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-full"
        />
      );
    case "triangle":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <polygon points="50,5 95,95 5,95" fill={fill} />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <polygon
            points="50,5 63,35 95,38 71,60 78,92 50,75 22,92 29,60 5,38 37,35"
            fill={fill}
          />
        </svg>
      );
    default:
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-lg shadow-xs"
        />
      );
  }
};

const getCanvasDimensions = (orientationStr = "", sizeStr = "") => {
  const combined = `${sizeStr || ""} ${orientationStr || ""}`;
  const matches = combined.match(
    /(\d+(?:\.\d+)?)\s*(?:mm|cm)?\s*(?:[xX×*])\s*(\d+(?:\.\d+)?)\s*(?:mm|cm)?/i,
  );
  const isVertical = orientationStr.toLowerCase().includes("vertical");
  if (matches && matches[1] && matches[2]) {
    let w = parseFloat(matches[1]);
    let h = parseFloat(matches[2]);
    if (w > 0 && h > 0) {
      if (isVertical && w > h) {
        const temp = w;
        w = h;
        h = temp;
      }
      const maxDim = 620;
      const aspect = w / h;
      if (w >= h) {
        const calcW = maxDim;
        const calcH = Math.max(200, Math.min(620, Math.round(maxDim / aspect)));
        return { width: `${calcW}px`, height: `${calcH}px` };
      } else {
        const calcH = maxDim;
        const calcW = Math.max(200, Math.min(620, Math.round(maxDim * aspect)));
        return { width: `${calcW}px`, height: `${calcH}px` };
      }
    }
  }
  return isVertical
    ? { width: "360px", height: "620px" }
    : { width: "620px", height: "350px" };
};

const getBackgroundStyles = (bgValue) => {
  if (!bgValue || bgValue === "transparent") {
    return { backgroundColor: "transparent", backgroundImage: "none" };
  }
  const isImageOrGradient =
    bgValue.startsWith("http") ||
    bgValue.startsWith("/") ||
    bgValue.startsWith("data:image") ||
    bgValue.startsWith("blob:") ||
    bgValue.startsWith("url(") ||
    bgValue.includes("gradient");
  if (isImageOrGradient) {
    const isDirectUrl =
      bgValue.startsWith("http") ||
      bgValue.startsWith("/") ||
      bgValue.startsWith("data:image") ||
      bgValue.startsWith("blob:");
    return {
      backgroundColor: "transparent",
      backgroundImage: isDirectUrl ? `url("${bgValue}")` : bgValue,
      backgroundPosition: "center",
      backgroundSize: "cover",
      backgroundRepeat: "no-repeat",
    };
  }
  return { backgroundColor: bgValue, backgroundImage: "none" };
};

const renderDesignPreview = (
  elements = [],
  background = "#ffffff",
  corners = "",
  orientation = "",
  size = "",
  maxDim = 150,
) => {
  const mainDim = getCanvasDimensions(orientation, size);
  const mainW = parseFloat(mainDim.width) || 620;
  const mainH = parseFloat(mainDim.height) || 350;

  const isVertical =
    (orientation || "").toLowerCase().includes("vertical") || mainH > mainW;
  const scale = isVertical ? maxDim / mainH : maxDim / mainW;
  const previewW = Math.round(mainW * scale);
  const previewH = Math.round(mainH * scale);

  return (
    <div
      style={{
        width: `${previewW}px`,
        height: `${previewH}px`,
        ...getBackgroundStyles(
          background !== "transparent" ? background : "#ffffff",
        ),
        borderRadius: (corners || "").includes("Rounded")
          ? `${Math.max(8, Math.round(24 * (maxDim / 380)))}px`
          : "0px",
        boxShadow: "0 4px 10px -2px rgba(0,0,0,0.1)",
      }}
      className={`relative overflow-hidden flex items-center justify-center border border-slate-200 select-none bg-white shrink-0 ${(corners || "").includes("Rounded") ? "rounded-xl" : "rounded-none"}`}
    >
      {!elements || elements.length === 0
        ? null
        : elements.map((el, idx) => {
            return (
              <div
                key={`preview-el-${el.id || idx}`}
                style={{
                  position: "absolute",
                  left: `${(el.x || 0) * scale}px`,
                  top: `${(el.y || 0) * scale}px`,
                  width: el.width ? `${el.width * scale}px` : "auto",
                  height: el.height ? `${el.height * scale}px` : "auto",
                  zIndex: el.zIndex || 10,
                }}
                className="pointer-events-none break-words leading-tight select-none"
              >
                {el.type === "image" ? (
                  <img
                    src={el.url}
                    alt={el.label || "Image"}
                    className="w-full h-full object-contain rounded-md"
                  />
                ) : el.type === "svg" ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: el.svgContent || "" }}
                    className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                  />
                ) : el.type === "text" ? (
                  <div
                    style={{
                      fontSize: el.fontSize
                        ? `${Math.max(6, el.fontSize * scale)}px`
                        : "10px",
                      fontFamily: el.fontFamily || "Fira Sans",
                      color: el.color || "#0f172a",
                      fontWeight: el.bold ? "bold" : "normal",
                      fontStyle: el.italic ? "italic" : "normal",
                      textAlign: el.align || "left",
                      lineHeight: 1.25,
                      whiteSpace: "pre-wrap",
                    }}
                    className="w-full break-words"
                  >
                    {el.text || "Text Field"}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full">
                    {renderShapeIcon(el.shapeType, el.fill || "#000000")}
                  </div>
                )}
              </div>
            );
          })}
    </div>
  );
};

export default function UserDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState("orders"); // orders | designs | security

  useEffect(() => {
    async function checkAuthAndLoadOrders() {
      try {
        const res = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });
        const data = await res.json();
        if (!data.user) {
          router.push("/login");
          return;
        }

        // If user is an admin, do NOT show user dashboard -> redirect to /admin
        if (data.user.role === "admin") {
          router.push("/admin");
          return;
        }

        setUser(data.user);

        // Load user's live orders from MongoDB
        try {
          const ordersRes = await fetch("/api/orders");
          if (ordersRes.ok) {
            const ordData = await ordersRes.json();
            setOrders(ordData.data || []);
          }
        } catch (e) {
          console.error("Failed fetching user orders:", e);
        } finally {
          setLoadingOrders(false);
        }
      } catch (err) {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }
    checkAuthAndLoadOrders();
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      window.dispatchEvent(new Event("auth-change"));
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout error:", err);
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f5f6fb]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#9842dc] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium text-sm">
            Loading your member dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#f5f6fb] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-400 mx-auto space-y-8">
        {/* Welcome Profile Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200/80 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#F06800] via-[#f54278] to-[#9842dc] text-white flex items-center justify-center text-2xl font-extrabold shadow-md">
              {user.name ? user.name.charAt(0).toUpperCase() : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                  Welcome, {user.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  Active Member
                </span>
              </div>
              <p className="text-gray-500 text-sm mt-1">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/visiting-cards"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F06800] to-[#f54278] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all"
            >
              Start New Print Order
            </Link>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold shadow-sm hover:bg-red-700 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loggingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-4 border-b border-gray-200 pb-2">
          <button
            onClick={() => setActiveTab("orders")}
            className={`pb-2 px-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === "orders"
                ? "border-[#9842dc] text-[#9842dc]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            My Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("designs")}
            className={`pb-2 px-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === "designs"
                ? "border-[#9842dc] text-[#9842dc]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            Saved Designs
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`pb-2 px-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
              activeTab === "security"
                ? "border-[#9842dc] text-[#9842dc]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            Account Security
          </button>
        </div>

        {/* TAB 1: MY ORDERS (LIVE FROM MONGODB) */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">
                  Your Print Order History
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  Real-time status tracking directly connected to the A2V
                  production team.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-purple-50 text-[#9842dc] text-xs font-bold border border-purple-100">
                ⚡ Future Payment Gateway Ready
              </span>
            </div>

            {loadingOrders ? (
              <div className="p-12 text-center text-gray-400 text-sm">
                Loading orders from MongoDB...
              </div>
            ) : orders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-xs tracking-wider">
                    <tr>
                      <th className="py-4 px-6">Order ID</th>
                      <th className="py-4 px-6">Ordered Products</th>
                      <th className="py-4 px-6">Order Date</th>
                      <th className="py-4 px-6">Live Status</th>
                      <th className="py-4 px-6">Payment</th>
                      <th className="py-4 px-6 text-right">Total</th>
                      <th className="py-4 px-6 text-right">
                        Details & Artwork
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orders.map((ord) => {
                      const oid = ord.orderId || ord.id || ord._id;
                      return (
                        <tr
                          key={oid}
                          className="hover:bg-gray-50/70 transition-colors"
                        >
                          <td className="py-4 px-6 font-bold text-[#9842dc]">
                            {oid}
                          </td>
                          <td className="py-4 px-6 text-gray-800 max-w-sm">
                            <p className="font-semibold text-gray-900 truncate">
                              {(() => {
                                let txt = ord.itemsSummary || "";
                                if (txt.includes("undefined") || !txt) {
                                  if (
                                    Array.isArray(ord.items) &&
                                    ord.items.length > 0
                                  ) {
                                    const names = ord.items
                                      .map(
                                        (i) =>
                                          i.name || i.title || i.productName,
                                      )
                                      .filter((n) => n && n !== "undefined");
                                    if (names.length > 0)
                                      return names.join(", ");
                                  }
                                  return "Premium Visiting Cards (Custom Print)";
                                }
                                return txt;
                              })()}
                            </p>
                            {ord.items &&
                              Array.isArray(ord.items) &&
                              ord.items.length > 0 && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {ord.items
                                    .map(
                                      (i) =>
                                        i.name ||
                                        i.title ||
                                        "Custom Print Item",
                                    )
                                    .filter((n) => n && n !== "undefined")
                                    .join(" + ")}
                                </p>
                              )}
                          </td>
                          <td className="py-4 px-6 text-gray-500 text-xs">
                            {ord.createdAt
                              ? new Date(ord.createdAt).toLocaleDateString()
                              : "Recently"}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${
                                ord.status === "Delivered"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : ord.status === "Printing"
                                    ? "bg-amber-100 text-amber-800"
                                    : ord.status === "Shipped"
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-purple-100 text-purple-800"
                              }`}
                            >
                              {ord.status || "Processing"}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded">
                              {ord.paymentStatus || "Pending"} (Gateway Ready)
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right font-extrabold text-gray-900">
                            ₹{Number(ord.total || 0).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-all cursor-pointer inline-flex items-center gap-1"
                            >
                              <span>🎨</span> View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-purple-50 text-[#9842dc] flex items-center justify-center mx-auto text-2xl">
                  🛒
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    No print orders yet
                  </h3>
                  <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                    Once you place an order, you can track production, shipment,
                    and re-order items right here.
                  </p>
                </div>
                <Link
                  href="/visiting-cards"
                  className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-[#F06800] to-[#f54278] text-white font-bold text-sm shadow-sm hover:opacity-95"
                >
                  Browse Catalog & Place Order
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SAVED DESIGNS / DRAFTS */}
        {activeTab === "designs" && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-gray-900">
                  Your Saved Design Drafts
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Custom editor layouts, modified templates, and saved artwork
                  ready to customize or order.
                </p>
              </div>
              <Link
                href="/Editer"
                className="px-5 py-2.5 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-white font-extrabold text-xs sm:text-sm shadow-sm transition-all shrink-0"
              >
                + New Studio Design
              </Link>
            </div>

            {(() => {
              const userDrafts = getDrafts(user.id);
              if (userDrafts.length === 0) {
                return (
                  <div className="text-center py-10 space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#38bdf8] flex items-center justify-center mx-auto text-2xl">
                      🎨
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-gray-900">
                        No saved drafts found
                      </h4>
                      <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                        Customize any product layout or template in our Studio
                        Editor and click &quot;Save Draft&quot; to view them
                        here.
                      </p>
                    </div>
                    <Link
                      href="/Editer"
                      className="inline-block px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
                    >
                      Open Studio Editor
                    </Link>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {userDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="border border-gray-200 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow bg-gray-50/50"
                    >
                      <div>
                        <div className="h-36 bg-white rounded-xl border border-gray-100 flex items-center justify-center p-3 mb-3 overflow-hidden">
                          <img
                            src={
                              draft.previewImage ||
                              draft.image ||
                              "/categories/categories (3).webp"
                            }
                            alt={draft.title}
                            className="max-h-full max-w-full object-contain"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src =
                                "/categories/categories (3).webp";
                            }}
                          />
                        </div>
                        <h4 className="font-extrabold text-gray-900 text-sm line-clamp-1">
                          {draft.title}
                        </h4>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Card Size: {draft.size || "91.8mm x 53.8mm"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-200/60">
                        <Link
                          href={`/Editer?draftId=${draft.id}`}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#38bdf8] text-white font-extrabold text-xs text-center hover:bg-[#0ea5e9] transition-colors"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            moveToCartFromDraft(user.id, draft);
                            router.push("/cart");
                          }}
                          className="flex-1 py-2 px-3 rounded-lg bg-slate-900 text-white font-bold text-xs text-center hover:bg-slate-800 transition-colors"
                        >
                          Order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            removeFromDrafts(user.id, draft.id);
                            setUser({ ...user }); // trigger re-render
                          }}
                          className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                          title="Delete Draft"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 3: ACCOUNT SECURITY */}
        {activeTab === "security" && (
          <div className="bg-white rounded-2xl p-8 border border-gray-200/80 shadow-sm space-y-4 max-w-xl">
            <h3 className="text-lg font-bold text-gray-900">
              Account Profile & Security
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-500">Full Name</span>
                <span className="font-semibold text-gray-900">{user.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-500">Email Address</span>
                <span className="font-semibold text-gray-900">
                  {user.email}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-500">Role Privilege</span>
                <span className="font-semibold text-emerald-600 capitalize">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Quick Action Banner */}
        <div className="bg-gradient-to-r from-[#9842dc] via-[#f54278] to-[#F06800] rounded-2xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">
              Need Custom Artwork or Logo Identity?
            </h2>
            <p className="text-white/80 text-sm mt-1 max-w-xl">
              Work with our design team to create print-ready vector artwork for
              your brand.
            </p>
          </div>
          <Link
            href="/graphic-services"
            className="px-6 py-3 rounded-xl bg-white text-gray-900 font-bold text-sm shadow-md hover:bg-gray-50 transition-all shrink-0"
          >
            Explore Design Services
          </Link>
        </div>
        {/* ORDER DETAILS & VECTOR ARTWORK EPS / JPG EXPORT MODAL */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
            <div className="max-w-4xl w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-slate-200 max-h-[92vh] flex flex-col my-auto text-slate-900">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                      Order Details & Artwork Downloads
                    </h2>
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                      {selectedOrder.status || "Processing"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-1">
                    Order ID:{" "}
                    <span className="font-bold text-[#9842dc]">
                      {selectedOrder.orderId || selectedOrder._id}
                    </span>{" "}
                    • Placed:{" "}
                    {selectedOrder.createdAt
                      ? new Date(selectedOrder.createdAt).toLocaleString()
                      : "Recently"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-lg cursor-pointer transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Modal Content Scrollable Area */}
              <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                {/* Customer & Payment Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Customer Information
                    </span>
                    <p className="text-sm font-extrabold text-slate-900">
                      {selectedOrder.customer?.name || user?.name || "Customer"}
                    </p>
                    <p className="text-xs text-slate-600">
                      📧 {selectedOrder.customer?.email || user?.email || "N/A"}
                    </p>
                    <p className="text-xs text-slate-600">
                      📞 {selectedOrder.customer?.phone || "+91 98765 43210"}
                    </p>
                    <p className="text-xs text-slate-600">
                      📍{" "}
                      {selectedOrder.customer?.address ||
                        "Standard Delivery Address"}
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Order Summary
                    </span>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500 font-medium">
                        Grand Total:
                      </span>
                      <span className="text-lg font-black text-slate-900">
                        ₹{Number(selectedOrder.total || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500 font-medium">
                        Payment Status:
                      </span>
                      <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {selectedOrder.paymentStatus || "Pending"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500 font-medium">
                        Payment Method:
                      </span>
                      <span className="font-semibold text-slate-700">
                        {selectedOrder.paymentMethod || "Gateway Future Ready"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Items & Vector EPS Downloads */}
                <div className="space-y-5">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-2">
                    Order Items & Custom Artwork (
                    {selectedOrder.items?.length || 0})
                  </h3>

                  {(selectedOrder.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-black text-slate-900 text-base">
                            {item.name || item.title || "Custom Print Item"}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Qty:{" "}
                            <span className="font-extrabold text-slate-800">
                              {item.quantity || 1}
                            </span>{" "}
                            • Unit Price:{" "}
                            <span className="font-extrabold text-slate-800">
                              ₹{item.price || 0}
                            </span>{" "}
                            • Quality:{" "}
                            <span className="font-bold text-slate-700">
                              {item.quality || "Standard"}
                            </span>
                          </p>
                        </div>
                        <span className="text-base font-black text-slate-900">
                          ₹{(item.price || 0) * (item.quantity || 1)}
                        </span>
                      </div>

                      {/* Custom Design Vector Previews & Downloads */}
                      {item.customDesign
                        ? (() => {
                            const itemDim = getCanvasDimensions(
                              item.customDesign.productOptions?.orientation,
                              item.customDesign.productOptions?.size,
                            );
                            const itemW = parseFloat(itemDim.width) || 620;
                            const itemH = parseFloat(itemDim.height) || 350;

                            return (
                              <div className="bg-slate-50/90 rounded-2xl p-4 border border-slate-200 space-y-4">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                                    <span>🎨</span> Studio Custom Design
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <a
                                      href="https://www.canva.com/upload"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] font-black px-2.5 py-1 rounded-full bg-purple-600 hover:bg-purple-700 text-white transition-colors inline-flex items-center gap-1 shadow-2xs"
                                    >
                                      <span>🎨</span> Open in Canva.com
                                    </a>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                  {/* Front Side */}
                                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 flex flex-col items-center">
                                    <span className="text-xs font-extrabold text-slate-700 uppercase">
                                      Front Side Preview
                                    </span>
                                    {renderDesignPreview(
                                      item.customDesign.frontElements,
                                      item.customDesign.frontBackground,
                                      item.customDesign.corners,
                                      item.customDesign.productOptions
                                        ?.orientation,
                                      item.customDesign.productOptions?.size,
                                      180,
                                    )}

                                    <div className="w-full flex flex-col gap-2 pt-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadDesignAsPDF(
                                            item.customDesign.frontElements,
                                            item.customDesign.frontBackground,
                                            itemW,
                                            itemH,
                                            `${selectedOrder.orderId || "order"}-front-design.pdf`,
                                          )
                                        }
                                        className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                                      >
                                        <span>🎨</span>
                                        <span>
                                          Download Front Canva File (.pdf)
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadDesignAsJPG(
                                            item.customDesign.frontElements,
                                            item.customDesign.frontBackground,
                                            itemW,
                                            itemH,
                                            `${selectedOrder.orderId || "order"}-front-design.jpg`,
                                          )
                                        }
                                        className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                                      >
                                        <span>🖼️</span>
                                        <span>Download Front Image (.jpg)</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Back Side */}
                                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 flex flex-col items-center">
                                    <span className="text-xs font-extrabold text-slate-700 uppercase">
                                      Back Side{" "}
                                      {item.customDesign.isBackCustomized
                                        ? "Preview"
                                        : "(Default / Blank)"}
                                    </span>
                                    {renderDesignPreview(
                                      item.customDesign.backElements,
                                      item.customDesign.backBackground,
                                      item.customDesign.corners,
                                      item.customDesign.productOptions
                                        ?.orientation,
                                      item.customDesign.productOptions?.size,
                                      180,
                                    )}

                                    <div className="w-full flex flex-col gap-2 pt-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadDesignAsPDF(
                                            item.customDesign.backElements,
                                            item.customDesign.backBackground,
                                            itemW,
                                            itemH,
                                            `${selectedOrder.orderId || "order"}-back-design.pdf`,
                                          )
                                        }
                                        className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                                      >
                                        <span>🎨</span>
                                        <span>
                                          Download Back Canva File (.pdf)
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadDesignAsJPG(
                                            item.customDesign.backElements,
                                            item.customDesign.backBackground,
                                            itemW,
                                            itemH,
                                            `${selectedOrder.orderId || "order"}-back-design.jpg`,
                                          )
                                        }
                                        className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                                      >
                                        <span>🖼️</span>
                                        <span>Download Back Image (.jpg)</span>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })()
                        : null}

                      {/* Separate Individual Added Images & Logos Download Section */}
                      {(() => {
                        const allAddedImages = [];
                        if (item.customDesign?.frontElements) {
                          item.customDesign.frontElements.forEach((el, idx) => {
                            if (
                              (el.type === "image" || el.type === "svg") &&
                              (el.url || el.svgContent)
                            ) {
                              allAddedImages.push({
                                source: "Front Side Design",
                                label: el.label || `Front Image #${idx + 1}`,
                                url: el.url,
                                svgContent: el.svgContent,
                              });
                            }
                          });
                        }
                        if (item.customDesign?.backElements) {
                          item.customDesign.backElements.forEach((el, idx) => {
                            if (
                              (el.type === "image" || el.type === "svg") &&
                              (el.url || el.svgContent)
                            ) {
                              allAddedImages.push({
                                source: "Back Side Design",
                                label: el.label || `Back Image #${idx + 1}`,
                                url: el.url,
                                svgContent: el.svgContent,
                              });
                            }
                          });
                        }
                        if (
                          item.uploadedImageUrls &&
                          item.uploadedImageUrls.length > 0
                        ) {
                          item.uploadedImageUrls.forEach((url, idx) => {
                            allAddedImages.push({
                              source: "Uploaded Photo",
                              label: `Uploaded Photo #${idx + 1}`,
                              url,
                            });
                          });
                        } else if (item.uploadedImageUrl) {
                          allAddedImages.push({
                            source: "Uploaded Artwork",
                            label: item.uploadedFile || "Uploaded Artwork File",
                            url: item.uploadedImageUrl,
                          });
                        }

                        if (allAddedImages.length === 0) return null;

                        return (
                          <div className="bg-amber-50/90 rounded-2xl p-4 border border-amber-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                                <span>🖼️</span> Individual Added Images & Logos
                                ({allAddedImages.length})
                              </span>
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                                Separate High-Res Downloads
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-4 items-center">
                              {allAddedImages.map((imgObj, iIdx) => (
                                <div
                                  key={iIdx}
                                  className="flex flex-col items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs w-36"
                                >
                                  <div className="w-24 h-24 bg-slate-50 rounded-lg overflow-hidden flex items-center justify-center border border-slate-100 p-1">
                                    {imgObj.url ? (
                                      <img
                                        src={imgObj.url}
                                        alt={imgObj.label}
                                        className="w-full h-full object-contain"
                                      />
                                    ) : imgObj.svgContent ? (
                                      <div
                                        dangerouslySetInnerHTML={{
                                          __html: imgObj.svgContent,
                                        }}
                                        className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                                      />
                                    ) : null}
                                  </div>
                                  <div className="text-center w-full">
                                    <p
                                      className="text-[11px] font-black text-slate-800 truncate"
                                      title={imgObj.label}
                                    >
                                      {imgObj.label}
                                    </p>
                                    <span className="text-[9px] font-bold text-slate-500 uppercase block truncate">
                                      {imgObj.source}
                                    </span>
                                  </div>
                                  <div className="flex flex-col gap-1.5 w-full pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadPhotoAsPDF(
                                          imgObj.url,
                                          `${selectedOrder.orderId || "order"}-image-${iIdx + 1}.pdf`,
                                        )
                                      }
                                      className="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1"
                                    >
                                      <span>📄</span> Download PDF
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadPhotoAsJPG(
                                          imgObj.url,
                                          `${selectedOrder.orderId || "order"}-image-${iIdx + 1}.jpg`,
                                        )
                                      }
                                      className="w-full py-1.5 rounded-lg bg-[#F06800] hover:bg-[#d95d00] text-white font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1"
                                    >
                                      <span>📥</span> Download JPG
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
