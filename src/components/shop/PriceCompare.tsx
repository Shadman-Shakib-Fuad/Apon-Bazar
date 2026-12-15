"use client";

import { useState } from "react";
import { LocateFixed, Loader2 } from "lucide-react";
import CompareTable from "@/components/shop/CompareTable";
import type { LatLng } from "@/lib/geoUtils";
import type { CompareRow } from "@/lib/compare";

export default function PriceCompare({
  rows,
  currentProductId,
}: {
  rows: CompareRow[];
  currentProductId: string;
}) {
  const [pos, setPos] = useState<LatLng | null>(null);
  const [sortBy, setSortBy] = useState<"price" | "distance">("price");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  // Ekta-i shop e thakle tulonar dorkar nai
  if (rows.length < 2) return null;

  function locate() {
    if (!("geolocation" in navigator)) {
      setError("Your browser does not support location access.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => {
        setError("Could not get your location. Please allow location access.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  return (
    <section className="mt-10 rounded-3xl border border-black/5 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Compare prices</h2>
          <p className="text-xs text-gray-500">Same product in {rows.length} shops</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pos && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "price" | "distance")}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-primary"
            >
              <option value="price">Sort: Lowest price</option>
              <option value="distance">Sort: Nearest</option>
            </select>
          )}
          {!pos && (
            <button
              onClick={locate}
              disabled={locating}
              className="flex items-center gap-1.5 rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-primary-light disabled:opacity-60"
            >
              {locating ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
              Show distance from me
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-3">
        <CompareTable rows={rows} userPos={pos} sortBy={sortBy} currentProductId={currentProductId} />
      </div>
    </section>
  );
}