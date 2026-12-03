"use server";

import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { getSellerShop } from "@/lib/queries";
import { notifyMany } from "@/lib/notify";
import { triggerPriceAlerts } from "@/lib/priceAlerts";
import { dhakaInputToIso } from "@/lib/pricing";
import Product from "@/models/Product";
import PriceHistory from "@/models/PriceHistory";
import Wishlist from "@/models/Wishlist";

type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  variants: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        price: z.number().min(1),
        costPrice: z.number().min(0),
        stock: z.number().int().min(0),
      })
    )
    .max(12),
  bulkTiers: z
    .array(
      z.object({
        minQty: z.number().int().min(2).max(999),
        percentOff: z.number().min(1).max(90),
      })
    )
    .max(5),
  salePercent: z.number().min(0).max(90),
  saleEndsAt: z.string(),
});

async function savePriceToday(productId: mongoose.Types.ObjectId, price: number) {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  await PriceHistory.findOneAndUpdate(
    { productId, date: { $gte: from, $lt: to } },
    { price, date: new Date() },
    { upsert: true }
  );
}

export async function updateProductOffers(productId: string, input: unknown): Promise<Result> {
  if (!mongoose.isValidObjectId(productId)) return { ok: false, error: "Product not found." };

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the values you entered." };
  const d = parsed.data;

  const labels = d.variants.map((v) => v.label.toLowerCase());
  if (new Set(labels).size !== labels.length) {
    return { ok: false, error: "Each variant needs a different name." };
  }
  const mins = d.bulkTiers.map((t) => t.minQty);
  if (new Set(mins).size !== mins.length) {
    return { ok: false, error: "Each bulk discount needs a different quantity." };
  }

  let saleEnd: Date | undefined;
  if (d.salePercent > 0) {
    const iso = dhakaInputToIso(d.saleEndsAt);
    if (!iso || new Date(iso).getTime() <= Date.now()) {
      return { ok: false, error: "Please choose a sale end time in the future." };
    }
    saleEnd = new Date(iso);
  }

  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const product = await Product.findOne({ _id: productId, shopId: shop.id });
  if (!product) return { ok: false, error: "This product does not belong to your shop." };

  const prevSale = product.salePercent ?? 0;
  const prevEnd = product.saleEndsAt ? new Date(product.saleEndsAt).getTime() : 0;

  product.set("variants", d.variants);
  product.set("bulkTiers", [...d.bulkTiers].sort((a, b) => a.minQty - b.minQty));
  product.set("salePercent", d.salePercent);
  product.set("saleEndsAt", saleEnd);

  // Variant thakle product er dam = shobcheye kom dam, stock = shob variant er jog
  if (d.variants.length > 0) {
    const oldPrice = product.price;
    const minPrice = Math.min(...d.variants.map((v) => v.price));
    product.price = minPrice;
    product.costPrice = Math.min(...d.variants.map((v) => v.costPrice));
    product.stock = d.variants.reduce((sum, v) => sum + v.stock, 0);
    if (minPrice !== oldPrice) {
      product.yesterdayPrice = oldPrice;
      await savePriceToday(product._id, minPrice);
    }
  }

  await product.save();
  await triggerPriceAlerts(product._id);

  // Notun flash sale shuru hole wishlist e rakha manush der jananor jonno
  const saleStarted =
    d.salePercent > 0 && (prevSale !== d.salePercent || prevEnd !== (saleEnd?.getTime() ?? 0));
  if (saleStarted) {
    const wishes = await Wishlist.find({ productId: product._id }).lean<
      { userId: mongoose.Types.ObjectId }[]
    >();
    await notifyMany(
      wishes.map((w) => w.userId.toString()),
      {
        title: "Flash sale 🔥",
        message: `${product.name} is ${d.salePercent}% off for a limited time`,
        link: `/products/${product._id}`,
      }
    );
  }

  revalidatePath("/", "layout");
  return { ok: true };
}