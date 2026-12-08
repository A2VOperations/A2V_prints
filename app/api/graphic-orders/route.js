// app/api/graphic-orders/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/mongodb";
import GraphicOrder from "@/app/models/GraphicOrder";
import User from "@/models/User";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;
  const userId = payload.userId || payload.id;
  if (!userId) return null;
  await connectDB();
  const user = await User.findById(userId);
  return user
    ? { id: user._id.toString(), role: user.role, name: user.name, email: user.email }
    : null;
}

export async function GET(request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const filter = {};
    if (status && status !== "all") {
      filter.status = status;
    }

    if (user && user.role === "admin") {
      const orders = await GraphicOrder.find(filter).sort({ createdAt: -1 }).lean();
      return NextResponse.json({ success: true, count: orders.length, data: orders });
    }

    if (user) {
      filter.userId = user.id;
      const orders = await GraphicOrder.find(filter).sort({ createdAt: -1 }).lean();
      return NextResponse.json({ success: true, count: orders.length, data: orders });
    }

    return NextResponse.json({ success: true, count: 0, data: [] });
  } catch (error) {
    console.error("GET /api/graphic-orders error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch graphic orders" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    const body = await request.json();

    if (!body.serviceId && !body.serviceName) {
      return NextResponse.json(
        { success: false, error: "serviceId or serviceName is required for a graphic order" },
        { status: 400 }
      );
    }

    const orderId = body.orderId || `GORD-${Math.floor(1000 + Math.random() * 9000)}`;

    const { ensureCloudinaryUrl } = await import("@/app/lib/cloudinary");
    const rawRefFiles = Array.isArray(body.brief?.referenceFiles)
      ? body.brief.referenceFiles
      : [];
    const uploadedRefFiles = await Promise.all(
      rawRefFiles.map((fileUrl) => ensureCloudinaryUrl(String(fileUrl), "a2v_graphic_orders"))
    );

    const numericTotal =
      typeof body.total === "number"
        ? body.total
        : parseFloat(String(body.total || body.price || 0).replace(/[^0-9.]/g, "")) || 0;

    const newOrder = await GraphicOrder.create({
      orderId,
      userId: user ? user.id : body.userId || "guest",
      customer: {
        name: body.customer?.name || (user ? user.name : "Customer"),
        email: body.customer?.email || (user ? user.email : "customer@example.com"),
        phone: body.customer?.phone || "",
        company: body.customer?.company || "",
      },
      serviceId: String(body.serviceId || "custom-graphic"),
      serviceName: String(body.serviceName || "Graphic Design Service"),
      categorySlug: body.categorySlug ? String(body.categorySlug) : undefined,
      packageTier: body.packageTier ? String(body.packageTier) : "Standard",
      brief: {
        brandName: body.brief?.brandName || "",
        tagline: body.brief?.tagline || "",
        industry: body.brief?.industry || "",
        targetAudience: body.brief?.targetAudience || "",
        colorPreferences: body.brief?.colorPreferences || "",
        styleNotes: body.brief?.styleNotes || "",
        referenceLinks: Array.isArray(body.brief?.referenceLinks)
          ? body.brief.referenceLinks
          : [],
        referenceFiles: uploadedRefFiles,
      },
      revisionsAllowed: Number(body.revisionsAllowed) || 3,
      revisionsUsed: 0,
      deliverables: [],
      assignedDesigner: body.assignedDesigner || "Unassigned",
      total: numericTotal,
      status: "Brief Submitted",
      paymentStatus: body.paymentStatus || "Pending",
      paymentMethod: body.paymentMethod || "Gateway Future Ready",
    });

    return NextResponse.json({ success: true, data: newOrder }, { status: 201 });
  } catch (error) {
    console.error("POST /api/graphic-orders error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create graphic order" },
      { status: 500 }
    );
  }
}
