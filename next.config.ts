import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Default es 1mb — muy poco para las Server Actions que suben
      // imágenes (examen.imagen_url, encuesta_preguntas.imagen_url,
      // respuestas tipo 'imagen'), que fallaban con "Body exceeded 1 MB
      // limit." apenas la foto pesaba más que eso (común en fotos de celular).
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
