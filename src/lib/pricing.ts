export type Tier = { minQty: number; percentOff: number };

// Flash sale ekhono cholche kina
export function saleActive(
  percent?: number | null,
  endsAt?: Date | string | null,
  now: number = Date.now()
) {
  if (!percent || percent <= 0 || !endsAt) return false;
  return new Date(endsAt).getTime() > now;
}

export function applySale(price: number, percent: number) {
  return Math.max(1, Math.round(price * (1 - percent / 100)));
}

// Koyta kinle koto % chhar
export function tierPercent(tiers: Tier[] | undefined | null, qty: number) {
  let best = 0;
  for (const t of tiers ?? []) {
    if (qty >= t.minQty && t.percentOff > best) best = t.percentOff;
  }
  return best;
}

export function unitPriceWithTiers(
  unit: number,
  tiers: Tier[] | undefined | null,
  qty: number
) {
  const off = tierPercent(tiers, qty);
  return off > 0 ? Math.max(1, Math.round(unit * (1 - off / 100))) : unit;
}

export function lineTotal(item: { price: number; qty: number; tiers?: Tier[] | null }) {
  return unitPriceWithTiers(item.price, item.tiers, item.qty) * item.qty;
}

// Bangladesh shomoy (UTC+6, DST nai), datetime-local box er jonno
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

export function isoToDhakaInput(iso: string) {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

export function dhakaInputToIso(value: string) {
  if (!value) return "";
  const d = new Date(`${value}:00+06:00`);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}