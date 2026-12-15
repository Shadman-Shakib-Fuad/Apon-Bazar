"use server";

import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import { shopMap } from "@/lib/data";
import { buildCartLine } from "@/lib/cartLines";
import Order from "@/models/Order";
import Product, { ProductDoc } from "@/models/Product";
import type { CartItem } from "@/components/cart/CartProvider";

// Purano order er jinish gulo ekhon er dam o stock onujayi dei
export async function reorderItems(
  orderId: string
): Promise<{ ok: true; items: CartItem[]; skipped: number } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in." };
  if (!mongoose.isValidObjectId(orderId)) return { ok: false, error: "Order not found." };

  await connectDB();
  const order = await Order.findById(orderId);
  if (!order || order.userId?.toString() !== user.id) {
    return { ok: false, error: "Order not found." };
  }

  const shops = await shopMap();
  const shop = shops.get(order.shopId.toString());
  if (!shop || shop.status === "restricted") {
    return { ok: false, error: "This shop is not available right now." };
  }

  const products = await Product.find({
    _id: { $in: order.items.map((i) => i.productId) },
  }).lean<ProductDoc[]>();
  const pmap = new Map(products.map((p) => [p._id.toString(), p]));

  const items: CartItem[] = [];
  let skipped = 0;
  for (const it of order.items) {
    const p = pmap.get(it.productId.toString());
    const line = p ? buildCartLine(p, shop, it.variant ?? undefined, it.qty) : null;
    if (line) items.push(line);
    else skipped += 1;
  }

  if (items.length === 0) {
    return { ok: false, error: "None of these items are available right now." };
  }
  return { ok: true, items, skipped };
}