import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const BundleItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variant: { type: String },
    qty: { type: Number, default: 1, min: 1, max: 99 },
  },
  { _id: false }
);

const BundleSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    emoji: { type: String, default: "🧺" },
    items: { type: [BundleItemSchema], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type BundleType = InferSchemaType<typeof BundleSchema>;

const Bundle =
  (mongoose.models.Bundle as Model<BundleType>) || mongoose.model("Bundle", BundleSchema);

export default Bundle;