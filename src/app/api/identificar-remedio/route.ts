import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { imageBase64 } = await req.json();
    if (!imageBase64) {
      return NextResponse.json({ encontrado: false, textoParaFalar: "Não recebi a foto. Por favor, tente novamente." }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json({
        encontrado: false,
        nome: "Chave de IA não configurada",
        paraQueServe: "Peça para a família configurar a GEMINI_API_KEY na Vercel.",
        comoTomar: "",
        textoParaFalar: "O leitor de câmera ainda precisa da chave de inteligência artificial configurada na Vercel."
      });
    }

    let remediosFamilia: any[] = [];
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (sbUrl && sbKey) {
      const sb = createClient(sbUrl, sbKey);
      for (const tbl of ["medications", "remedios", "medicamentos"]) {
        const { data, error } = await sb.from(tbl).select("*").limit(50);
        if (!error && data && data.length > 0) {
          remediosFamilia = data;
          break;
        }
      }
    }

    const base64Clean = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    const prompt = `Você é um assistente de voz gentil e claro para idosos e pessoas com baixa visão no Brasil.
Analise a foto da caixa/cartela de remédio.
Lista de remédios já cadastrados pela família no sistema: ${JSON.stringify(remediosFamilia)}

REGRAS:
1. Leia o nome do medicamento e dosagem na embalagem.
2. Verifique se ele bate com algum remédio da lista cadastrada pela família acima.
3. Se estiver na lista da família, priorize 100% o nome, para que serve e como/quando tomar que a família cadastrou.
4. Se NÃO estiver na lista da família, mas o nome estiver legível na caixa, diga qual é o remédio, explique de forma bem simples e curta para que ele geralmente serve, e lembre de confirmar com a família ou médico antes de tomar.
5. Se a foto estiver borrada, escura ou sem remédio visível, peça com carinho para aproximar a caixa e tentar de novo.

Responda APENAS um JSON válido neste formato exato (sem markdown):
{
  "encontrado": true,
  "cadastradoPelaFamilia": false,
  "nome": "Nome do Remédio",
  "paraQueServe": "Explicação simples em 1 frase curta",
  "comoTomar": "Horário ou instrução se houver, ou vazio",
  "textoParaFalar": "Frase completa, natural e acolhedora em português para ser lida em voz alta para o idoso."
}`;

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: "image/jpeg", data: base64Clean } }
          ]
        }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());
    return NextResponse.json(parsed);
  } catch (e) {
    return NextResponse.json({
      encontrado: false,
      nome: "Não consegui ler agora",
      paraQueServe: "Tente aproximar a caixa do remédio com boa luz.",
      comoTomar: "",
      textoParaFalar: "Não consegui ler o remédio agora. Por favor, aproxime mais a caixa e toque no botão novamente."
    });
  }
}
