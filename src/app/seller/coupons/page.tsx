import CouponManager from "@/components/dashboard/CouponManager";
import { getSellerShop } from "@/lib/queries";
import { getSellerCoupons } from "@/lib/couponData";

export const dynamic = "force-dynamic";

export default async function SellerCouponsPage() {
  const shop = await getSellerShop();
  if (!shop) return <p className="text-gray-600">Shop not found.</p>;

  const coupons = await getSellerCoupons(shop.id);

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-gray-900">Coupons</h1>
      <p className="mb-6 mt-1 text-sm text-gray-500">
        Create discount codes for customers of {shop.name}.
      </p>
      <CouponManager coupons={coupons} />
    </div>
  );
}