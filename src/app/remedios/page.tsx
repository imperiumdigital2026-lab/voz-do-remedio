"use client";

import { useEffect, useState } from "react";
import { falar } from "@/lib/voz";

type Remedio = {
  id: string;
  nome: string;
  para_que_serve: string | null;
  dose: string;
  horarios: string[];
  foto_url: string;
};

export default function RemediosPage() {
  const [lista, setLista] = useState<Remedio[]>([]);
  const [tela, setTela] = useState<"normal" | "ok" | "duplicado">("normal");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    fetch("/api/remedios", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setLista(j.remedios ?? []))
      .catch(() => setMensagem("Não consegui carregar os remédios."));
  }, []);

  function ouvir(r: Remedio) {
    falar(
      `Este é o remédio ${r.nome}. ${r.para_que_serve ? `Serve para ${r.para_que_serve}. ` : ""}` +
        `Tome ${r.dose}. Horário: ${r.horarios.join(" e ")}.`,
    );
  }

  async function jaTomei(r: Remedio) {
    const res = await fetch("/api/tomar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remedio_id: r.id }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 409) {
      setTela("duplicado");
      const frase = `PARE! Você já tomou este remédio hoje às ${j.hora}. Não tome de novo!`;
      setMensagem(frase);
      falar(frase);
      return;
    }
    if (!res.ok) {
      setMensagem(j.erro ?? "Não foi possível registrar agora.");
      return;
    }
    setTela("ok");
    setMensagem("Muito bem! Anotei que você tomou o remédio.");
    falar("Muito bem! Anotei que você tomou o remédio.");
  }

  const fundo = tela === "ok" ? "bg-green-500" : tela === "duplicado" ? "bg-red-600" : "bg-[#fffbeb]";

  return (
    <main className={`min-h-screen p-5 ${fundo}`}>
      <a href="/" className="block text-center text-3xl font-bold underline">🏠 Início</a>
      {tela !== "normal" && (
        <p className="my-6 rounded-3xl bg-white p-6 text-center text-4xl font-extrabold text-black">
          {tela === "ok" ? "✅" : "✋🛑"} {mensagem}
        </p>
      )}
      {tela === "normal" && mensagem && <p className="my-4 text-center text-3xl">{mensagem}</p>}
      <div className="mt-4 flex flex-col gap-8">
        {lista.map((r) => (
          <div key={r.id} className="rounded-3xl bg-white p-4 shadow-lg">
            <button onClick={() => ouvir(r)} className="block w-full">
              <img src={r.foto_url} alt={`Caixa de ${r.nome}`} className="mx-auto max-h-80 w-full rounded-2xl object-contain" />
              <span className="mt-3 block text-center text-4xl font-extrabold">🔊 {r.nome}</span>
            </button>
            <button
              onClick={() => jaTomei(r)}
              className="mt-4 min-h-[100px] w-full rounded-3xl bg-green-700 px-4 text-3xl font-extrabold text-white"
            >
              ✅ JÁ TOMEI ESTE REMÉDIO
            </button>
          </div>
        ))}
        {lista.length === 0 && !mensagem && (
          <p className="text-center text-3xl">Nenhum remédio cadastrado ainda.</p>
        )}
      </div>
    </main>
  );
}
