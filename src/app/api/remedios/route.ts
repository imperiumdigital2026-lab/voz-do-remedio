import { familiaAutenticada, naoAutorizado } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { erro } from "@/lib/dados";
import { texto } from "@/lib/form";
import { enviarFoto } from "@/lib/storage";
import { normalizarHorarios } from "@/lib/tempo";
import { NextResponse } from "next/server";

export async function GET() {
  const { data, error } = await supabaseAdmin()
    .from("remedios_idoso")
    .select("id, nome, para_que_serve, dose, vezes_dia, horarios, foto_url, estoque, ativo")
    .eq("ativo", true)
    .order("created_at");
  if (error) return erro("Falha ao carregar remédios", 500);
  return NextResponse.json({ remedios: data ?? [] });
}

export async function POST(req: Request) {
  if (!familiaAutenticada(req)) return naoAutorizado();
  const form = await req.formData().catch(() => null);
  if (!form) return erro("Formulário inválido");

  const nome = texto(form.get("nome"), 80);
  const paraQueServe = texto(form.get("para_que_serve"), 80);
  const dose = texto(form.get("dose"), 60);
  const vezes = Number(form.get("vezes_dia"));
  const horarios = normalizarHorarios(texto(form.get("horarios"), 120));
  const estoque = Math.min(Math.max(Number(form.get("estoque") ?? 0), 0), 999);
  const foto = form.get("foto");

  if (!nome || !dose) return erro("Informe o nome do remédio e a dose");
  if (!horarios) return erro("Horários inválidos. Exemplo: 08:00, 20:00");
  if (!Number.isInteger(vezes) || vezes < 1 || vezes > 12) return erro("Informe quantas vezes ao dia");
  if (!(foto instanceof File) || foto.size === 0) return erro("A foto da caixa é obrigatória");

  let fotoUrl: string;
  try {
    fotoUrl = await enviarFoto(foto, "remedios");
  } catch (e) {
    return erro(e instanceof Error ? e.message : "Falha no envio da foto", 400);
  }

  const { data, error } = await supabaseAdmin()
    .from("remedios_idoso")
    .insert({ nome, para_que_serve: paraQueServe, dose, vezes_dia: vezes, horarios, foto_url: fotoUrl, estoque })
    .select("id")
    .single();
  if (error) return erro("Não foi possível salvar o remédio", 500);
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
