import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { notifyMany } from "@/lib/notify";
import { applySale, saleActive } from "@/lib/pricing";
import PriceAlert from "@/models/PriceAlert";
import Product, { ProductDoc } from "@/models/Product";

// Product er dam bodlale (ba sale shuru hole) ei function chalay.
// Jader target dam e pouchhe gechhe tader notification pathay
export async function triggerPriceAlerts(productId: mongoose.Types.ObjectId | string) {
  await connectDB();
  const p = await Product.findById(productId).lean<ProductDoc>();
  if (!p) return;

  const pct = saleActive(p.salePercent, p.saleEndsAt) ? (p.salePercent ?? 0) : 0;
  const price = pct > 0 ? applySale(p.price, pct) : p.price;

  const alerts = await PriceAlert.find({
    productId: p._id,
    triggeredAt: { $exists: false },
    targetPrice: { $gte: price },
  }).lean<{ _id: mongoose.Types.ObjectId; userId: mongoose.Types.ObjectId }[]>();
  if (alerts.length === 0) return;

  await PriceAlert.updateMany(
    { _id: { $in: alerts.map((a) => a._id) } },
    { triggeredAt: new Date() }
  );
  await notifyMany(
    alerts.map((a) => a.userId.toString()),
    {
      title: "Price alert 🔔",
      message: `${p.name} is now ৳${price}`,
      link: `/products/${p._id}`,
    }
  );
}

// Customer er nijer alert (product page e dekhanor jonno)
export async function getUserAlert(userId: string, productId: string) {
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(productId)) return null;
  await connectDB();
  const a = await PriceAlert.findOne({ userId, productId }).lean<{
    targetPrice: number;
    triggeredAt?: Date;
  }>();
  return a ? { targetPrice: a.targetPrice, triggered: Boolean(a.triggeredAt) } : null;
}