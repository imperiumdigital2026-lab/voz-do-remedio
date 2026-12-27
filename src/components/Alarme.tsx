"use client";

import { useEffect } from "react";
import { falar } from "@/lib/voz";
import { diaHoje, horaAgora } from "@/lib/tempo";

type RemedioAlarme = { id: string; nome: string; horarios: string[] };

export default function Alarme() {
  useEffect(() => {
    let lista: RemedioAlarme[] = [];

    async function carregar() {
      try {
        const r = await fetch("/api/remedios", { cache: "no-store" });
        const j = await r.json();
        lista = j.remedios ?? [];
      } catch {
        // sem conexão: tenta de novo no próximo ciclo
      }
    }

    function checar() {
      const agora = new Date();
      const hora = horaAgora(agora);
      const dia = diaHoje(agora);
      for (const rem of lista) {
        if (!rem.horarios.includes(hora)) continue;
        const chave = `alarme:${rem.id}:${dia}:${hora}`;
        if (localStorage.getItem(chave)) continue;
        localStorage.setItem(chave, "1");
        falar(`Olha a hora do remédio ${rem.nome}. Pegue esta caixa da foto. Quando tomar, aperte o botão verde.`);
      }
    }

    carregar();
    checar();
    const t1 = setInterval(checar, 30_000);
    const t2 = setInterval(carregar, 5 * 60_000);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, []);

  return null;
}
