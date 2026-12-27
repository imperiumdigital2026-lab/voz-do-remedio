import { familiaAutenticada, naoAutorizado } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { erro } from "@/lib/dados";
import { UUID } from "@/lib/form";
import { NextResponse } from "next/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!familiaAutenticada(req)) return naoAutorizado();
  const { id } = await params;
  if (!UUID.test(id)) return erro("Identificador inválido");
  const { error } = await supabaseAdmin().from("remedios_idoso").update({ ativo: false }).eq("id", id);
  if (error) return erro("Não foi possível remover", 500);
  return NextResponse.json({ ok: true });
}
