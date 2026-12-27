"use client";

import { useEffect, useState } from "react";

type Contato = { id: string; nome: string; parentesco: string | null; foto_url: string; link: string };

export default function FamiliaresPage() {
  const [contatos, setContatos] = useState<Contato[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    fetch("/api/contatos", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setContatos(j.contatos ?? []))
      .catch(() => setErro("Não consegui carregar os familiares."));
  }, []);

  return (
    <main className="min-h-screen bg-[#fffbeb] p-5">
      <a href="/" className="block text-center text-3xl font-bold underline">🏠 Início</a>
      {erro && <p className="my-4 text-center text-3xl">{erro}</p>}
      <div className="mt-6 grid grid-cols-1 gap-6">
        {contatos.map((c) => (
          <a key={c.id} href={c.link} className="block rounded-3xl bg-blue-700 p-4 text-center text-white shadow-lg">
            <img src={c.foto_url} alt={c.nome} className="mx-auto h-64 w-64 rounded-full object-cover" />
            <span className="mt-3 block text-4xl font-extrabold">{c.nome}</span>
            {c.parentesco && <span className="block text-2xl">{c.parentesco}</span>}
          </a>
        ))}
        {contatos.length === 0 && !erro && (
          <p className="text-center text-3xl">Nenhum familiar cadastrado ainda.</p>
        )}
      </div>
    </main>
  );
}
