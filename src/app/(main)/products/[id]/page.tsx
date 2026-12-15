import Link from "next/link";
import { notFound } from "next/navigation";
import { TrendingUp, TrendingDown, Store, Star } from "lucide-react";
import { getProduct, getProducts, getPriceHistory } from "@/lib/data";
import { formatPrice, priceDiff } from "@/lib/utils";
import PriceHistoryChart from "@/components/shop/PriceHistoryChart";
import ProductBuyBox from "@/components/shop/ProductBuyBox";
import PriceAlertBox from "@/components/shop/PriceAlertBox";
import PriceCompare from "@/components/shop/PriceCompare";
import { getComparePrices } from "@/lib/compare";
import { getCurrentUser } from "@/lib/session";
import { getUserAlert } from "@/lib/priceAlerts";
import ProductImage from "@/components/shop/ProductImage";
import ReviewList from "@/components/shop/ReviewList";
import { getProductReviews } from "@/lib/engage";
import ProductCard from "@/components/shop/ProductCard";
export const dynamic = "force-dynamic";
import WishlistButton from "@/components/wishlist/WishlistButton";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const diff = priceDiff(product.price, product.yesterdayPrice);
  const [{ points, ups, downs }, sameCategory] = await Promise.all([
    getPriceHistory(product.id),
    getProducts({ category: product.category }),
  ]);
  const related = sameCategory.filter((p) => p.id !== product.id).slice(0, 4);
  const reviewData = await getProductReviews(product.id);
  const user = await getCurrentUser();
  const alert = user ? await getUserAlert(user.id, product.id) : null;
  const compare = await getComparePrices(product.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl bg-primary-light text-9xl">
          <ProductImage url={product.imageUrl} emoji={product.emoji} alt={product.name} size={900} />
        </div>

        <div>
          <p className="text-sm font-medium text-primary">{product.category}</p>
          <h1 className="mt-1 text-3xl font-extrabold text-gray-900">{product.name}</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
            <Star size={16} className="fill-accent text-accent" />
            {reviewData.count > 0 ? (
              <>
                <b>{reviewData.average}</b> ({reviewData.count} reviews)
              </>
            ) : (
              "No reviews yet"
            )}
          </p>

          <Link
            href={`/shops/${product.shopId}`}
            className="mt-2 inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary"
          >
            <Store size={16} /> {product.shopName}
          </Link>

          <p className="mt-5 text-4xl font-extrabold text-gray-900">
            {product.variants.length > 0 && (
              <span className="mr-1 text-base font-medium text-gray-500">From</span>
            )}
            {product.originalPrice > product.price && (
              <span className="mr-2 text-2xl font-semibold text-gray-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            {formatPrice(product.price)}
            <span className="ml-2 text-base font-normal text-gray-500">{product.unit}</span>
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-600">
              Yesterday: {formatPrice(product.yesterdayPrice)}
            </span>
            {diff > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 font-medium text-red-600">
                <TrendingUp size={14} /> Increased {formatPrice(diff)}
              </span>
            )}
            {diff < 0 && (
              <span className="flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 font-medium text-green-700">
                <TrendingDown size={14} /> Decreased {formatPrice(Math.abs(diff))}
              </span>
            )}
            {diff === 0 && (
              <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-500">
                No change today
              </span>
            )}
          </div>

          <p className="mt-4 text-sm text-gray-600">
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </p>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <ProductBuyBox product={product} />
              <WishlistButton productId={product.id} />
            </div>
          </div>
        </div>
      </div>

      {/* Price history */}
      <section className="mt-10 rounded-3xl border border-black/5 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">Price History (last 7 days)</h2>
          <div className="flex gap-2 text-xs font-medium">
            <span className="rounded-full bg-red-50 px-3 py-1 text-red-600">
              Increased {ups} times
            </span>
            <span className="rounded-full bg-green-50 px-3 py-1 text-green-700">
              Decreased {downs} times
            </span>
          </div>
        </div>
        <PriceHistoryChart data={points} />
      </section>

      <PriceCompare rows={compare} currentProductId={product.id} />

      <PriceAlertBox
        productId={product.id}
        currentPrice={product.price}
        loggedIn={!!user}
        alert={alert}
      />

      <ReviewList reviews={reviewData.reviews} title="Customer reviews" />

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold text-gray-900">Related products</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}