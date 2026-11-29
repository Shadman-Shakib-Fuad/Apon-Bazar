import OffersManager from "@/components/dashboard/OffersManager";
import { getSellerShop, getSellerProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SellerOffersPage() {
  const shop = await getSellerShop();
  if (!shop) return <p className="text-gray-600">Shop not found.</p>;

  const products = await getSellerProducts(shop.id);

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-gray-900">Offers & Variants</h1>
      <p className="mt-1 text-sm text-gray-500">
        Add sizes, bulk discounts and flash sales to your products.
      </p>
      <OffersManager products={products} />
    </div>
  );
}