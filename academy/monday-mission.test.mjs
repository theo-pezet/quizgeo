// The Monday report: the export read line by line without the spreadsheet, the
// right formulas, the usual slips, and every figure of the texts.
import test from "node:test";
import assert from "node:assert/strict";
import { EXPORT, MISSIONS, SOLUTIONS, STEPS } from "./content/mission-monday.mjs";
import { CHAPTERS, GENERATORS, lessonById } from "./content/index.mjs";
import { itemsFor } from "./review.mjs";
import { skills } from "./skills.mjs";
import { searchAcademy, searchEntry } from "./search.mjs";
import { gradeSheet } from "./sheet/grade.mjs";
import { shiftFormula } from "./sheet/formula.mjs";
import { dateText } from "./sheet/dates.mjs";

const made = (id) => STEPS[`mission.monday.${id}@1`]();
const wants = (id) => Object.fromEntries(made(id).fields.map((f) => [f.key, f.options && f.type === "formula" ? f.options[0] : f.expected]));

// The clean list, made by hand from the cells that the learner sees.
const cells = made("clean").sheet.cells, seen = new Set(), kept = [];
for (let r = 2; r <= 17; r++) {
  const order = cells["A" + r], again = seen.has(order);
  seen.add(order);
  if (cells["D" + r] === "paid" && !again) kept.push({ day: dateText(cells["B" + r]), channel: cells["C" + r].trim().toLowerCase(), amount: cells["E" + r] });
}
const add = (rows) => rows.reduce((s, x) => s + x.amount, 0);
const first = kept.filter((x) => x.day >= "2026-04-27" && x.day <= "2026-05-03"), second = kept.filter((x) => x.day >= "2026-05-04" && x.day <= "2026-05-10");

test("the export holds each trap of the story", () => {
  assert.equal(EXPORT.length, 16);
  assert.deepEqual([add(first), add(second), first.length, second.length, kept.length], [610, 800, 6, 6, 13]);
  // What the dashboard adds up.
  const all = (from, to) => EXPORT.filter((x) => dateText(x.day) >= from && dateText(x.day) <= to).reduce((s, x) => s + x.amount, 0);
  assert.deepEqual([all("2026-04-27", "2026-05-03"), all("2026-05-04", "2026-05-11")], [680, 1405]);
  assert.equal(Math.round((1405 / 680 - 1) * 100), 107);
});

test("the three sheets ask for the right figures", () => {
  const { J2, J3, J4, ...clean } = wants("clean");
  assert.deepEqual([J2, J3, J4], [2085, 1485, 600]);
  assert.equal(Object.keys(clean).length, 32);
  assert.deepEqual([clean.G8, clean.G11, clean.G12, clean.G14, clean.F9, clean.F4], [0, 400, 0, 0, "search", "social"]);
  const weeks = wants("weeks");
  assert.deepEqual([dateText(weeks.E3), dateText(weeks.E4), weeks.F2, weeks.F3, weeks.G2, weeks.G3, weeks.H2, weeks.H3, weeks.F6, weeks.F7], ["2026-05-04", "2026-05-11", 610, 800, 6, 6, 101.67, 133.33, 31.15, 75]);
  const channels = wants("channels"), by = (rows, c) => add(rows.filter((x) => x.channel === c));
  ["search", "email", "social"].forEach((c, i) => assert.deepEqual([channels["G" + (i + 2)], channels["H" + (i + 2)]], [by(first, c), by(second, c)], c));
  assert.deepEqual([channels.G5, channels.H5, channels.I5, dateText(channels.D2), dateText(channels.D14)], [610, 800, 190, "2026-04-27", "2026-05-11"]);
});

const graded = (id, cell, last, formula) => {
  const ex = made(id), answers = { ...SOLUTIONS[id] }, line = (key) => Number(key.slice(1)), mine = (key) => key[0] === cell[0] && line(key) >= line(cell) && line(key) <= last;
  for (const f of ex.fields) if (mine(f.key)) answers[f.key] = shiftFormula(formula, line(f.key) - line(cell), 0, "dates");
  return gradeSheet(ex.sheet, ex.fields, answers).items.filter((i) => mine(i.key));
};

test("the solutions pass, and other right ways too", () => {
  for (const id of ["clean", "weeks", "channels"]) {
    const ex = made(id);
    assert.equal(ex.sheet.variants.length, 9);
    assert.ok(gradeSheet(ex.sheet, ex.fields, SOLUTIONS[id]).items.every((i) => i.status === "correct"), id);
  }
  for (const way of [
    ["clean", "G2", 17, '=IF(D2="refunded",0,IF(COUNTIF($A$2:A2,A2)>1,0,E2))'], ["clean", "G2", 17, '=IF(AND(D2="paid",COUNTIF($A$2:A2,A2)=1),E2,0)'],
    ["weeks", "G2", 3, '=COUNTIFS($B$2:$B$14,">="&E2,$B$2:$B$14,"<="&E2+6)'], ["weeks", "H2", 3, '=AVERAGEIFS($C$2:$C$14,$B$2:$B$14,">="&E2,$B$2:$B$14,"<"&E3)'],
    ["channels", "D2", 14, "=A2-WEEKDAY(A2,3)"],
  ]) assert.ok(graded(...way).every((i) => i.status === "correct"), way[3]);
});

test("the usual slips fail, and each one is named", () => {
  for (const [id, cell, last, formula, said] of [
    ["clean", "G2", 17, '=IF(D2="paid",E2,0)', /twice counts twice/], ["clean", "G2", 17, "=IF(COUNTIF($A$2:A2,A2)=1,E2,0)", /Column D is not used.*"paid"/],
    ["clean", "G2", 17, '=IF(D2="paid",IF(COUNTIF($A$2:$A$17,A2)=1,E2,0),0)', /Stop at this line: \$A\$2:A2/], ["clean", "F2", 17, "=LOWER(C2)", /TRIM/], ["clean", "F2", 17, "=TRIM(C2)", /LOWER/],
    ["weeks", "F2", 3, '=SUMIF($B$2:$B$14,">="&E2,$C$2:$C$14)', /must also stop.*"<"&E3/], ["weeks", "F2", 3, '=SUMIFS($C$2:$C$14,$B$2:$B$14,">="&E2,$B$2:$B$14,"<="&E3)', /Write < and not <=/],
    ["weeks", "F6", 6, "=(F2/F3-1)*100", /Upside down: divide F3 by F2/], ["weeks", "F6", 6, "=F3/F2-1", /multiply by 100/],
    ["channels", "D2", 14, "=WEEKDAY(A2,2)", /number from 1 to 7/], ["channels", "D2", 14, "=A2-WEEKDAY(A2)+1", /starts on Sunday/], ["channels", "G2", 4, "=SUMIF($B$2:$B$14,$F2,$C$2:$C$14)", /G1 is not used/],
  ]) {
    const missed = graded(id, cell, last, formula).filter((i) => i.status !== "correct");
    assert.ok(missed.length, formula);
    assert.match(missed[0].message ?? "", said, formula);
  }
});

test("reading the week, and the model answer", () => {
  const { choice, ...rest } = wants("read");
  assert.deepEqual(rest, { small: 800 - 400, change: Number(((400 / 610 - 1) * 100).toFixed(2)), share: 50 });
  assert.match(made("read").fields.at(-1).options[choice], /One order made the week/);
  const { modelAnswer, limit } = MISSIONS[0].recommendation, advice = modelAnswer.join(" ");
  for (const figure of ["€800", "€610", "31% more", "€1,405", "€400", "34% below", "4 to 10 May"]) assert.ok(advice.includes(figure), figure);
  assert.ok(advice.split(/\s+/).length <= limit, advice.split(/\s+/).length);
  assert.ok(MISSIONS[0].brief[0].includes("+107%"));
  for (const [id, make] of Object.entries(STEPS)) assert.doesNotMatch(JSON.stringify(make()), /undefined|NaN/, id);
});

test("it is a normal Finance mission, found by the words people use", () => {
  const m = lessonById["mission.monday"];
  assert.ok(CHAPTERS.find((c) => c.id === "business").missions.includes(m.id));
  for (const id of m.prerequisites) assert.ok(lessonById[id], id);
  for (const e of m.exercises) {
    const g = GENERATORS[`${e.generator.id}@${e.generator.version}`](1);
    assert.deepEqual(Object.keys(e.skillOf).sort(), g.fields.map((f) => f.key).sort());
    assert.equal(g.hints.length, 3);
    for (const id of Object.values(e.skillOf)) assert.ok(skills[id] && itemsFor(id).every((i) => i.lessonId !== m.id), id);
  }
  const entry = searchEntry({ kind: "mission", title: m.title, subtitle: m.summary, keywords: m.keywords, category: "Mission" });
  for (const typed of ["dashboard", "duplicates", "refunds", "excel", "weekly report"]) assert.equal(searchAcademy([entry], typed).results.length, 1, typed);
});
