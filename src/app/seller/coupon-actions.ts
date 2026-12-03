"use server";

import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { getSellerShop } from "@/lib/queries";
import { dhakaInputToIso } from "@/lib/pricing";
import Coupon from "@/models/Coupon";

type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,20}$/, "Code must be 3 to 20 letters or numbers, no spaces."),
  type: z.enum(["percent", "flat"]),
  value: z.number().min(1, "Discount must be at least 1."),
  minOrder: z.number().min(0),
  maxDiscount: z.number().min(0),
  usageLimit: z.number().int().min(0),
  perUserLimit: z.number().int().min(1).max(100),
  expiresAt: z.string(),
});

export async function createCoupon(input: unknown): Promise<Result> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the values." };
  }
  const d = parsed.data;

  if (d.type === "percent" && d.value > 90) {
    return { ok: false, error: "Percent discount cannot be more than 90." };
  }

  let expires: Date | undefined;
  if (d.expiresAt) {
    const iso = dhakaInputToIso(d.expiresAt);
    if (!iso || new Date(iso).getTime() <= Date.now()) {
      return { ok: false, error: "Please choose an expiry time in the future." };
    }
    expires = new Date(iso);
  }

  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  try {
    await Coupon.create({
      shopId: shop.id,
      code: d.code,
      type: d.type,
      value: d.value,
      minOrder: d.minOrder,
      maxDiscount: d.type === "percent" ? d.maxDiscount : 0,
      usageLimit: d.usageLimit,
      perUserLimit: d.perUserLimit,
      expiresAt: expires,
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      return { ok: false, error: "You already have a coupon with this code." };
    }
    throw e;
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleCoupon(id: string): Promise<Result> {
  if (!mongoose.isValidObjectId(id)) return { ok: false, error: "Coupon not found." };
  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const coupon = await Coupon.findOne({ _id: id, shopId: shop.id });
  if (!coupon) return { ok: false, error: "Coupon not found." };

  coupon.active = !coupon.active;
  await coupon.save();

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCoupon(id: string): Promise<Result> {
  if (!mongoose.isValidObjectId(id)) return { ok: false, error: "Coupon not found." };
  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const res = await Coupon.deleteOne({ _id: id, shopId: shop.id });
  if (res.deletedCount === 0) return { ok: false, error: "Coupon not found." };

  revalidatePath("/", "layout");
  return { ok: true };
}