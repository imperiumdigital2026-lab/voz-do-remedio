import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const NOME_COOKIE = "vdr_familia";
export const DURACAO_MS = 12 * 3600 * 1000;

function segredo(): string {
  const s = process.env.FAMILIA_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("FAMILIA_SESSION_SECRET ausente ou com menos de 32 caracteres");
  return s;
}

export function gerarHashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

export function conferirPin(pin: string, armazenado: string): boolean {
  const [salt, hex] = armazenado.split(":");
  if (!salt || !hex) return false;
  const ref = Buffer.from(hex, "hex");
  const calc = scryptSync(pin, salt, 32);
  return ref.length === calc.length && timingSafeEqual(ref, calc);
}

function assinar(exp: string): string {
  return createHmac("sha256", segredo()).update(exp).digest("hex");
}

export function criarToken(): string {
  const exp = String(Date.now() + DURACAO_MS);
  return `${exp}.${assinar(exp)}`;
}

export function tokenValido(token?: string): boolean {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(assinar(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function familiaAutenticada(req: Request): boolean {
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(/(?:^|;\s*)vdr_familia=([^;]+)/);
  return tokenValido(m?.[1]);
}

export function naoAutorizado(): NextResponse {
  return NextResponse.json({ erro: "Acesso restrito à Área da Família" }, { status: 401 });
}

const hits = new Map<string, number[]>();
export function dentroDoLimite(chave: string, max: number, janelaMs: number): boolean {
  const agora = Date.now();
  const recentes = (hits.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (recentes.length >= max) {
    hits.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  hits.set(chave, recentes);
  return true;
}

export function ipDoRequest(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
