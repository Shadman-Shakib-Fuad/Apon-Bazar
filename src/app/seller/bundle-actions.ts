"use server";

import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { getSellerShop } from "@/lib/queries";
import Bundle from "@/models/Bundle";
import Product, { ProductDoc } from "@/models/Product";

type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  name: z.string().trim().min(3, "Bundle name must be at least 3 characters.").max(60),
  description: z.string().trim().max(200),
  emoji: z.string().min(1).max(8),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variant: z.string().max(60).optional(),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(2, "A bundle needs at least 2 items.")
    .max(15),
});

export async function createBundle(input: unknown): Promise<Result> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the values." };
  }
  const d = parsed.data;

  if (d.items.some((i) => !mongoose.isValidObjectId(i.productId))) {
    return { ok: false, error: "Please choose a product for every row." };
  }

  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const products = await Product.find({
    _id: { $in: d.items.map((i) => i.productId) },
    shopId: shop.id,
  }).lean<ProductDoc[]>();
  const pmap = new Map(products.map((p) => [p._id.toString(), p]));

  const seen = new Set<string>();
  for (const it of d.items) {
    const p = pmap.get(it.productId);
    if (!p) return { ok: false, error: "A product does not belong to your shop." };

    const variants = p.variants ?? [];
    if (variants.length > 0) {
      if (!it.variant || !variants.some((v) => v.label === it.variant)) {
        return { ok: false, error: `Choose an option for ${p.name}.` };
      }
    } else if (it.variant) {
      return { ok: false, error: `${p.name} has no options.` };
    }

    const key = `${it.productId}::${it.variant ?? ""}`;
    if (seen.has(key)) return { ok: false, error: "Do not add the same product twice." };
    seen.add(key);
  }

  await Bundle.create({
    shopId: shop.id,
    name: d.name,
    description: d.description,
    emoji: d.emoji,
    items: d.items,
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleBundle(id: string): Promise<Result> {
  if (!mongoose.isValidObjectId(id)) return { ok: false, error: "Bundle not found." };
  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const b = await Bundle.findOne({ _id: id, shopId: shop.id });
  if (!b) return { ok: false, error: "Bundle not found." };

  b.active = !b.active;
  await b.save();

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteBundle(id: string): Promise<Result> {
  if (!mongoose.isValidObjectId(id)) return { ok: false, error: "Bundle not found." };
  const shop = await getSellerShop();
  if (!shop) return { ok: false, error: "Seller shop not found." };

  await connectDB();
  const res = await Bundle.deleteOne({ _id: id, shopId: shop.id });
  if (res.deletedCount === 0) return { ok: false, error: "Bundle not found." };

  revalidatePath("/", "layout");
  return { ok: true };
}