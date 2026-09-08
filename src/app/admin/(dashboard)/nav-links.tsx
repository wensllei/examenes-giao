"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Panel", exact: true },
  { href: "/admin/certificaciones", label: "Certificaciones" },
  { href: "/admin/bancos", label: "Bancos de preguntas" },
  { href: "/admin/examenes", label: "Exámenes" },
  { href: "/admin/encuestas", label: "Encuestas" },
  { href: "/admin/cursos", label: "Cursos" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const activo = link.exact
          ? pathname === link.href
          : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              activo
                ? "bg-[#0d1b42] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
