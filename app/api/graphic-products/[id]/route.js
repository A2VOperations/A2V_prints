// app/api/graphic-products/[id]/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/mongodb";
import GraphicProduct from "@/app/models/GraphicProduct";
import User from "@/models/User";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return false;
  const payload = await verifyToken(token);
  if (!payload) return false;
  const userId = payload.userId || payload.id;
  if (!userId) return false;
  await connectDB();
  const user = await User.findById(userId);
  return user && user.role === "admin";
}

function buildIdQuery(id) {
  const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(id);
  return isValidObjectId
    ? { $or: [{ id }, { slug: id }, { _id: id }] }
    : { $or: [{ id }, { slug: id }] };
}

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    const service = await GraphicProduct.findOne(buildIdQuery(id)).lean();

    if (!service) {
      return NextResponse.json(
        { success: false, error: "Graphic service not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: service });
  } catch (error) {
    console.error("GET /api/graphic-products/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch graphic service" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json(
        { success: false, error: "Access denied: Admin required" },
        { status: 403 }
      );
    }

    await connectDB();
    const { id } = await params;
    const body = await request.json();

    const { ensureCloudinaryUrl } = await import("@/app/lib/cloudinary");
    if (body.image) {
      body.image = await ensureCloudinaryUrl(body.image, "a2v_graphic_products");
    }
    if (Array.isArray(body.images)) {
      body.images = await Promise.all(
        body.images.map((img) => ensureCloudinaryUrl(img, "a2v_graphic_products"))
      );
    }

    const updated = await GraphicProduct.findOneAndUpdate(
      buildIdQuery(id),
      { $set: body },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Graphic service not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/graphic-products/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update graphic service" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json(
        { success: false, error: "Access denied: Admin required" },
        { status: 403 }
      );
    }

    await connectDB();
    const { id } = await params;
    const deleted = await GraphicProduct.findOneAndDelete(buildIdQuery(id));

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Graphic service not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Graphic service deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/graphic-products/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete graphic service" },
      { status: 500 }
    );
  }
}
