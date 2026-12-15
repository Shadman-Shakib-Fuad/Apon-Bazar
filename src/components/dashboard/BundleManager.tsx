"use client";

import { useState, useTransition, FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createBundle, toggleBundle, deleteBundle } from "@/app/seller/bundle-actions";
import type { SellerProductView } from "@/types";
import type { SellerBundleRow } from "@/lib/bundleData";

const emojis = ["🧺", "🍛", "🥗", "🍳", "🍲", "🥘", "🎁", "🛒"];

type Row = { productId: string; variant: string; qty: string };

export default function BundleManager({
  products,
  bundles,
}: {
  products: SellerProductView[];
  bundles: SellerBundleRow[];
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("🧺");
  const [rows, setRows] = useState<Row[]>([
    { productId: "", variant: "", qty: "1" },
    { productId: "", variant: "", qty: "1" },
  ]);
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

  function update(i: number, patch: Partial<Row>) {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(
      () =>
        createBundle({
          name,
          description,
          emoji,
          items: rows
            .filter((r) => r.productId)
            .map((r) => ({
              productId: r.productId,
              variant: r.variant || undefined,
              qty: Number(r.qty) || 1,
            })),
        }),
      () => {
        setName("");
        setDescription("");
        setRows([
          { productId: "", variant: "", qty: "1" },
          { productId: "", variant: "", qty: "1" },
        ]);
      }
    );
  }

  return (
    <div>
      <form onSubmit={submit} className="rounded-3xl border border-black/5 bg-white p-6">
        <h2 className="text-lg font-bold text-gray-900">Create a bundle</h2>
        <p className="mt-1 text-xs text-gray-500">
          A bundle is a ready-made set (for example everything for a biryani). Customers add the whole
          set to their cart with one click.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {emojis.map((e) => (
            <button
              type="button"
              key={e}
              onClick={() => setEmoji(e)}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl ${
                emoji === e ? "border-primary bg-primary-light" : "border-gray-200"
              }`}
            >
              {e}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input required className={input} placeholder="Bundle name (e.g. Biryani Set)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className={input} placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="mt-4 space-y-2">
          {rows.map((r, i) => {
            const p = products.find((x) => x.id === r.productId);
            return (
              <div key={i} className="grid grid-cols-[1fr_auto_80px_auto] items-center gap-2">
                <select
                  className={input}
                  value={r.productId}
                  onChange={(e) => update(i, { productId: e.target.value, variant: "" })}
                >
                  <option value="">Choose a product</option>
                  {products.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.emoji} {x.name}
                    </option>
                  ))}
                </select>

                {p && p.variants.length > 0 ? (
                  <select className={input} value={r.variant} onChange={(e) => update(i, { variant: e.target.value })}>
                    <option value="">Option</option>
                    {p.variants.map((v) => (
                      <option key={v.label} value={v.label}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span />
                )}

                <input className={input} type="number" min="1" max="20" value={r.qty} onChange={(e) => update(i, { qty: e.target.value })} />
                <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="rounded-full bg-red-50 p-2 text-red-500 hover:bg-red-100" aria-label="Remove row">
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>

        {rows.length < 15 && (
          <button type="button" onClick={() => setRows([...rows, { productId: "", variant: "", qty: "1" }])} className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <Plus size={14} /> Add item
          </button>
        )}

        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button disabled={pending} className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
          {pending ? "Saving..." : "Create bundle"}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {bundles.length === 0 && (
          <p className="rounded-3xl bg-white p-10 text-center text-gray-500">No bundles yet.</p>
        )}
        {bundles.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
            <div>
              <p className="flex items-center gap-2 font-semibold text-gray-900">
                <span className="text-2xl">{b.emoji}</span> {b.name}
                {!b.active && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">Hidden</span>}
              </p>
              <p className="mt-1 text-xs text-gray-500">{b.items.join(" · ")}</p>
            </div>
            <div className="flex gap-2">
              <button disabled={pending} onClick={() => run(() => toggleBundle(b.id))} className="rounded-full border border-gray-200 px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
                {b.active ? "Hide" : "Show"}
              </button>
              <button
                disabled={pending}
                onClick={() => confirm(`Delete bundle "${b.name}"?`) && run(() => deleteBundle(b.id))}
                className="rounded-full bg-red-50 p-2 text-red-500 hover:bg-red-100"
                aria-label="Delete bundle"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}