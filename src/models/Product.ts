import mongoose, { Schema, InferSchemaType, Model, Types } from "mongoose";

// Variant (500g / 1kg / 2kg) ar bulk discount er jonno
const VariantSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const TierSchema = new Schema(
  {
    minQty: { type: Number, required: true, min: 2 },
    percentOff: { type: Number, required: true, min: 1, max: 90 },
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 }, // selling price
    costPrice: { type: Number, required: true, min: 0 }, // seller er kena dam
    yesterdayPrice: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    emoji: { type: String, default: "📦" },
    imageUrl: { type: String, default: "" },
    variants: { type: [VariantSchema], default: [] },
    bulkTiers: { type: [TierSchema], default: [] },
    // Flash sale: koto % chhar, kokhon porjonto
    salePercent: { type: Number, default: 0, min: 0, max: 90 },
    saleEndsAt: { type: Date },
    stock: { type: Number, default: 0, min: 0 },
    sold: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export type ProductType = InferSchemaType<typeof ProductSchema>;
export type ProductDoc = ProductType & { _id: Types.ObjectId };

const Product =
  (mongoose.models.Product as Model<ProductType>) || mongoose.model("Product", ProductSchema);

export default Product;