"use client";

import { useState } from "react";
import { LocateFixed, Loader2, Search } from "lucide-react";
import CompareTable from "@/components/shop/CompareTable";
import type { LatLng } from "@/lib/geoUtils";
import type { CompareGroup } from "@/lib/compare";

export default function CompareExplorer({
  groups,
  initialQ,
}: {
  groups: CompareGroup[];
  initialQ: string;
}) {
  const [pos, setPos] = useState<LatLng | null>(null);
  const [sortBy, setSortBy] = useState<"price" | "distance">("price");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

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
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Compare prices</h1>
      <p className="mt-1 text-sm text-gray-500">
        Find the same product in different shops and see which one is the cheapest or the closest.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-black/5 bg-white p-4">
        <form action="/compare" className="flex min-w-0 flex-1 items-center rounded-xl border border-gray-200 bg-white px-3 focus-within:border-primary">
          <Search size={16} className="shrink-0 text-gray-400" />
          <input
            name="q"
            defaultValue={initialQ}
            placeholder="Search a product (e.g. tomato, rice, milk)"
            className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
          />
          <button className="shrink-0 rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark">
            Search
          </button>
        </form>

        {pos ? (
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "price" | "distance")}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="price">Sort: Lowest price</option>
            <option value="distance">Sort: Nearest</option>
          </select>
        ) : (
          <button
            onClick={locate}
            disabled={locating}
            className="flex items-center gap-1.5 rounded-xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-60"
          >
            {locating ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
            Show distance from me
          </button>
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {groups.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-white p-10 text-center text-gray-500">
          {initialQ
            ? "No products found. Try a different name."
            : "No product is sold by more than one shop yet. Search a product name to see prices."}
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {!initialQ && (
            <p className="text-sm font-semibold text-gray-600">Products sold in more than one shop</p>
          )}
          {groups.map((g) => (
            <section key={g.key} className="rounded-3xl border border-black/5 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <span className="text-2xl">{g.emoji}</span> {g.name}
                <span className="text-xs font-medium text-gray-400">
                  {g.rows.length} shop{g.rows.length === 1 ? "" : "s"}
                </span>
              </h2>
              <div className="mt-2">
                <CompareTable rows={g.rows} userPos={pos} sortBy={sortBy} />
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}