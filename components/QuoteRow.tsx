"use client";

import { useRouter } from "next/navigation";

/** A table row that opens its quote from anywhere on the row, and starts loading it on hover. */
export default function QuoteRow({ href, delay, children }: { href: string; delay: number; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <tr
      className="link row-in"
      style={{ ["--d" as string]: delay }}
      onMouseEnter={() => router.prefetch(href)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) return; // the name link handles its own click
        router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
