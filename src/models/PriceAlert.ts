import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const PriceAlertSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    targetPrice: { type: Number, required: true, min: 1 },
    triggeredAt: { type: Date },
  },
  { timestamps: true }
);

PriceAlertSchema.index({ userId: 1, productId: 1 }, { unique: true });

export type PriceAlertType = InferSchemaType<typeof PriceAlertSchema>;

const PriceAlert =
  (mongoose.models.PriceAlert as Model<PriceAlertType>) ||
  mongoose.model("PriceAlert", PriceAlertSchema);

export default PriceAlert;