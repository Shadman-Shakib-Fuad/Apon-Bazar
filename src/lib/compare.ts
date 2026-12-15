import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { shopMap, toProduct } from "@/lib/data";
import Product, { ProductDoc } from "@/models/Product";
import type { ShopDoc } from "@/models/Shop";

export type CompareRow = {
  productId: string;
  shopId: string;
  shopName: string;
  shopEmoji: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  price: number; // flash sale hole sale er dam, variant thakle shobcheye kom dam
  originalPrice: number;
  hasVariants: boolean;
  unit: string;
  inStock: boolean;
  open: boolean;
  lat?: number;
  lng?: number;
};

export type CompareGroup = { key: string; name: string; emoji: string; rows: CompareRow[] };

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const normalize = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");

function toRow(p: ProductDoc, shops: Map<string, ShopDoc>): CompareRow | null {
  const shop = shops.get(p.shopId.toString());
  if (!shop) return null; // approve na kora shop dekhabe na

  const v = toProduct(p, shops);
  const c = shop.location?.coordinates;
  return {
    productId: v.id,
    shopId: v.shopId,
    shopName: v.shopName,
    shopEmoji: v.shopEmoji,
    verified: v.shopVerified,
    rating: v.shopRating,
    reviewCount: v.shopReviewCount,
    price: v.price,
    originalPrice: v.originalPrice,
    hasVariants: v.variants.length > 0,
    unit: v.unit,
    inStock: v.stock > 0 && v.shopStatus !== "restricted",
    open: v.shopOpen,
    lat: c ? c[1] : undefined,
    lng: c ? c[0] : undefined,
  };
}

// Ekta product er naam jar shob shop e ache (product page er jonno)
export async function getComparePrices(productId: string): Promise<CompareRow[]> {
  if (!mongoose.isValidObjectId(productId)) return [];
  await connectDB();

  const base = await Product.findById(productId)
    .select("name category")
    .lean<{ name: string; category: string }>();
  if (!base) return [];

  const [products, shops] = await Promise.all([
    Product.find({
      name: { $regex: `^${escapeRegex(base.name.trim())}$`, $options: "i" },
      category: base.category,
    })
      .select("-costPrice")
      .lean<ProductDoc[]>(),
    shopMap(),
  ]);

  return products.map((p) => toRow(p, shops)).filter((r): r is CompareRow => r !== null);
}

// Compare page er jonno: naam onujayi group
export async function getCompareGroups(q?: string): Promise<CompareGroup[]> {
  await connectDB();

  const filter: Record<string, unknown> = {};
  if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };

  const [products, shops] = await Promise.all([
    Product.find(filter).select("-costPrice").limit(500).lean<ProductDoc[]>(),
    shopMap(),
  ]);

  const groups = new Map<string, CompareGroup>();
  for (const p of products) {
    const row = toRow(p, shops);
    if (!row) continue;
    const key = normalize(p.name);
    const g = groups.get(key) ?? { key, name: p.name, emoji: p.emoji, rows: [] };
    g.rows.push(row);
    groups.set(key, g);
  }

  let list = Array.from(groups.values());
  // Khujle ekta shop er-o dekhabe, na khujle shudhu jar ekadhik shop e ache
  if (!q) list = list.filter((g) => g.rows.length >= 2);
  return list.sort((a, b) => b.rows.length - a.rows.length).slice(0, 12);
}