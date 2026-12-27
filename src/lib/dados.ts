import { NextResponse } from "next/server";

export function erro(msg: string, status = 400): NextResponse {
  return NextResponse.json({ erro: msg }, { status });
}

export function wa(numero: string, texto?: string): string {
  const digitos = numero.replace(/\D/g, "");
  const base = `https://wa.me/${digitos}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}
