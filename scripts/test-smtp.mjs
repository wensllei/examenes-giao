// Utilidad de diagnóstico: verifica la conexión SMTP y opcionalmente manda
// un correo de prueba. No forma parte de la app, solo para depurar.
//
// Uso:
//   node --env-file=.env.local scripts/test-smtp.mjs                → solo verifica conexión
//   node --env-file=.env.local scripts/test-smtp.mjs correo@x.com   → además manda un correo de prueba

import nodemailer from "nodemailer";

// `node --env-file` NO hace expansión de variables ($VAR), pero Next.js sí
// (usa dotenv + dotenv-expand) — por eso en .env.local escapamos "$" como
// "\$" para que Next.js no intente expandirlo como referencia a otra
// variable. Node deja ese backslash literal, así que lo quitamos aquí a
// mano para que ambos lean la MISMA contraseña real.
const unescape = (v) => v?.replace(/\\\$/g, "$");

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT ?? 465);
const user = process.env.SMTP_USER;
const pass = unescape(process.env.SMTP_PASSWORD);

if (!host || !user || !pass) {
  console.error("Faltan SMTP_HOST / SMTP_USER / SMTP_PASSWORD en .env.local");
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  auth: { user, pass },
});

console.log(`Verificando conexión a ${host}:${port} como ${user}...`);

try {
  await transporter.verify();
  console.log("✅ Conexión SMTP exitosa.");
} catch (err) {
  console.error("❌ Falló la conexión SMTP:", err.message);
  process.exit(1);
}

const destino = process.argv[2];
if (destino) {
  console.log(`Enviando correo de prueba a ${destino}...`);
  const fromName = process.env.EMAIL_FROM_NAME ?? "INACIEP";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? user;

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: destino,
    subject: "Prueba de SMTP — Sistema de Exámenes INACIEP",
    html: "<p>Si ves este correo, la configuración SMTP funciona correctamente.</p>",
  });
  console.log("✅ Correo de prueba enviado.");
}
