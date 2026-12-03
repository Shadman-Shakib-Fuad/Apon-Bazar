"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { setPriceAlert, removePriceAlert } from "@/app/alert-actions";
import { formatPrice } from "@/lib/utils";

export default function PriceAlertBox({
  productId,
  currentPrice,
  loggedIn,
  alert,
}: {
  productId: string;
  currentPrice: number;
  loggedIn: boolean;
  alert: { targetPrice: number; triggered: boolean } | null;
}) {
  const [target, setTarget] = useState(String(Math.max(1, Math.floor(currentPrice * 0.9))));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setMsg(null);
    startTransition(async () => {
      const res = await setPriceAlert(productId, Number(target));
      setMsg(res.ok ? { ok: true, text: "Alert saved." } : { ok: false, text: res.error });
    });
  }

  function remove() {
    setMsg(null);
    startTransition(async () => {
      await removePriceAlert(productId);
    });
  }

  return (
    <section className="mt-10 rounded-3xl border border-black/5 bg-white p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
        <Bell size={18} /> Price alert
      </h2>

      {!loggedIn ? (
        <p className="mt-2 text-sm text-gray-600">
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>{" "}
          to get a notification when the price drops.
        </p>
      ) : alert && !alert.triggered ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-green-50 p-4 text-sm text-green-800">
          <span>
            We will notify you when the price is <b>{formatPrice(alert.targetPrice)}</b> or less.
          </span>
          <button onClick={remove} disabled={pending} className="rounded-full border border-green-300 px-4 py-1.5 text-xs font-semibold hover:bg-green-100 disabled:opacity-60">
            Remove alert
          </button>
        </div>
      ) : (
        <div className="mt-3">
          {alert?.triggered && (
            <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              Your last alert was triggered. You can set a new one.
            </p>
          )}
          <p className="text-sm text-gray-600">
            Current price {formatPrice(currentPrice)}. Tell us the price you want:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              type="number"
              min="1"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-40 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button onClick={save} disabled={pending} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
              {pending ? "Saving..." : "Notify me"}
            </button>
          </div>
          {msg && (
            <p className={`mt-2 text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>
          )}
        </div>
      )}
    </section>
  );
}