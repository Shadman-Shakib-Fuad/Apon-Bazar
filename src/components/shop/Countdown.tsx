"use client";

import { useEffect, useState } from "react";

export default function Countdown({
  endsAt,
  className = "",
}: {
  endsAt: string;
  className?: string;
}) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(endsAt).getTime();
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (left === null) return null;
  if (left <= 0) return <span className={className}>Sale ended</span>;

  const s = Math.floor(left / 1000);
  const days = Math.floor(s / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <span className={className}>
      Ends in {days > 0 ? `${days}d ` : ""}
      {pad(Math.floor((s % 86400) / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}
    </span>
  );
}