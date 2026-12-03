import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import type { CouponView } from "@/types";

export async function getSellerCoupons(shopId: string): Promise<CouponView[]> {
  if (!mongoose.isValidObjectId(shopId)) return [];
  await connectDB();

  const rows = await Coupon.find({ shopId })
    .sort({ createdAt: -1 })
    .lean<
      {
        _id: mongoose.Types.ObjectId;
        code: string;
        type: "percent" | "flat";
        value: number;
        minOrder?: number;
        maxDiscount?: number;
        usageLimit?: number;
        perUserLimit?: number;
        usedCount?: number;
        expiresAt?: Date;
        active?: boolean;
      }[]
    >();

  return rows.map((c) => ({
    id: c._id.toString(),
    code: c.code,
    type: c.type,
    value: c.value,
    minOrder: c.minOrder ?? 0,
    maxDiscount: c.maxDiscount ?? 0,
    usageLimit: c.usageLimit ?? 0,
    perUserLimit: c.perUserLimit ?? 1,
    usedCount: c.usedCount ?? 0,
    expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString() : "",
    active: c.active ?? true,
  }));
}