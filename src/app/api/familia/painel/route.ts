import { NextResponse } from "next/server";
import { familiaAutenticada, naoAutorizado } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { diaHoje, horaAgora, inicioDoDia } from "@/lib/tempo";

export async function GET(req: Request) {
  if (!familiaAutenticada(req)) return naoAutorizado();
  const sb = supabaseAdmin();
  const hoje = diaHoje();
  const [cfg, rem, cont, regs, alertas] = await Promise.all([
    sb.from("config_familia").select("nome_idoso, whatsapp_familiar").eq("id", 1).maybeSingle(),
    sb.from("remedios_idoso").select("*").order("created_at"),
    sb.from("contatos_familia").select("*").order("created_at"),
    sb
      .from("registros_uso")
      .select("id, tomado_em, remedio_id, remedios_idoso(nome)")
      .gte("tomado_em", inicioDoDia(hoje).toISOString())
      .order("tomado_em", { ascending: false })
      .limit(100),
    sb.from("alertas_familia").select("*").order("criado_em", { ascending: false }).limit(30),
  ]);

  // Pendentes: horário já passou há 30 min e não há registro hoje do remédio após esse horário.
  const agora = horaAgora();
  const pendentes: { remedio: string; horario: string }[] = [];
  for (const r of rem.data ?? []) {
    if (!r.ativo) continue;
    for (const h of (r.horarios as string[]) ?? []) {
      if (minutos(agora) < minutos(h) + 30) continue;
      const tomou = (regs.data ?? []).some(
        (g) => g.remedio_id === r.id && minutos(horaAgora(new Date(g.tomado_em))) >= minutos(h) - 60,
      );
      if (!tomou) pendentes.push({ remedio: r.nome, horario: h });
    }
  }

  return NextResponse.json({
    config: cfg.data,
    remedios: rem.data ?? [],
    contatos: cont.data ?? [],
    registros: regs.data ?? [],
    alertas: alertas.data ?? [],
    pendentes,
  });
}

function minutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}
