import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { shopMap } from "@/lib/data";
import { buildCartLine } from "@/lib/cartLines";
import { isShopOpen } from "@/lib/shopRules";
import { unitPriceWithTiers } from "@/lib/pricing";
import Bundle from "@/models/Bundle";
import Product, { ProductDoc } from "@/models/Product";
import type { CartItem } from "@/components/cart/CartProvider";

export type BundleView = {
  id: string;
  shopId: string;
  shopName: string;
  shopEmoji: string;
  shopOpen: boolean;
  name: string;
  description: string;
  emoji: string;
  items: { name: string; emoji: string; qty: number; available: boolean }[];
  lines: CartItem[]; // cart e dewar moto (shudhu available gulo)
  total: number;
  complete: boolean; // shob item available kina
};

export async function getBundles(
  opts: { shopId?: string; limit?: number } = {}
): Promise<BundleView[]> {
  await connectDB();

  const filter: Record<string, unknown> = { active: { $ne: false } };
  if (opts.shopId) filter.shopId = opts.shopId;

  const [bundles, shops] = await Promise.all([
    Bundle.find(filter)
      .sort({ _id: -1 })
      .limit(opts.limit ?? 20)
      .lean(),
    shopMap(),
  ]);

  // Public e dekhano jabe emon shop er bundle
  const visible = bundles.filter((b) => shops.has(b.shopId.toString()));
  const ids = visible.flatMap((b) => b.items.map((i) => i.productId));
  const products = await Product.find({ _id: { $in: ids } }).lean<ProductDoc[]>();
  const pmap = new Map(products.map((p) => [p._id.toString(), p]));

  return visible.map((b) => {
    const shop = shops.get(b.shopId.toString())!;
    const items: BundleView["items"] = [];
    const lines: CartItem[] = [];
    let total = 0;

    for (const it of b.items) {
      const p = pmap.get(it.productId.toString());
      const line = p ? buildCartLine(p, shop, it.variant ?? undefined, it.qty) : null;
      const full = Boolean(line && line.qty >= it.qty);

      if (line && full) {
        lines.push(line);
        total += unitPriceWithTiers(line.price, line.tiers, line.qty) * line.qty;
      }
      items.push({
        name: line?.name ?? (p ? p.name : "Unavailable item"),
        emoji: p?.emoji ?? "📦",
        qty: it.qty,
        available: full,
      });
    }

    return {
      id: b._id.toString(),
      shopId: b.shopId.toString(),
      shopName: shop.name,
      shopEmoji: shop.emoji,
      shopOpen: isShopOpen(shop),
      name: b.name,
      description: b.description ?? "",
      emoji: b.emoji ?? "🧺",
      items,
      lines,
      total,
      complete: lines.length === b.items.length,
    };
  });
}

export type SellerBundleRow = {
  id: string;
  name: string;
  emoji: string;
  active: boolean;
  items: string[];
};

// Seller er nijer bundle list
export async function getSellerBundleList(shopId: string): Promise<SellerBundleRow[]> {
  if (!mongoose.isValidObjectId(shopId)) return [];
  await connectDB();

  const bundles = await Bundle.find({ shopId }).sort({ _id: -1 }).lean();
  const ids = bundles.flatMap((b) => b.items.map((i) => i.productId));
  const products = await Product.find({ _id: { $in: ids } })
    .select("name")
    .lean<{ _id: mongoose.Types.ObjectId; name: string }[]>();
  const names = new Map(products.map((p) => [p._id.toString(), p.name]));

  return bundles.map((b) => ({
    id: b._id.toString(),
    name: b.name,
    emoji: b.emoji ?? "🧺",
    active: b.active ?? true,
    items: b.items.map(
      (i) => `${names.get(i.productId.toString()) ?? "Deleted product"}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`
    ),
  }));
}