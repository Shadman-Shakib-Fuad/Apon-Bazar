"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";
import Countdown from "@/components/shop/Countdown";
import { tierPercent, unitPriceWithTiers } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import type { ProductView } from "@/types";

export default function ProductBuyBox({ product }: { product: ProductView }) {
  const router = useRouter();
  const { addItem } = useCart();
  const toast = useToast();

  const hasVariants = product.variants.length > 0;
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantLabel, setVariantLabel] = useState<string | null>(
    hasVariants ? firstInStock.label : null
  );
  const [qty, setQty] = useState(1);

  const selected = hasVariants
    ? product.variants.find((v) => v.label === variantLabel) ?? product.variants[0]
    : null;

  const unitBase = selected ? selected.price : product.price;
  const originalUnit = selected ? selected.originalPrice : product.originalPrice;
  const stock = selected ? selected.stock : product.stock;
  const onSale = product.salePercent > 0 && originalUnit > unitBase;

  const unit = unitPriceWithTiers(unitBase, product.bulkTiers, qty);
  const total = unit * qty;
  const activeOff = tierPercent(product.bulkTiers, qty);

  const unavailable = stock === 0 || product.shopStatus === "restricted" || !product.shopOpen;
  const maxQty = Math.max(1, Math.min(99, stock));
  const tiers = [...product.bulkTiers].sort((a, b) => a.minQty - b.minQty);

  function pickVariant(label: string) {
    setVariantLabel(label);
    setQty(1);
  }

  function buildItem() {
    return {
      lineId: selected ? `${product.id}::${selected.label}` : product.id,
      productId: product.id,
      variant: selected?.label,
      shopId: product.shopId,
      shopName: product.shopName,
      shopEmoji: product.shopEmoji,
      deliveryCharge: product.deliveryCharge,
      name: selected ? `${product.name} (${selected.label})` : product.name,
      price: unitBase,
      tiers: product.bulkTiers,
      emoji: product.emoji,
      imageUrl: product.imageUrl,
      unit: product.unit,
    };
  }

  function add() {
    addItem(buildItem(), qty);
    toast({
      title: "Added to cart",
      message: selected ? `${product.name} (${selected.label})` : product.name,
      href: "/cart",
      hrefLabel: "View cart",
    });
  }

  function buyNow() {
    addItem(buildItem(), qty);
    router.push(`/checkout?shop=${product.shopId}`);
  }

  return (
    <div className="w-full space-y-4">
      {onSale && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
            🔥 Flash sale -{product.salePercent}%
          </span>
          <Countdown endsAt={product.saleEndsAt} className="text-xs font-semibold text-red-600" />
        </div>
      )}

      {hasVariants && (
        <div>
          <p className="mb-2 text-sm font-semibold text-gray-700">Choose an option</p>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.label}
                type="button"
                disabled={v.stock === 0}
                onClick={() => pickVariant(v.label)}
                className={`rounded-xl border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                  v.label === selected?.label
                    ? "border-primary bg-primary-light text-primary-dark"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {v.label} · {formatPrice(v.price)}
                {v.stock === 0 && " (out)"}
              </button>
            ))}
          </div>
        </div>
      )}

      {tiers.length > 0 && (
        <div className="rounded-2xl bg-blue-50 p-3 text-sm">
          <p className="mb-1 font-semibold text-blue-700">Bulk discount</p>
          <ul className="space-y-0.5 text-blue-800">
            {tiers.map((t) => (
              <li
                key={t.minQty}
                className={activeOff === t.percentOff && qty >= t.minQty ? "font-bold" : ""}
              >
                Buy {t.minQty}+ and save {t.percentOff}%
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 rounded-full border border-gray-200 px-2 py-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 disabled:opacity-40"
            aria-label="Decrease"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center font-semibold">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 disabled:opacity-40"
            aria-label="Increase"
          >
            <Plus size={16} />
          </button>
        </div>

        <div>
          <p className="text-2xl font-extrabold text-gray-900">
            {formatPrice(total)}
            {unit < unitBase && (
              <span className="ml-2 text-sm font-semibold text-blue-600">
                {formatPrice(unit)} each
              </span>
            )}
          </p>
          {originalUnit > unit && (
            <p className="text-xs text-gray-400 line-through">{formatPrice(originalUnit * qty)}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={add}
          disabled={unavailable}
          className="flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          <ShoppingCart size={20} />
          {unavailable ? "Unavailable" : "Add to cart"}
        </button>
        <button
          onClick={buyNow}
          disabled={unavailable}
          className="rounded-full bg-accent px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          Buy now
        </button>
      </div>
    </div>
  );
}