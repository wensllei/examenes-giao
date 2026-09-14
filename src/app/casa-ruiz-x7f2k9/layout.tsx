import type { Metadata } from "next";
import { Cabin, Open_Sans, IBM_Plex_Mono } from "next/font/google";
import { ThemeRoot } from "./theme-root";
import "./casaruiz.css";

// Casa Ruiz vive dentro del mismo despliegue que el sistema de exámenes,
// en una ruta deliberadamente no listada en ninguna navegación — no tiene
// relación con el panel de INACIEP (login, datos, diseño, todo aparte).

const cabin = Cabin({ subsets: ["latin"], variable: "--font-cabin", weight: ["500", "600", "700"] });
const openSans = Open_Sans({ subsets: ["latin"], variable: "--font-open-sans", weight: ["400", "600", "700"] });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-plex-mono", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Casa Ruiz — Productos mexicanos y latinoamericanos",
  description:
    "Frijoles, chiles, aguas minerales y más — productos mexicanos y latinoamericanos con entrega por pedido.",
  robots: { index: false, follow: false },
};

export default function CasaRuizLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeRoot className={`${cabin.variable} ${openSans.variable} ${plexMono.variable}`}>
      {children}
    </ThemeRoot>
  );
}
