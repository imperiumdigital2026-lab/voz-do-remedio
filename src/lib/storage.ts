import { supabaseAdmin } from "@/lib/supabase";

export async function enviarFoto(file: File, pasta: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("O arquivo precisa ser uma imagem");
  if (file.size > 5 * 1024 * 1024) throw new Error("Imagem maior que 5 MB");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const caminho = `${pasta}/${crypto.randomUUID()}.${ext}`;
  const sb = supabaseAdmin();
  const { error } = await sb.storage
    .from("fotos")
    .upload(caminho, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });
  if (error) throw new Error("Falha ao salvar a foto");
  return sb.storage.from("fotos").getPublicUrl(caminho).data.publicUrl;
}
