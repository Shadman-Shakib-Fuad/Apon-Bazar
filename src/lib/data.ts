import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Shop, { ShopDoc } from "@/models/Shop";
import Product, { ProductDoc } from "@/models/Product";
import PriceHistory from "@/models/PriceHistory";
import type { ShopView, ProductView } from "@/types";
import { hoursLabel, isShopOpen } from "@/lib/shopRules";
import { applySale, saleActive } from "@/lib/pricing";

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Pending ba rejected shop public e dekhabe na. Purono shop (field nai) dekhabe
const VISIBLE: Record<string, unknown> = { approvalStatus: { $nin: ["pending", "rejected"] } };

function toShop(s: ShopDoc): ShopView {
  return {
    id: s._id.toString(),
    name: s.name,
    area: s.area,
    emoji: s.emoji,
    status: s.status as ShopView["status"],
    deliveryCharge: s.deliveryCharge,
    rating: s.rating,
    reviewCount: s.reviewCount,
    isOpen: isShopOpen(s),
    hours: hoursLabel(s),
    deliveryRadiusKm: s.deliveryRadiusKm ?? 0,
    verified: s.approvalStatus === "approved",
  };
}

export function toProduct(p: ProductDoc, shops: Map<string, ShopDoc>): ProductView {
  const shop = shops.get(p.shopId.toString());
  // Flash sale cholle shob dam e % chhar
  const pct = saleActive(p.salePercent, p.saleEndsAt) ? (p.salePercent ?? 0) : 0;
  const eff = (n: number) => (pct > 0 ? applySale(n, pct) : n);
  return {
    id: p._id.toString(),
    shopId: p.shopId.toString(),
    shopName: shop?.name ?? "",
    shopEmoji: shop?.emoji ?? "🏪",
    shopStatus: (shop?.status ?? "active") as ProductView["shopStatus"],
    deliveryCharge: shop?.deliveryCharge ?? 0,
    shopRating: shop?.rating ?? 0,
    shopReviewCount: shop?.reviewCount ?? 0,
    shopOpen: shop ? isShopOpen(shop) : true,
    shopVerified: shop?.approvalStatus === "approved",
    name: p.name,
    category: p.category,
    price: eff(p.price),
    originalPrice: p.price,
    salePercent: pct,
    saleEndsAt: pct > 0 && p.saleEndsAt ? new Date(p.saleEndsAt).toISOString() : "",
    variants: (p.variants ?? []).map((v) => ({
      label: v.label,
      price: eff(v.price),
      originalPrice: v.price,
      stock: v.stock,
    })),
    bulkTiers: (p.bulkTiers ?? []).map((t) => ({
      minQty: t.minQty,
      percentOff: t.percentOff,
    })),
    yesterdayPrice: p.yesterdayPrice,
    unit: p.unit,
    emoji: p.emoji,
    imageUrl: p.imageUrl ?? "",
    stock: p.stock,
  };
}

// Shudhu public e dekhano jabe emon shop gulo
export async function shopMap() {
  const shops = await Shop.find(VISIBLE).lean<ShopDoc[]>();
  return new Map(shops.map((s) => [s._id.toString(), s]));
}

export async function getShops(): Promise<ShopView[]> {
  await connectDB();
  const shops = await Shop.find(VISIBLE).sort({ _id: 1 }).lean<ShopDoc[]>();
  return shops.map(toShop);
}

export async function getShop(id: string): Promise<ShopView | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  const shop = await Shop.findById(id).lean<ShopDoc>();
  if (!shop) return null;
  if (shop.approvalStatus === "pending" || shop.approvalStatus === "rejected") return null;
  return toShop(shop);
}

export async function getProducts(
  opts: { category?: string; q?: string; shopId?: string } = {}
): Promise<ProductView[]> {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.category) filter.category = opts.category;
  if (opts.shopId) filter.shopId = opts.shopId;
  if (opts.q) filter.name = { $regex: escapeRegex(opts.q), $options: "i" };

  const [products, shops] = await Promise.all([
    Product.find(filter).select("-costPrice").sort({ _id: 1 }).lean<ProductDoc[]>(),
    shopMap(),
  ]);
  return products.filter((p) => shops.has(p.shopId.toString())).map((p) => toProduct(p, shops));
}

export async function getProduct(id: string): Promise<ProductView | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  const [product, shops] = await Promise.all([
    Product.findById(id).select("-costPrice").lean<ProductDoc>(),
    shopMap(),
  ]);
  if (!product || !shops.has(product.shopId.toString())) return null;
  return toProduct(product, shops);
}

export async function getPriceHistory(productId: string) {
  await connectDB();
  const rows = await PriceHistory.find({ productId })
    .sort({ date: 1 })
    .lean<{ price: number; date: Date }[]>();

  const points = rows.map((r) => ({
    day: new Date(r.date).toLocaleDateString("en-US", { weekday: "short" }),
    price: r.price,
  }));

  let ups = 0;
  let downs = 0;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].price > rows[i - 1].price) ups++;
    else if (rows[i].price < rows[i - 1].price) downs++;
  }

  return { points, ups, downs };
}

export type ProductSearch = {
  category?: string;
  q?: string;
  shopId?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: "price_asc" | "price_desc" | "newest";
};

export async function searchProducts(opts: ProductSearch = {}): Promise<ProductView[]> {
  await connectDB();
  const filter: Record<string, unknown> = {};

  if (opts.category) filter.category = opts.category;
  if (opts.q) filter.name = { $regex: escapeRegex(opts.q), $options: "i" };

  if (opts.minPrice !== undefined || opts.maxPrice !== undefined) {
    const range: Record<string, number> = {};
    if (opts.minPrice !== undefined) range.$gte = opts.minPrice;
    if (opts.maxPrice !== undefined) range.$lte = opts.maxPrice;
    filter.price = range;
  }

  // Rating shop er, tai age bhalo rating er shop gulo khuje ber kori
  if (opts.minRating) {
    const good = await Shop.find({ rating: { $gte: opts.minRating } })
      .select("_id")
      .lean<{ _id: mongoose.Types.ObjectId }[]>();
    filter.shopId = { $in: good.map((s) => s._id) };
  }
  if (opts.shopId) filter.shopId = opts.shopId;

  const sorts: Record<string, Record<string, 1 | -1>> = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { _id: -1 },
  };

  const [products, shops] = await Promise.all([
    Product.find(filter)
      .select("-costPrice")
      .sort(sorts[opts.sort ?? ""] ?? { _id: 1 })
      .lean<ProductDoc[]>(),
    shopMap(),
  ]);

  return products.filter((p) => shops.has(p.shopId.toString())).map((p) => toProduct(p, shops));
}