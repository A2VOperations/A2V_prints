// app/models/GraphicProduct.js
import mongoose from "mongoose";

const graphicPackageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. Basic, Standard, Pro
    price: { type: Number, required: true, default: 0 },
    turnaround: { type: String, trim: true, default: "3-5 Business Days" },
    revisions: { type: Number, default: 2 },
    deliverables: [{ type: String, trim: true }],
    features: [{ type: String, trim: true }],
  },
  { _id: false }
);

const graphicProductSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    title: { type: String, trim: true },
    slug: { type: String, trim: true, index: true },
    categorySlug: { type: String, required: true, trim: true, index: true },
    categoryName: { type: String, trim: true },
    serviceType: {
      type: String,
      default: "graphic",
      immutable: true,
    },
    price: { type: String, trim: true },
    numericPrice: { type: Number, default: 0 },
    turnaround: { type: String, trim: true, default: "3-5 Business Days" },
    revisionsIncluded: { type: Number, default: 3 },
    deliverables: [{ type: String, trim: true }], // e.g. ["AI", "SVG", "PDF", "PNG"]
    packages: [graphicPackageSchema],
    rating: { type: Number, default: 4.9 },
    reviews: { type: Number, default: 0 },
    badge: { type: String, trim: true },
    desc: { type: String, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    images: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
  }
);

graphicProductSchema.pre("save", async function () {
  if (!this.slug && this.id) {
    this.slug = this.id;
  }
  if (!this.description && this.desc) {
    this.description = this.desc;
  } else if (!this.desc && this.description) {
    this.desc = this.description;
  }
  if (!this.title && this.name) {
    this.title = this.name;
  }
});

if (process.env.NODE_ENV !== "production") {
  if (mongoose.models.GraphicProduct) {
    delete mongoose.models.GraphicProduct;
  }
  if (mongoose.connection?.models?.GraphicProduct) {
    delete mongoose.connection.models.GraphicProduct;
  }
}

export default mongoose.models.GraphicProduct ||
  mongoose.model("GraphicProduct", graphicProductSchema);
