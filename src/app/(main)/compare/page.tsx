import CompareExplorer from "@/components/shop/CompareExplorer";
import { getCompareGroups } from "@/lib/compare";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compare prices - Apon Bazar" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const groups = await getCompareGroups(query || undefined);

  return <CompareExplorer groups={groups} initialQ={query} />;
}