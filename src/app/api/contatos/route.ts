import { familiaAutenticada, naoAutorizado } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { erro, wa } from "@/lib/dados";
import { texto } from "@/lib/form";
import { enviarFoto } from "@/lib/storage";
import { NextResponse } from "next/server";

export async function GET() {
  const { data, error } = await supabaseAdmin()
    .from("contatos_familia")
    .select("id, nome, parentesco, whatsapp, foto_url")
    .order("created_at");
  if (error) return erro("Falha ao carregar contatos", 500);
  // Link montado no servidor; o número não aparece como texto na tela do idoso.
  return NextResponse.json({
    contatos: (data ?? []).map((c) => ({
      id: c.id,
      nome: c.nome,
      parentesco: c.parentesco,
      foto_url: c.foto_url,
      link: wa(c.whatsapp),
    })),
  });
}

export async function POST(req: Request) {
  if (!familiaAutenticada(req)) return naoAutorizado();
  const form = await req.formData().catch(() => null);
  if (!form) return erro("Formulário inválido");
  const nome = texto(form.get("nome"), 60);
  const parentesco = texto(form.get("parentesco"), 40);
  const whatsapp = texto(form.get("whatsapp"), 25);
  const foto = form.get("foto");
  if (!nome) return erro("Informe o nome");
  if (wa(whatsapp) === "https://wa.me/") return erro("Informe o WhatsApp com DDD");
  if (!(foto instanceof File) || foto.size === 0) return erro("A foto do rosto é obrigatória");
  let fotoUrl: string;
  try {
    fotoUrl = await enviarFoto(foto, "contatos");
  } catch (e) {
    return erro(e instanceof Error ? e.message : "Falha no envio da foto");
  }
  const { error } = await supabaseAdmin()
    .from("contatos_familia")
    .insert({ nome, parentesco, whatsapp, foto_url: fotoUrl });
  if (error) return erro("Não foi possível salvar o contato", 500);
  return NextResponse.json({ ok: true }, { status: 201 });
}
