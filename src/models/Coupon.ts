import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const CouponSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "flat"], required: true },
    value: { type: Number, required: true, min: 1 },
    minOrder: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 0, min: 0 }, // 0 = kono limit nai (shudhu % er jonno)
    usageLimit: { type: Number, default: 0, min: 0 }, // mot koto bar, 0 = unlimited
    perUserLimit: { type: Number, default: 1, min: 1 }, // ek customer koto bar
    usedCount: { type: Number, default: 0, min: 0 },
    usedBy: { type: [Schema.Types.ObjectId], default: [] },
    expiresAt: { type: Date },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Ek shop e ekoi code duibar hobe na
CouponSchema.index({ shopId: 1, code: 1 }, { unique: true });

export type CouponType = InferSchemaType<typeof CouponSchema>;

const Coupon =
  (mongoose.models.Coupon as Model<CouponType>) || mongoose.model("Coupon", CouponSchema);

export default Coupon;