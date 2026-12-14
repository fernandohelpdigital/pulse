import assert from "node:assert/strict";
import test from "node:test";
import { addDays, addMonths, agendaHours, agendaMatcher, getMonthGrid, getWeekDays } from "../src/lib/agenda.ts";

test("semana começa na segunda e inclui o domingo selecionado, inclusive na virada do ano", () => {
  const days = getWeekDays("2027-01-03");
  assert.equal(days.length, 7);
  assert.equal(days[0], "2026-12-28");
  assert.equal(days.at(-1), "2027-01-03");
  assert.deepEqual(days, getWeekDays(days[0]));
  assert.equal(addDays(days.at(-1), 1), "2027-01-04");
});

test("mês cobre seis semanas e contempla fevereiro bissexto", () => {
  const grid = getMonthGrid("2024-02-29");
  assert.equal(grid[0], "2024-01-29");
  assert.equal(new Set(grid).size, 42);
  assert.ok(grid.includes("2024-02-29"));
  assert.equal(addMonths("2024-01-31", 1), "2024-02-01");
  assert.equal(addMonths("2027-01-01", -1), "2026-12-01");
});

test("grade mantém expediente sem consultas e acomoda encaixes antes e depois", () => {
  assert.deepEqual(agendaHours([]), Array.from({ length: 14 }, (_, index) => index + 7));
  const hours = agendaHours([{ time: "06:30", durationMin: 45 }, { time: "21:50", durationMin: 35 }]);
  assert.equal(hours[0], 6);
  assert.equal(hours.at(-1), 22);
  assert.equal(agendaHours([{ time: "23:50", durationMin: 50 }]).at(-1), 23);
});

test("busca ignora acentos, caixa, espaços repetidos e máscara do telefone", () => {
  const fields = ["José   Araújo", "Avaliação", null, "07:30"];
  assert.ok(agendaMatcher(" jose ARAUJO ")(fields));
  assert.ok(agendaMatcher("avaliação")(fields));
  assert.ok(agendaMatcher("07:30")(fields));
  assert.ok(agendaMatcher("6200000000")(fields, "(62) 0000-0000"));
  assert.ok(agendaMatcher("(62) 0000-0000")(fields, "6200000000"));
  assert.equal(agendaMatcher("Maria 0000")(fields, "6200000000"), false);
  assert.ok(agendaMatcher("")([], null));
});
