import Link from "next/link";
import AddBundleButton from "@/components/shop/AddBundleButton";
import { formatPrice } from "@/lib/utils";
import type { BundleView } from "@/lib/bundleData";

export default function BundleCard({
  bundle,
  showShop = false,
}: {
  bundle: BundleView;
  showShop?: boolean;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-light text-2xl">
          {bundle.emoji}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-bold text-gray-900">{bundle.name}</h3>
          {showShop && (
            <Link
              href={`/shops/${bundle.shopId}`}
              className="block truncate text-xs text-gray-500 hover:text-primary"
            >
              {bundle.shopEmoji} {bundle.shopName}
            </Link>
          )}
        </div>
      </div>

      {bundle.description && <p className="mt-2 text-sm text-gray-600">{bundle.description}</p>}

      <ul className="mt-3 flex-1 space-y-1 text-sm">
        {bundle.items.map((it, i) => (
          <li
            key={i}
            className={`flex justify-between gap-2 ${it.available ? "text-gray-700" : "text-gray-400 line-through"}`}
          >
            <span className="truncate">
              {it.emoji} {it.name}
            </span>
            <span className="shrink-0">x{it.qty}</span>
          </li>
        ))}
      </ul>

      {!bundle.complete && (
        <p className="mt-2 text-xs text-amber-700">Some items are out of stock and will be skipped.</p>
      )}

      <div className="mt-3 flex items-center justify-between">
        <p className="text-lg font-extrabold text-gray-900">{formatPrice(bundle.total)}</p>
        <p className="text-xs text-gray-400">{bundle.lines.length} items</p>
      </div>

      <div className="mt-3">
        <AddBundleButton lines={bundle.lines} shopOpen={bundle.shopOpen} />
      </div>
    </div>
  );
}