"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Painel = {
  config: { nome_idoso: string; whatsapp_familiar: string } | null;
  remedios: { id: string; nome: string; dose: string; horarios: string[]; estoque: number }[];
  contatos: { id: string; nome: string; parentesco: string | null }[];
  registros: { id: string; tomado_em: string; remedios_idoso: { nome: string } | null }[];
  alertas: { id: string; tipo: string; mensagem: string; criado_em: string }[];
  pendentes: { remedio: string; horario: string }[];
};

const campo = "mt-1 w-full rounded-xl border-2 border-gray-700 p-3 text-xl";
const botao = "min-h-[60px] w-full rounded-2xl bg-gray-900 px-4 text-xl font-bold text-white";

export default function FamiliaPage() {
  const [logado, setLogado] = useState<boolean | null>(null);
  const [configurada, setConfigurada] = useState(true);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [msg, setMsg] = useState("");

  const carregar = useCallback(async () => {
    const r = await fetch("/api/familia/painel", { cache: "no-store" });
    if (r.status === 401) return setLogado(false);
    setPainel(await r.json());
    setLogado(true);
  }, []);

  useEffect(() => {
    fetch("/api/familia/entrar", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setConfigurada(j.configurada))
      .catch(() => setConfigurada(true));
    carregar();
  }, [carregar]);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/familia/entrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(f.entries())),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.erro ?? "Não foi possível entrar");
    setMsg("");
    carregar();
  }

  async function sair() {
    await fetch("/api/familia/sair", { method: "POST" });
    setLogado(false);
  }

  async function salvarRemedio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const r = await fetch("/api/remedios", { method: "POST", body: new FormData(form) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Remédio salvo." : j.erro ?? "Erro ao salvar remédio");
    if (r.ok) form.reset();
    carregar();
  }

  async function salvarContato(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const r = await fetch("/api/contatos", { method: "POST", body: new FormData(form) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Familiar salvo." : j.erro ?? "Erro ao salvar familiar");
    if (r.ok) form.reset();
    carregar();
  }

  async function remover(url: string) {
    await fetch(url, { method: "DELETE" });
    carregar();
  }

  if (logado === null) return <main className="p-6">Carregando…</main>;

  if (!logado) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="mb-6 text-3xl font-extrabold">Área da Família</h1>
        <form onSubmit={entrar} className="space-y-4">
          {!configurada && (
            <>
              <label className="block text-lg">Nome do idoso<input name="nome_idoso" required className={campo} /></label>
              <label className="block text-lg">WhatsApp da família (com DDD)<input name="whatsapp_familiar" required className={campo} /></label>
            </>
          )}
          <label className="block text-lg">PIN de 4 números<input name="pin" inputMode="numeric" pattern="\d{4}" maxLength={4} required className={campo} /></label>
          <button className={botao}>{configurada ? "Entrar" : "Criar PIN e entrar"}</button>
        </form>
        {msg && <p className="mt-4 text-lg text-red-700">{msg}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-10 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Área da Família</h1>
        <button onClick={sair} className="text-lg underline">Sair</button>
      </div>
      {msg && <p className="rounded-xl bg-white p-3 text-lg">{msg}</p>}

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Alertas e pendências</h2>
        {painel?.pendentes.map((p, i) => (
          <p key={i} className="rounded-xl bg-red-100 p-3 text-lg">⚠️ {p.remedio} das {p.horario} ainda não confirmado.</p>
        ))}
        {painel?.alertas.map((a) => (
          <p key={a.id} className="rounded-xl bg-white p-3 text-lg">{a.mensagem}</p>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Cadastrar remédio</h2>
        <form onSubmit={salvarRemedio} className="space-y-3">
          <label className="block text-lg">Foto da caixa<input name="foto" type="file" accept="image/*" capture="environment" required className={campo} /></label>
          <label className="block text-lg">Nome<input name="nome" required maxLength={80} className={campo} /></label>
          <label className="block text-lg">Para que serve<input name="para_que_serve" maxLength={80} className={campo} /></label>
          <label className="block text-lg">Dose exata (ex: 1 comprimido)<input name="dose" required maxLength={60} className={campo} /></label>
          <label className="block text-lg">Vezes ao dia<input name="vezes_dia" type="number" min={1} max={12} required className={campo} /></label>
          <label className="block text-lg">Horários (ex: 08:00, 20:00)<input name="horarios" required className={campo} /></label>
          <label className="block text-lg">Unidades em estoque<input name="estoque" type="number" min={0} className={campo} /></label>
          <button className={botao}>Salvar remédio</button>
        </form>
        <ul className="space-y-2">
          {painel?.remedios.map((r) => (
            <li key={r.id} className="flex items-center justify-between rounded-xl bg-white p-3 text-lg">
              <span>{r.nome} — {r.dose} — {r.horarios.join(", ")} — estoque {r.estoque}</span>
              <button onClick={() => remover(`/api/remedios/${r.id}`)} className="underline">remover</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Cadastrar familiar</h2>
        <form onSubmit={salvarContato} className="space-y-3">
          <label className="block text-lg">Foto do rosto<input name="foto" type="file" accept="image/*" required className={campo} /></label>
          <label className="block text-lg">Nome<input name="nome" required maxLength={60} className={campo} /></label>
          <label className="block text-lg">Parentesco (ex: Filha)<input name="parentesco" maxLength={40} className={campo} /></label>
          <label className="block text-lg">WhatsApp com DDD<input name="whatsapp" required maxLength={25} className={campo} /></label>
          <button className={botao}>Salvar familiar</button>
        </form>
        <ul className="space-y-2">
          {painel?.contatos.map((c) => (
            <li key={c.id} className="flex items-center justify-between rounded-xl bg-white p-3 text-lg">
              <span>{c.nome} {c.parentesco ? `(${c.parentesco})` : ""}</span>
              <button onClick={() => remover(`/api/contatos/${c.id}`)} className="underline">remover</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Confirmações de hoje</h2>
        <ul className="space-y-2">
          {painel?.registros.map((g) => (
            <li key={g.id} className="rounded-xl bg-white p-3 text-lg">
              ✅ {g.remedios_idoso?.nome ?? "Remédio"} — {new Date(g.tomado_em).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}
            </li>
          ))}
          {painel && painel.registros.length === 0 && <li className="text-lg">Nenhuma confirmação hoje.</li>}
        </ul>
      </section>
    </main>
  );
}
