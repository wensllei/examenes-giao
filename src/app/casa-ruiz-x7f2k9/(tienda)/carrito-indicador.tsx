"use client";

import Link from "next/link";
import { useCarrito } from "./carrito-context";

export function CarritoIndicador() {
  const { totalItems } = useCarrito();

  return (
    <Link href="/casa-ruiz-x7f2k9/carrito" className="btn btn-primary relative">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
      <span className="hidden sm:inline">Carrito</span>
      {totalItems > 0 && (
        <span
          className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold"
          style={{ background: "hsl(var(--accent))", color: "hsl(var(--accent-foreground))" }}
        >
          {totalItems}
        </span>
      )}
    </Link>
  );
}
