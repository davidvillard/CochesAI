// IP del visitante para los límites de uso (nunca se guarda tal cual en ningún
// sitio: Ratelimit solo la usa como clave temporal).
// Vercel pone x-forwarded-for, pero se filtra igualmente: solo pasan caracteres
// de una IPv4 o IPv6. Así nadie puede colar "/" o "%" (que las versiones nuevas
// de @upstash/ratelimit rechazan con error, y algunos límites dejan pasar si fallan).
export function ipDe(h: Headers) {
  const bruta = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "";
  return /^[0-9a-fA-F:.]{2,45}$/.test(bruta) ? bruta : "anon";
}
