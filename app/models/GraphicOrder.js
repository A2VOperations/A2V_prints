// app/models/GraphicOrder.js
import mongoose from "mongoose";

const graphicDeliverableSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true },
    format: { type: String, trim: true }, // e.g. AI, SVG, PNG, PDF, FIGMA
    fileUrl: { type: String, required: true, trim: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const graphicOrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String },
      company: { type: String },
    },
    serviceId: { type: String, required: true, index: true },
    serviceName: { type: String, required: true },
    categorySlug: { type: String, trim: true, index: true },
    packageTier: { type: String, default: "Standard" },
    brief: {
      brandName: { type: String, trim: true },
      tagline: { type: String, trim: true },
      industry: { type: String, trim: true },
      targetAudience: { type: String, trim: true },
      colorPreferences: { type: String, trim: true },
      styleNotes: { type: String, trim: true },
      referenceLinks: [{ type: String, trim: true }],
      referenceFiles: [{ type: String, trim: true }],
    },
    revisionsAllowed: { type: Number, default: 3 },
    revisionsUsed: { type: Number, default: 0 },
    revisionNotes: [{ type: String, trim: true }],
    deliverables: [graphicDeliverableSchema],
    assignedDesigner: { type: String, trim: true, default: "Unassigned" },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "Brief Submitted",
        "In Design",
        "Concept Review",
        "Revision Requested",
        "Final Delivered",
        "Completed",
        "Cancelled",
      ],
      default: "Brief Submitted",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Refunded"],
      default: "Pending",
    },
    paymentMethod: {
      type: String,
      default: "Gateway Future Ready",
    },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV !== "production") {
  if (mongoose.models.GraphicOrder) {
    delete mongoose.models.GraphicOrder;
  }
  if (mongoose.connection?.models?.GraphicOrder) {
    delete mongoose.connection.models.GraphicOrder;
  }
}

export default mongoose.models.GraphicOrder ||
  mongoose.model("GraphicOrder", graphicOrderSchema);
