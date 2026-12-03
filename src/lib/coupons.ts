export type CouponLike = {
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  usedCount?: number | null;
  usedBy?: { toString(): string }[] | null;
  expiresAt?: Date | null;
  active?: boolean | null;
};

export function couponLabel(c: Pick<CouponLike, "type" | "value">) {
  return c.type === "percent" ? `${c.value}% off` : `৳${c.value} off`;
}

// Coupon cholbe kina ar koto discount hobe
export function evaluateCoupon(
  c: CouponLike,
  subtotal: number,
  userId?: string
): { ok: true; discount: number } | { ok: false; error: string } {
  if (c.active === false) return { ok: false, error: "This coupon is not active." };

  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: "This coupon has expired." };
  }
  if ((c.minOrder ?? 0) > subtotal) {
    return { ok: false, error: `Minimum order for this coupon is ৳${c.minOrder}.` };
  }
  if ((c.usageLimit ?? 0) > 0 && (c.usedCount ?? 0) >= (c.usageLimit ?? 0)) {
    return { ok: false, error: "This coupon has been fully used." };
  }
  if (userId) {
    const used = (c.usedBy ?? []).filter((u) => u.toString() === userId).length;
    if (used >= (c.perUserLimit ?? 1)) {
      return { ok: false, error: "You have already used this coupon." };
    }
  }

  let discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : c.value;
  if (c.type === "percent" && (c.maxDiscount ?? 0) > 0) {
    discount = Math.min(discount, c.maxDiscount as number);
  }
  discount = Math.min(discount, subtotal);

  if (discount <= 0) return { ok: false, error: "This coupon does not apply to your order." };
  return { ok: true, discount };
}