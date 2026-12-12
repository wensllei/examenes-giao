import Link from "next/link";
import { OrdenProvider } from "./orden-context";
import { OrdenIndicador } from "./orden-indicador";
import { OrdenPanel } from "./orden-panel";
import { ThemeToggle } from "../theme-root";

const WHATSAPP_NUMERO = "18136598616";
const WHATSAPP_MENSAJE = encodeURIComponent("Hola, quisiera hacer un pedido en Casa Ruiz.");

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <OrdenProvider>
      <div className="flex min-h-screen flex-col">
        <header
          className="sticky top-0 z-30"
          style={{ background: "hsl(var(--nav-bg))", color: "hsl(var(--nav-foreground))" }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/casa-ruiz-x7f2k9" className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/casaruiz-seed/logo.jpg"
                alt="Casa Ruiz"
                width={44}
                height={44}
                className="h-11 w-11 rounded-full object-cover"
              />
              <span className="font-display text-xl" style={{ fontWeight: 700, color: "hsl(var(--nav-foreground))" }}>
                Casa Ruiz
              </span>
            </Link>
            <nav className="flex items-center gap-4">
              <Link
                href="/casa-ruiz-x7f2k9"
                className="hidden text-sm font-semibold hover:opacity-80 sm:inline"
                style={{ color: "hsl(var(--nav-foreground))" }}
              >
                Catálogo
              </Link>
              <OrdenIndicador />
              <ThemeToggle
                className="btn"
                style={{
                  background: "transparent",
                  border: "1px solid hsl(var(--nav-foreground) / 0.4)",
                  color: "hsl(var(--nav-foreground))",
                }}
              />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer style={{ background: "hsl(var(--nav-bg))", color: "hsl(var(--nav-foreground))" }}>
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/casaruiz-seed/logo.jpg" alt="Casa Ruiz" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
                <span className="font-display text-lg font-bold">Casa Ruiz</span>
              </div>
              <p className="mt-3 max-w-xs text-sm" style={{ color: "hsl(var(--nav-foreground) / 0.8)" }}>
                Venta de productos mexicanos y latinoamericanos: abarrotes, bebidas, hierbas y especias.
              </p>
            </div>
            <div className="text-sm" style={{ color: "hsl(var(--nav-foreground) / 0.8)" }}>
              <p className="font-display mb-2 font-bold" style={{ color: "hsl(var(--nav-foreground))" }}>
                Contacto
              </p>
              <p>Tel: 1 (800) 761-RUIZ (7849)</p>
              <p>contacto@casaruiz.com</p>
              <p>Lunes a sábado, 9:00 am – 7:00 pm</p>
            </div>
            <div className="text-sm" style={{ color: "hsl(var(--nav-foreground) / 0.8)" }}>
              <p className="font-display mb-2 font-bold" style={{ color: "hsl(var(--nav-foreground))" }}>
                Casa Ruiz
              </p>
              <p>Pedidos por WhatsApp o desde este catálogo.</p>
              <p>Entrega a coordinar al confirmar tu pedido.</p>
            </div>
          </div>
          <div
            className="border-t px-4 py-4 text-center text-xs sm:px-6"
            style={{ borderColor: "hsl(var(--nav-foreground) / 0.2)", color: "hsl(var(--nav-foreground) / 0.8)" }}
          >
            © 2026 Casa Ruiz. Todos los derechos reservados.
          </div>
        </footer>

        <a
          href={`https://wa.me/${WHATSAPP_NUMERO}?text=${WHATSAPP_MENSAJE}`}
          target="_blank"
          rel="noopener noreferrer"
          className="whatsapp-fab"
          aria-label="Escríbenos por WhatsApp"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
            <path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.45 1.33 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm5.87 14.05c-.25.7-1.45 1.34-2 1.43-.51.08-1.16.11-1.87-.12-.43-.14-.99-.32-1.7-.63-3-1.3-4.95-4.32-5.1-4.52-.15-.2-1.22-1.62-1.22-3.1s.78-2.2 1.06-2.5c.27-.3.6-.37.8-.37h.57c.18 0 .43-.07.67.51.25.6.85 2.08.92 2.23.08.15.13.33.02.53-.1.2-.16.33-.31.5-.15.18-.32.4-.46.54-.15.15-.31.31-.13.62.18.3.8 1.31 1.71 2.12 1.18 1.05 2.17 1.38 2.48 1.53.31.15.49.13.67-.08.18-.2.77-.9.98-1.2.2-.31.4-.26.68-.16.28.1 1.76.83 2.06.98.31.16.51.23.58.36.08.13.08.75-.17 1.45z" />
          </svg>
          WhatsApp
        </a>

        <OrdenPanel />
      </div>
    </OrdenProvider>
  );
}
