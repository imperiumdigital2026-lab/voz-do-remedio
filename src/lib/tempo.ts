// Brasil não usa horário de verão desde 2019: o fuso fixo America/Sao_Paulo (-03:00) é suficiente.
const FUSO = "America/Sao_Paulo";

export function diaHoje(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(agora);
}

export function horaAgora(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: FUSO,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(agora);
}

export function inicioDoDia(dia: string): Date {
  return new Date(`${dia}T00:00:00-03:00`);
}

// Aceita "8", "08:00", "8h30", "20h" separados por vírgula. Retorna "HH:MM" ordenados ou null.
export function normalizarHorarios(texto: string): string[] | null {
  const partes = texto.split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
  if (partes.length === 0 || partes.length > 12) return null;
  const out = new Set<string>();
  for (const p of partes) {
    const m = p.toLowerCase().match(/^(\d{1,2})(?:[:h](\d{2}))?$/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2] ?? "0");
    if (h > 23 || min > 59) return null;
    out.add(`${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`);
  }
  return [...out].sort();
}
