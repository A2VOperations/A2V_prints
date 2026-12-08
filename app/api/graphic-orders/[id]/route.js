// app/api/graphic-orders/[id]/route.js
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
  return user ? { id: user._id.toString(), role: user.role } : null;
}

function buildOrderQuery(id) {
  const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(id);
  return isValidObjectId ? { $or: [{ orderId: id }, { _id: id }] } : { orderId: id };
}

export async function GET(request, { params }) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    const { id } = await params;

    const order = await GraphicOrder.findOne(buildOrderQuery(id)).lean();
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Graphic order not found" },
        { status: 404 }
      );
    }

    if (!user || (user.role !== "admin" && order.userId !== user.id)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    console.error("GET /api/graphic-orders/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch graphic order" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    const { id } = await params;
    const body = await request.json();

    const existing = await GraphicOrder.findOne(buildOrderQuery(id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Graphic order not found" },
        { status: 404 }
      );
    }

    if (!user || (user.role !== "admin" && existing.userId !== user.id)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    // If customer is requesting a revision, increment revisionsUsed and record note
    if (body.requestRevision) {
      if (existing.revisionsUsed >= existing.revisionsAllowed) {
        return NextResponse.json(
          { success: false, error: "Maximum included revisions reached for this package" },
          { status: 400 }
        );
      }
      existing.revisionsUsed += 1;
      existing.status = "Revision Requested";
      if (body.revisionNote) {
        existing.revisionNotes.push(String(body.revisionNote));
      }
      await existing.save();
      return NextResponse.json({ success: true, data: existing });
    }

    // Only admin can assign designers, upload deliverables, or change arbitrary fields
    if (user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Only administrators can update graphic order status or deliverables" },
        { status: 403 }
      );
    }

    if (Array.isArray(body.deliverables)) {
      const { ensureCloudinaryUrl } = await import("@/app/lib/cloudinary");
      body.deliverables = await Promise.all(
        body.deliverables.map(async (d) => ({
          ...d,
          fileUrl: d.fileUrl ? await ensureCloudinaryUrl(String(d.fileUrl), "a2v_graphic_deliverables") : "",
        }))
      );
    }

    const updated = await GraphicOrder.findOneAndUpdate(
      buildOrderQuery(id),
      { $set: body },
      { new: true }
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/graphic-orders/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update graphic order" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Access denied: Admin required" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const deleted = await GraphicOrder.findOneAndDelete(buildOrderQuery(id));
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Graphic order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Graphic order deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/graphic-orders/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete graphic order" },
      { status: 500 }
    );
  }
}
