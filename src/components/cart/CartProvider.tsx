"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Tier } from "@/lib/pricing";

export type CartItem = {
  lineId: string; // productId, variant thakle productId::variant
  productId: string;
  variant?: string;
  shopId: string;
  shopName: string;
  shopEmoji: string;
  deliveryCharge: number;
  name: string; // variant thakle naam er shathe variant likha
  price: number; // ekta er dam (flash sale hole sale er dam), bulk discount er age
  tiers?: Tier[];
  emoji: string;
  imageUrl?: string;
  unit: string;
  qty: number;
};

type CartContextType = {
  items: CartItem[];
  count: number;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  updateQty: (lineId: string, qty: number) => void;
  removeItem: (lineId: string) => void;
  clearShop: (shopId: string) => void;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("apon-bazar-cart");
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        // Purono cart e lineId nai, tai productId diye bhore dei
        setItems(parsed.map((i) => ({ ...i, lineId: i.lineId ?? i.productId })));
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem("apon-bazar-cart", JSON.stringify(items));
  }, [items, loaded]);

  const addItem: CartContextType["addItem"] = (item, qty = 1) => {
    setItems((prev) => {
      const found = prev.find((i) => i.lineId === item.lineId);
      if (found) {
        return prev.map((i) =>
          i.lineId === item.lineId
            ? { ...i, qty: Math.min(99, i.qty + qty), price: item.price, tiers: item.tiers }
            : i
        );
      }
      return [...prev, { ...item, qty: Math.min(99, qty) }];
    });
  };

  const updateQty: CartContextType["updateQty"] = (lineId, qty) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.lineId !== lineId)
        : prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(99, qty) } : i))
    );
  };

  const removeItem: CartContextType["removeItem"] = (lineId) =>
    setItems((prev) => prev.filter((i) => i.lineId !== lineId));

  const clearShop: CartContextType["clearShop"] = (shopId) =>
    setItems((prev) => prev.filter((i) => i.shopId !== shopId));

  const count = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider value={{ items, count, addItem, updateQty, removeItem, clearShop }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}