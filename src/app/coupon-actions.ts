"use server";

import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import { couponLabel, evaluateCoupon } from "@/lib/coupons";
import Coupon from "@/models/Coupon";

// Shudhu dekhanor jonno. Asol hishab order dewar somoy server e abar hoy
export async function previewCoupon(
  shopId: string,
  code: string,
  subtotal: number
): Promise<
  { ok: true; code: string; discount: number; label: string } | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to use a coupon." };
  if (!mongoose.isValidObjectId(shopId)) return { ok: false, error: "Shop not found." };

  const clean = code.trim().toUpperCase();
  if (!clean) return { ok: false, error: "Enter a coupon code." };

  await connectDB();
  const coupon = await Coupon.findOne({ shopId, code: clean }).lean();
  if (!coupon) return { ok: false, error: "Invalid coupon code." };

  const result = evaluateCoupon(coupon, subtotal, user.id);
  if (!result.ok) return result;

  return {
    ok: true,
    code: clean,
    discount: result.discount,
    label: couponLabel(coupon),
  };
}