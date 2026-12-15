"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { formatDistance, haversineKm, type LatLng } from "@/lib/geoUtils";
import { formatPrice } from "@/lib/utils";
import type { CompareRow } from "@/lib/compare";

export default function CompareTable({
  rows,
  userPos,
  sortBy,
  currentProductId,
}: {
  rows: CompareRow[];
  userPos: LatLng | null;
  sortBy: "price" | "distance";
  currentProductId?: string;
}) {
  const withDist = rows.map((r) => ({
    ...r,
    dist:
      userPos && r.lat !== undefined && r.lng !== undefined
        ? haversineKm(userPos, { lat: r.lat, lng: r.lng })
        : null,
  }));

  const inStock = withDist.filter((r) => r.inStock);
  const cheapest = inStock.length ? Math.min(...inStock.map((r) => r.price)) : null;
  const dists = withDist.map((r) => r.dist).filter((d): d is number => d !== null);
  const closest = dists.length ? Math.min(...dists) : null;

  const sorted = [...withDist].sort((a, b) => {
    // Stock e nei emon gulo shobar niche
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    if (sortBy === "distance" && a.dist !== null && b.dist !== null) return a.dist - b.dist;
    if (sortBy === "distance" && a.dist !== null) return -1;
    if (sortBy === "distance" && b.dist !== null) return 1;
    return a.price - b.price;
  });

  return (
    <div className="divide-y divide-gray-100">
      {sorted.map((r) => {
        const isCurrent = r.productId === currentProductId;
        return (
          <div
            key={r.productId}
            className={`flex flex-wrap items-center justify-between gap-3 py-3 ${
              isCurrent ? "rounded-xl bg-primary-light/50 px-3" : ""
            } ${r.inStock ? "" : "opacity-60"}`}
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 font-semibold text-gray-900">
                <span>{r.shopEmoji}</span>
                <span className="truncate">{r.shopName}</span>
                {r.verified && <VerifiedBadge size={15} />}
                {isCurrent && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                    This shop
                  </span>
                )}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <span className="flex items-center gap-0.5">
                  <Star size={12} className="fill-accent text-accent" />
                  {r.reviewCount > 0 ? r.rating : "New"}
                </span>
                {r.dist !== null && <span>{formatDistance(r.dist)} away</span>}
                {!r.open && <span className="font-semibold text-red-600">Closed now</span>}
                {!r.inStock && <span className="font-semibold text-red-600">Out of stock</span>}
              </p>
              <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-bold">
                {r.inStock && cheapest !== null && r.price === cheapest && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">Cheapest</span>
                )}
                {closest !== null && r.dist !== null && r.dist === closest && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-700">Closest</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <p className="text-right">
                <span className="block text-lg font-extrabold text-gray-900">
                  {r.hasVariants && <span className="mr-1 text-xs font-medium text-gray-500">From</span>}
                  {formatPrice(r.price)}
                </span>
                {r.originalPrice > r.price && (
                  <span className="text-xs text-gray-400 line-through">{formatPrice(r.originalPrice)}</span>
                )}
                <span className="block text-[11px] text-gray-400">{r.unit}</span>
              </p>
              {!isCurrent && (
                <Link
                  href={`/products/${r.productId}`}
                  className="rounded-full border border-primary px-4 py-1.5 text-xs font-semibold text-primary hover:bg-primary-light"
                >
                  View
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}