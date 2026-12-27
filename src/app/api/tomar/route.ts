import { dentroDoLimite, ipDoRequest } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { erro } from "@/lib/dados";
import { UUID } from "@/lib/form";
import { horaAgora } from "@/lib/tempo";
import { NextResponse } from "next/server";

// Trava anti-duplicidade: recusa nova dose dentro do intervalo mínimo cadastrado pela família.
export async function POST(req: Request) {
  if (!dentroDoLimite(`tomar:${ipDoRequest(req)}`, 30, 60 * 60_000)) return erro("Muitas tentativas", 429);
  const body = await req.json().catch(() => null);
  const remedioId = typeof body?.remedio_id === "string" ? body.remedio_id : "";
  if (!UUID.test(remedioId)) return erro("Remédio inválido");

  const sb = supabaseAdmin();
  const { data: rem } = await sb
    .from("remedios_idoso")
    .select("id, nome, estoque, intervalo_minimo_horas")
    .eq("id", remedioId)
    .eq("ativo", true)
    .maybeSingle();
  if (!rem) return erro("Remédio não encontrado", 404);

  const { data: ultimo } = await sb
    .from("registros_uso")
    .select("tomado_em")
    .eq("remedio_id", rem.id)
    .order("tomado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  const agora = new Date();
  const limiteMs = (rem.intervalo_minimo_horas ?? 8) * 3600_000;
  if (ultimo && agora.getTime() - new Date(ultimo.tomado_em).getTime() < limiteMs) {
    const hora = horaAgora(new Date(ultimo.tomado_em));
    await sb.from("alertas_familia").insert({
      tipo: "duplicidade",
      mensagem: `Tentativa de repetir ${rem.nome} (já tomado às ${hora}).`,
    });
    return NextResponse.json({ erro: "duplicidade", hora }, { status: 409 });
  }

  const { error } = await sb.from("registros_uso").insert({ remedio_id: rem.id });
  if (error) return erro("Não foi possível registrar", 500);

  const novoEstoque = Math.max((rem.estoque ?? 0) - 1, 0);
  await sb.from("remedios_idoso").update({ estoque: novoEstoque }).eq("id", rem.id);
  if (novoEstoque <= 5) {
    await sb.from("alertas_familia").insert({
      tipo: "estoque_baixo",
      mensagem: `Restam ${novoEstoque} unidades de ${rem.nome}.`,
    });
  }
  return NextResponse.json({ ok: true, estoque: novoEstoque });
}
