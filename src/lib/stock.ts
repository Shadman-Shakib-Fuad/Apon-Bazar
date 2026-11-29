import type { Types } from "mongoose";
import Product from "@/models/Product";

type Line = { productId: Types.ObjectId | string; variant?: string; qty: number };

// Order dile stock komay. Variant thakle variant er stock-o komay
// (product er mot stock = shob variant er stock er jog, tai ota-o komay)
export async function reserveStock(lines: Line[]) {
  await Promise.all(
    lines.map((l) =>
      Product.updateOne(
        { _id: l.productId },
        {
          $inc: {
            stock: -l.qty,
            sold: l.qty,
            ...(l.variant ? { "variants.$[v].stock": -l.qty } : {}),
          },
        },
        l.variant ? { arrayFilters: [{ "v.label": l.variant }] } : undefined
      )
    )
  );
}

// Order cancel hole variant er stock ferot
export async function restoreVariantStock(items: Line[]) {
  await Promise.all(
    items
      .filter((i) => i.variant)
      .map((i) =>
        Product.updateOne(
          { _id: i.productId },
          { $inc: { "variants.$[v].stock": i.qty } },
          { arrayFilters: [{ "v.label": i.variant }] }
        )
      )
  );
}