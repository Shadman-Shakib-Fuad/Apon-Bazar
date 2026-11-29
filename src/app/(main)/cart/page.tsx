"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import QtyInput from "@/components/cart/QtyInput";
import ProductImage from "@/components/shop/ProductImage";
import { formatPrice } from "@/lib/utils";
import { lineTotal, unitPriceWithTiers } from "@/lib/pricing";

export default function CartPage() {
  const { items, updateQty, removeItem } = useCart();
  const shopIds = Array.from(new Set(items.map((i) => i.shopId)));

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag size={56} className="mx-auto text-gray-300" />
        <h1 className="mt-4 text-xl font-bold text-gray-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-gray-500">Add some products to get started</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900">My Cart</h1>
      <p className="mt-1 text-sm text-gray-500">
        Each shop has its own order, so you check out separately for each shop. Tip: double-click a quantity to type a number.
      </p>

      <div className="mt-6 space-y-6">
        {shopIds.map((shopId) => {
          const shopItems = items.filter((i) => i.shopId === shopId);
          const first = shopItems[0];
          const subtotal = shopItems.reduce((sum, i) => sum + lineTotal(i), 0);
          const delivery = first.deliveryCharge ?? 0;

          return (
            <div key={shopId} className="rounded-3xl border border-black/5 bg-white p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <span>{first.shopEmoji}</span> {first.shopName}
              </h2>

              <div className="mt-4 divide-y divide-gray-100">
                {shopItems.map((item) => (
                  <div key={item.lineId} className="flex items-center gap-3 py-3">
                    <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-primary-light text-3xl">
                      <ProductImage url={item.imageUrl} emoji={item.emoji} alt={item.name} size={150} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500">
                        {formatPrice(unitPriceWithTiers(item.price, item.tiers, item.qty))} {item.unit}
                        {unitPriceWithTiers(item.price, item.tiers, item.qty) < item.price && (
                          <span className="ml-1 font-semibold text-blue-600">Bulk discount applied</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item.lineId, item.qty - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50"
                      >
                        <Minus size={14} />
                      </button>
                      <QtyInput value={item.qty} onChange={(n) => updateQty(item.lineId, n)} />
                      <button
                        onClick={() => updateQty(item.lineId, item.qty + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <p className="w-20 text-right font-semibold">
                      {formatPrice(lineTotal(item))}
                    </p>
                    <button
                      onClick={() => removeItem(item.lineId)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-1 border-t border-gray-100 pt-4 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span> <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery charge</span> <span>Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900">
                  <span>Items total</span> <span>{formatPrice(subtotal)}</span>
                </div>
              </div>

              <Link
                href={`/checkout?shop=${shopId}`}
                className="mt-4 block rounded-full bg-accent py-3 text-center font-semibold text-white hover:opacity-90"
              >
                Checkout ({first.shopName})
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}