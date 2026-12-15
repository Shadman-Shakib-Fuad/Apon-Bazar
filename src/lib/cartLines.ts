import type { CartItem } from "@/components/cart/CartProvider";
import type { ProductDoc } from "@/models/Product";
import type { ShopDoc } from "@/models/Shop";
import { applySale, saleActive } from "@/lib/pricing";

// Product theke cart er ekta line banay. Stock nei, ba variant nai hole null
export function buildCartLine(
  p: ProductDoc,
  shop: ShopDoc,
  variantLabel: string | undefined,
  qty: number
): CartItem | null {
  const variants = p.variants ?? [];
  let base = p.price;
  let available = p.stock;
  let label = p.name;

  if (variants.length > 0) {
    const v = variants.find((x) => x.label === variantLabel);
    if (!v) return null;
    base = v.price;
    available = v.stock;
    label = `${p.name} (${v.label})`;
  }
  if (available < 1) return null;

  // Ekhon flash sale cholle sale er dam
  const pct = saleActive(p.salePercent, p.saleEndsAt) ? (p.salePercent ?? 0) : 0;
  const unit = pct > 0 ? applySale(base, pct) : base;

  return {
    lineId: variants.length > 0 ? `${p._id}::${variantLabel}` : p._id.toString(),
    productId: p._id.toString(),
    variant: variants.length > 0 ? variantLabel : undefined,
    shopId: shop._id.toString(),
    shopName: shop.name,
    shopEmoji: shop.emoji,
    deliveryCharge: shop.deliveryCharge,
    name: label,
    price: unit,
    tiers: (p.bulkTiers ?? []).map((t) => ({ minQty: t.minQty, percentOff: t.percentOff })),
    emoji: p.emoji,
    imageUrl: p.imageUrl ?? "",
    unit: p.unit,
    qty: Math.min(qty, available, 99),
  };
}