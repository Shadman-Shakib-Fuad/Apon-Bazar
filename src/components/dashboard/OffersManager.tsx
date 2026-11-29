"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { updateProductOffers } from "@/app/seller/offer-actions";
import { isoToDhakaInput } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import type { SellerProductView } from "@/types";

type VRow = { label: string; price: string; costPrice: string; stock: string };
type TRow = { minQty: string; percentOff: string };

const input =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary";

function OfferEditor({ product }: { product: SellerProductView }) {
  const [variants, setVariants] = useState<VRow[]>(
    product.variants.map((v) => ({
      label: v.label,
      price: String(v.price),
      costPrice: String(v.costPrice),
      stock: String(v.stock),
    }))
  );
  const [tiers, setTiers] = useState<TRow[]>(
    product.bulkTiers.map((t) => ({ minQty: String(t.minQty), percentOff: String(t.percentOff) }))
  );
  const [salePct, setSalePct] = useState(product.salePercent ? String(product.salePercent) : "");
  const [saleEnd, setSaleEnd] = useState(isoToDhakaInput(product.saleEndsAt));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setMsg(null);
    startTransition(async () => {
      const res = await updateProductOffers(product.id, {
        variants: variants
          .filter((v) => v.label.trim())
          .map((v) => ({
            label: v.label.trim(),
            price: Number(v.price),
            costPrice: Number(v.costPrice) || 0,
            stock: Number(v.stock) || 0,
          })),
        bulkTiers: tiers
          .filter((t) => t.minQty && t.percentOff)
          .map((t) => ({ minQty: Number(t.minQty), percentOff: Number(t.percentOff) })),
        salePercent: Number(salePct) || 0,
        saleEndsAt: saleEnd,
      });
      setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error });
    });
  }

  return (
    <div className="mt-4 space-y-5 border-t border-gray-100 pt-4">
      {/* Variants */}
      <section>
        <h3 className="text-sm font-bold text-gray-900">Variants (sizes)</h3>
        <p className="text-xs text-gray-500">
          Example: 500 g, 1 kg, 2 kg. Each variant has its own price and stock. With variants, the
          product price and stock come from here.
        </p>
        <div className="mt-2 space-y-2">
          {variants.map((v, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-center gap-2">
              <input className={input} placeholder="Name (1 kg)" value={v.label} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input className={input} type="number" min="1" placeholder="Price ৳" value={v.price} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
              <input className={input} type="number" min="0" placeholder="Cost ৳" value={v.costPrice} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, costPrice: e.target.value } : x)))} />
              <input className={input} type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} />
              <button type="button" onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="rounded-full bg-red-50 p-2 text-red-500 hover:bg-red-100" aria-label="Remove variant">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setVariants([...variants, { label: "", price: "", costPrice: "", stock: "" }])} className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          <Plus size={14} /> Add variant
        </button>
      </section>

      {/* Bulk */}
      <section>
        <h3 className="text-sm font-bold text-gray-900">Bulk discount</h3>
        <p className="text-xs text-gray-500">Example: buy 5 or more and get 5% off.</p>
        <div className="mt-2 space-y-2">
          {tiers.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <input className={input} type="number" min="2" placeholder="Minimum quantity" value={t.minQty} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, minQty: e.target.value } : x)))} />
              <input className={input} type="number" min="1" max="90" placeholder="% off" value={t.percentOff} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, percentOff: e.target.value } : x)))} />
              <button type="button" onClick={() => setTiers(tiers.filter((_, j) => j !== i))} className="rounded-full bg-red-50 p-2 text-red-500 hover:bg-red-100" aria-label="Remove discount">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        {tiers.length < 5 && (
          <button type="button" onClick={() => setTiers([...tiers, { minQty: "", percentOff: "" }])} className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <Plus size={14} /> Add discount
          </button>
        )}
      </section>

      {/* Flash sale */}
      <section>
        <h3 className="text-sm font-bold text-gray-900">🔥 Flash sale</h3>
        <p className="text-xs text-gray-500">
          Percent off for a limited time (Bangladesh time). Leave empty to turn it off.
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input className={input} type="number" min="0" max="90" placeholder="% off (e.g. 20)" value={salePct} onChange={(e) => setSalePct(e.target.value)} />
          <input className={input} type="datetime-local" value={saleEnd} onChange={(e) => setSaleEnd(e.target.value)} />
        </div>
      </section>

      {msg && (
        <p className={`flex items-center gap-2 rounded-xl p-3 text-sm ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
          {msg.ok && <CheckCircle2 size={16} />} {msg.text}
        </p>
      )}
      <button onClick={save} disabled={pending} className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
        {pending ? "Saving..." : "Save offers"}
      </button>
    </div>
  );
}

export default function OffersManager({ products }: { products: SellerProductView[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (products.length === 0) {
    return <p className="mt-6 rounded-3xl bg-white p-10 text-center text-gray-500">Add products first.</p>;
  }

  return (
    <div className="mt-6 space-y-4">
      {products.map((p) => (
        <div key={p.id} className="rounded-3xl border border-black/5 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{p.emoji}</span>
              <div>
                <p className="font-semibold text-gray-900">{p.name}</p>
                <p className="text-xs text-gray-500">
                  {formatPrice(p.price)} · stock {p.stock}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {p.variants.length > 0 && <span className="rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary-dark">{p.variants.length} variants</span>}
              {p.bulkTiers.length > 0 && <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-600">Bulk discount</span>}
              {p.salePercent > 0 && new Date(p.saleEndsAt).getTime() > Date.now() && (
                <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-600">🔥 {p.salePercent}% sale</span>
              )}
              <button
                onClick={() => setOpenId(openId === p.id ? null : p.id)}
                className="rounded-full border border-primary px-4 py-1.5 font-semibold text-primary hover:bg-primary-light"
              >
                {openId === p.id ? "Close" : "Edit offers"}
              </button>
            </div>
          </div>
          {openId === p.id && <OfferEditor product={p} />}
        </div>
      ))}
    </div>
  );
}