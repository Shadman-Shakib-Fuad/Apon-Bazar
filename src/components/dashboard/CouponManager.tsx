"use client";

import { useState, useTransition, FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { createCoupon, toggleCoupon, deleteCoupon } from "@/app/seller/coupon-actions";
import { couponLabel } from "@/lib/coupons";
import { formatPrice } from "@/lib/utils";
import type { CouponView } from "@/types";

const empty = {
  code: "",
  type: "percent" as "percent" | "flat",
  value: "",
  minOrder: "0",
  maxDiscount: "0",
  usageLimit: "0",
  perUserLimit: "1",
  expiresAt: "",
};

export default function CouponManager({ coupons }: { coupons: CouponView[] }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const input =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary";

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong");
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(
      () =>
        createCoupon({
          code: form.code,
          type: form.type,
          value: Number(form.value),
          minOrder: Number(form.minOrder) || 0,
          maxDiscount: Number(form.maxDiscount) || 0,
          usageLimit: Number(form.usageLimit) || 0,
          perUserLimit: Number(form.perUserLimit) || 1,
          expiresAt: form.expiresAt,
        }),
      () => setForm(empty)
    );
  }

  return (
    <div>
      <form onSubmit={submit} className="rounded-3xl border border-black/5 bg-white p-6">
        <h2 className="text-lg font-bold text-gray-900">Create a coupon</h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Code</p>
            <input required className={input} placeholder="SAVE10" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Type</p>
            <select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "percent" | "flat" })}>
              <option value="percent">Percent off (%)</option>
              <option value="flat">Fixed amount off (৳)</option>
            </select>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">
              {form.type === "percent" ? "Percent (1-90)" : "Amount (৳)"}
            </p>
            <input required type="number" min="1" className={input} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Minimum order (৳)</p>
            <input type="number" min="0" className={input} value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} />
          </div>

          {form.type === "percent" && (
            <div>
              <p className="mb-1 text-xs font-medium text-gray-600">Max discount (৳, 0 = no cap)</p>
              <input type="number" min="0" className={input} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
            </div>
          )}
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Total uses (0 = unlimited)</p>
            <input type="number" min="0" className={input} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Uses per customer</p>
            <input type="number" min="1" className={input} value={form.perUserLimit} onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-gray-600">Expires (optional)</p>
            <input type="datetime-local" className={input} value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </div>
        </div>

        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button disabled={pending} className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
          {pending ? "Saving..." : "Create coupon"}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {coupons.length === 0 && (
          <p className="rounded-3xl bg-white p-10 text-center text-gray-500">No coupons yet.</p>
        )}
        {coupons.map((c) => {
          const expired = c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
          const full = c.usageLimit > 0 && c.usedCount >= c.usageLimit;
          return (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
              <div>
                <p className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-primary-light px-3 py-1 font-mono text-sm font-bold text-primary-dark">{c.code}</span>
                  <span className="font-semibold text-gray-900">{couponLabel(c)}</span>
                  {!c.active && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">Off</span>}
                  {expired && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">Expired</span>}
                  {full && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Fully used</span>}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Min order {formatPrice(c.minOrder)}
                  {c.type === "percent" && c.maxDiscount > 0 && ` · max ${formatPrice(c.maxDiscount)}`}
                  {` · ${c.perUserLimit} per customer`}
                  {c.expiresAt && ` · expires ${new Date(c.expiresAt).toLocaleString("en-GB")}`}
                </p>
                <p className="text-xs text-gray-400">
                  Used {c.usedCount}
                  {c.usageLimit > 0 ? ` / ${c.usageLimit}` : " times"}
                </p>
              </div>
              <div className="flex gap-2">
                <button disabled={pending} onClick={() => run(() => toggleCoupon(c.id))} className="rounded-full border border-gray-200 px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
                  {c.active ? "Turn off" : "Turn on"}
                </button>
                <button
                  disabled={pending}
                  onClick={() => confirm(`Delete coupon ${c.code}?`) && run(() => deleteCoupon(c.id))}
                  className="rounded-full bg-red-50 p-2 text-red-500 hover:bg-red-100"
                  aria-label="Delete coupon"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}