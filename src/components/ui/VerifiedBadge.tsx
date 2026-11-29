// Verified shop er icon (public/verified-badge.png)
export default function VerifiedBadge({
  size = 16,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/verified-badge.png"
      alt="Verified shop"
      title="Verified shop"
      width={size}
      height={size}
      className={`inline-block shrink-0 ${className}`}
    />
  );
}