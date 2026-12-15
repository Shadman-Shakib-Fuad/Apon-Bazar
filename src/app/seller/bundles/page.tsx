import BundleManager from "@/components/dashboard/BundleManager";
import { getSellerShop, getSellerProducts } from "@/lib/queries";
import { getSellerBundleList } from "@/lib/bundleData";

export const dynamic = "force-dynamic";

export default async function SellerBundlesPage() {
  const shop = await getSellerShop();
  if (!shop) return <p className="text-gray-600">Shop not found.</p>;

  const [products, bundles] = await Promise.all([
    getSellerProducts(shop.id),
    getSellerBundleList(shop.id),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-gray-900">Bundles</h1>
      <p className="mb-6 mt-1 text-sm text-gray-500">
        Group products into ready-made sets for {shop.name}.
      </p>
      <BundleManager products={products} bundles={bundles} />
    </div>
  );
}