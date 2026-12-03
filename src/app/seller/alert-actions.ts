"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import { applySale, saleActive } from "@/lib/pricing";
import PriceAlert from "@/models/PriceAlert";
import Product, { ProductDoc } from "@/models/Product";

type Result = { ok: true } | { ok: false; error: string };

export async function setPriceAlert(productId: string, target: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to set a price alert." };
  if (!mongoose.isValidObjectId(productId)) return { ok: false, error: "Product not found." };
  if (!Number.isFinite(target) || target < 1) {
    return { ok: false, error: "Enter a valid price." };
  }

  await connectDB();
  const p = await Product.findById(productId).lean<ProductDoc>();
  if (!p) return { ok: false, error: "Product not found." };

  const pct = saleActive(p.salePercent, p.saleEndsAt) ? (p.salePercent ?? 0) : 0;
  const current = pct > 0 ? applySale(p.price, pct) : p.price;
  if (target >= current) {
    return { ok: false, error: `Choose a price lower than the current price (৳${current}).` };
  }

  await PriceAlert.findOneAndUpdate(
    { userId: user.id, productId },
    { $set: { targetPrice: Math.round(target) }, $unset: { triggeredAt: 1 } },
    { upsert: true }
  );

  revalidatePath(`/products/${productId}`);
  return { ok: true };
}

export async function removePriceAlert(productId: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in." };
  if (!mongoose.isValidObjectId(productId)) return { ok: false, error: "Product not found." };

  await connectDB();
  await PriceAlert.deleteOne({ userId: user.id, productId });

  revalidatePath(`/products/${productId}`);
  return { ok: true };
}