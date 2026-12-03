"use server";

import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import Shop, { ShopDoc } from "@/models/Shop";
import Product, { ProductDoc } from "@/models/Product";
import Order from "@/models/Order";
import Report from "@/models/Report";
import { notify } from "@/lib/notify";
import { orderCode } from "@/lib/queries";
import { LOW_STOCK } from "@/lib/utils";
import { calcDelivery, hoursLabel, isShopOpen } from "@/lib/shopRules";
import { applySale, saleActive, unitPriceWithTiers } from "@/lib/pricing";
import { reserveStock } from "@/lib/stock";
import Coupon from "@/models/Coupon";
import { evaluateCoupon } from "@/lib/coupons";

type Result = { ok: true } | { ok: false; error: string };

const orderSchema = z.object({
  shopId: z.string().min(1),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variant: z.string().max(60).optional(),
        qty: z.number().int().min(1).max(99),
      })
    )
    .min(1),
  deliveryType: z.enum(["home", "pickup"]),
  paymentMethod: z.enum(["stripe", "cod"]),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(20),
  address: z.string().trim().max(250),
  couponCode: z.string().trim().max(30).optional(),
});

export async function placeOrder(
  input: unknown
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to place an order." };

  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some details are invalid. Please check the form." };
  const d = parsed.data;

  if (d.deliveryType === "home" && d.address.length < 5) {
    return { ok: false, error: "Please enter your full address for home delivery." };
  }
  if (
    !mongoose.isValidObjectId(d.shopId) ||
    d.items.some((i) => !mongoose.isValidObjectId(i.productId))
  ) {
    return { ok: false, error: "Your cart has outdated items. Clear the cart and try again." };
  }

  await connectDB();

  const shop = await Shop.findById(d.shopId).lean<ShopDoc>();
  if (!shop) return { ok: false, error: "Shop not found." };
  if (shop.status === "restricted") {
    return { ok: false, error: "This shop is restricted and cannot accept orders." };
  }
  if (shop.approvalStatus === "pending" || shop.approvalStatus === "rejected") {
    return { ok: false, error: "This shop is not available yet." };
  }
  if (!isShopOpen(shop)) {
    return { ok: false, error: `This shop is closed right now. ${hoursLabel(shop)}.` };
  }

  const products = await Product.find({
    _id: { $in: d.items.map((i) => i.productId) },
    shopId: shop._id,
  }).lean<ProductDoc[]>();
  const pmap = new Map(products.map((p) => [p._id.toString(), p]));

  // Dam ar stock server theke nichhi, browser er upor bhorosha nai
  const lines: {
    productId: mongoose.Types.ObjectId;
    variant?: string;
    name: string;
    emoji: string;
    unit: string;
    price: number;
    costPrice: number;
    qty: number;
  }[] = [];

  for (const it of d.items) {
    const p = pmap.get(it.productId);
    if (!p) return { ok: false, error: "A product was not found." };

    const variants = p.variants ?? [];
    let basePrice = p.price;
    let cost = p.costPrice;
    let available = p.stock;
    let label = p.name;

    if (variants.length > 0) {
      const v = variants.find((x) => x.label === it.variant);
      if (!v) return { ok: false, error: `Please choose an option for ${p.name}.` };
      basePrice = v.price;
      cost = v.costPrice ?? 0;
      available = v.stock;
      label = `${p.name} (${v.label})`;
    }

    if (available < it.qty) {
      return { ok: false, error: `Not enough stock for ${label} (${available} left).` };
    }

    // Age flash sale, tarpor bulk discount
    const pct = saleActive(p.salePercent, p.saleEndsAt) ? (p.salePercent ?? 0) : 0;
    const unit = pct > 0 ? applySale(basePrice, pct) : basePrice;
    const finalPrice = unitPriceWithTiers(unit, p.bulkTiers ?? [], it.qty);

    lines.push({
      productId: p._id,
      variant: variants.length > 0 ? it.variant : undefined,
      name: label,
      emoji: p.emoji,
      unit: p.unit,
      price: finalPrice,
      costPrice: cost,
      qty: it.qty,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);

  let deliveryCharge = 0;
  let deliveryDistanceKm: number | undefined;
  if (d.deliveryType === "home") {
    const dest = d.lat !== undefined && d.lng !== undefined ? { lat: d.lat, lng: d.lng } : null;
    const quote = calcDelivery(shop, dest);
    if (!quote.ok) return { ok: false, error: quote.error };
    deliveryCharge = quote.charge;
    deliveryDistanceKm = quote.distanceKm;
  }

  // Coupon: server e abar hishab hoy, ar limit er baire jabe na
  let discount = 0;
  let couponCode: string | undefined;
  if (d.couponCode) {
    const code = d.couponCode.toUpperCase();
    const coupon = await Coupon.findOne({ shopId: shop._id, code }).lean();
    if (!coupon) return { ok: false, error: "Invalid coupon code." };

    const ev = evaluateCoupon(coupon, subtotal, user.id);
    if (!ev.ok) return { ok: false, error: ev.error };

    // Ekshathe onek manush use korleo limit paar hobe na
    const consumed = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        $or: [
          { usageLimit: { $not: { $gt: 0 } } },
          { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
        ],
      } as never,
      { $inc: { usedCount: 1 }, $push: { usedBy: user.id } }
    );
    if (!consumed) return { ok: false, error: "This coupon has been fully used." };

    discount = ev.discount;
    couponCode = code;
  }

  const order = await Order.create({
    shopId: shop._id,
    userId: user.id,
    shopName: shop.name,
    items: lines,
    subtotal,
    deliveryCharge,
    deliveryDistanceKm,
    deliveryLat: d.deliveryType === "home" ? d.lat : undefined,
    deliveryLng: d.deliveryType === "home" ? d.lng : undefined,
    total: subtotal - discount + deliveryCharge,
    discount,
    couponCode,
    deliveryType: d.deliveryType,
    customerName: d.customerName,
    phone: d.phone,
    address: d.deliveryType === "home" ? d.address : "Shop pickup",
    statusIndex: 0,
    statusHistory: [new Date()],
    paymentStatus: "unpaid",
    paymentMethod: d.paymentMethod === "stripe" ? "Stripe (Card)" : "Cash on Delivery",
  });

  await reserveStock(lines);

  // Seller ke notification: notun order ar low stock
  if (shop.ownerId) {
    const sellerId = shop.ownerId.toString();

    await notify(sellerId, {
      title: "New order 🛒",
      message: `${d.customerName} placed order #${orderCode(order._id.toString())} (৳${subtotal - discount + deliveryCharge})`,
      link: "/seller/orders",
    });

    for (const l of lines) {
      const before = pmap.get(l.productId.toString())?.stock ?? 0;
      const after = before - l.qty;
      if (after === 0 || (after <= LOW_STOCK && before > LOW_STOCK)) {
        await notify(sellerId, {
          title: after === 0 ? "Out of stock ⚠️" : "Low stock ⚠️",
          message:
            after === 0 ? `${l.name} is out of stock` : `Only ${after} left of ${l.name}`,
          link: "/seller/products",
        });
      }
    }
  }

  revalidatePath("/", "layout");
  return { ok: true, id: order._id.toString() };
}

const reportSchema = z.object({
  shopId: z.string(),
  reason: z.enum(["Fake product", "Bad behavior", "Wrong price", "Other"]),
  description: z.string().trim().max(500),
});

export async function submitReport(input: unknown): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to report a shop." };

  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please choose a valid reason." };
  const d = parsed.data;
  if (!mongoose.isValidObjectId(d.shopId)) return { ok: false, error: "Shop not found." };

  await connectDB();
  const shop = await Shop.findById(d.shopId).lean<ShopDoc>();
  if (!shop) return { ok: false, error: "Shop not found." };

  await Report.create({
    shopId: shop._id,
    shopName: shop.name,
    reporterName: user.name ?? "Customer",
    reason: d.reason,
    description: d.description,
  });

  revalidatePath("/admin", "layout");
  return { ok: true };
}