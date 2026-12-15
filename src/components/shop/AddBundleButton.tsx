"use client";

import { ShoppingCart } from "lucide-react";
import { useCart, type CartItem } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";

export default function AddBundleButton({
  lines,
  shopOpen,
}: {
  lines: CartItem[];
  shopOpen: boolean;
}) {
  const { addItem } = useCart();
  const toast = useToast();
  const disabled = lines.length === 0 || !shopOpen;

  function add() {
    lines.forEach((line) => {
      const { qty, ...rest } = line;
      addItem(rest, qty);
    });
    toast({
      title: "Bundle added to cart",
      message: `${lines.length} item${lines.length === 1 ? "" : "s"} added`,
      href: "/cart",
      hrefLabel: "View cart",
    });
  }

  return (
    <button
      onClick={add}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-gray-300"
    >
      <ShoppingCart size={16} />
      {!shopOpen ? "Shop closed" : lines.length === 0 ? "Unavailable" : "Add bundle to cart"}
    </button>
  );
}