import { NextResponse } from "next/server";
import { conferirPin, criarToken, dentroDoLimite, gerarHashPin, ipDoRequest, NOME_COOKIE, DURACAO_MS } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { erro, wa } from "@/lib/dados";
import { texto } from "@/lib/form";

// Primeiro acesso: se não existe configuração, o PIN enviado vira o PIN da Área da Família.
export async function POST(req: Request) {
  if (!dentroDoLimite(`entrar:${ipDoRequest(req)}`, 5, 15 * 60_000)) {
    return erro("Muitas tentativas. Aguarde 15 minutos.", 429);
  }
  const body = await req.json().catch(() => null);
  const pin = texto(body?.pin ?? null, 4);
  if (!/^\d{4}$/.test(pin)) return erro("O PIN precisa ter 4 números");

  const sb = supabaseAdmin();
  const { data: cfg } = await sb.from("config_familia").select("*").eq("id", 1).maybeSingle();

  if (!cfg) {
    const nome = texto(body?.nome_idoso ?? null, 80);
    const whats = texto(body?.whatsapp_familiar ?? null, 25);
    if (!nome || wa(whats) === "https://wa.me/") return erro("Informe o nome do idoso e o WhatsApp da família");
    const { error } = await sb.from("config_familia").insert({
      id: 1,
      nome_idoso: nome,
      whatsapp_familiar: whats,
      pin_hash: gerarHashPin(pin),
    });
    if (error) return erro("Não foi possível criar a configuração", 500);
  } else if (!conferirPin(pin, cfg.pin_hash)) {
    return erro("PIN incorreto", 401);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(NOME_COOKIE, criarToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
    path: "/",
    maxAge: DURACAO_MS / 1000,
  });
  return res;
}

export async function GET() {
  const { data } = await supabaseAdmin().from("config_familia").select("id").eq("id", 1).maybeSingle();
  return NextResponse.json({ configurada: !!data });
}
