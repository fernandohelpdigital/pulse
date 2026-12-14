export function parseDateParts(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function formatDateStrUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, delta: number): string {
  const dt = parseDateParts(dateStr);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatDateStrUtc(dt);
}

export function getWeekDays(anchorDateStr: string): string[] {
  const dt = parseDateParts(anchorDateStr);
  const dow = dt.getUTCDay(); // 0=Dom..6=Sab
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = addDays(anchorDateStr, mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i)); // Seg a Dom
}

export const MONTH_LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Grade do mês: 6 semanas de segunda a domingo, começando na semana do dia 1. */
export function getMonthGrid(anchorDateStr: string): string[] {
  const first = `${anchorDateStr.slice(0, 7)}-01`;
  const dt = parseDateParts(first);
  const dow = dt.getUTCDay();
  const start = addDays(first, dow === 0 ? -6 : 1 - dow);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function addMonths(dateStr: string, delta: number): string {
  const [y, m] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return formatDateStrUtc(d);
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = String(timeStr || "08:00")
    .slice(0, 5)
    .split(":")
    .map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

/** A grade inclui o expediente habitual e todos os horários recebidos, inclusive encaixes. */
export function agendaHours(items: ReadonlyArray<{ time: string; durationMin: number }>) {
  let first = 7;
  let end = 21;
  for (const item of items) {
    const start = parseTimeToMinutes(item.time);
    first = Math.min(first, Math.floor(start / 60));
    end = Math.max(end, Math.ceil((start + Math.max(30, item.durationMin)) / 60));
  }
  return Array.from({ length: Math.min(24, end) - first }, (_, i) => first + i);
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

/** A pesquisa é local. Só uma consulta numérica é comparada ao telefone sem máscara. */
export function agendaMatcher(query: string) {
  const text = normalize(query);
  const digits = /^[+()\d .-]+$/.test(text) ? text.replace(/\D/g, "") : "";
  return (fields: Array<string | null | undefined>, phone?: string | null) =>
    !text || Boolean(digits && phone?.replace(/\D/g, "").includes(digits)) ||
    normalize(fields.filter(Boolean).join(" ")).includes(text);
}
