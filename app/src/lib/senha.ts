// Senha do policial (ativada pelo convite). Guarda só o hash, nunca a senha.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashSenha(senha: string): string {
  const sal = randomBytes(8).toString("hex");
  return `${sal}:${scryptSync(senha, sal, 32).toString("hex")}`;
}

export function conferirSenha(senha: string, hash: string): boolean {
  const [sal, h] = hash.split(":");
  if (!sal || !h) return false;
  const calc = scryptSync(senha, sal, 32);
  const esperado = Buffer.from(h, "hex");
  return calc.length === esperado.length && timingSafeEqual(calc, esperado);
}
