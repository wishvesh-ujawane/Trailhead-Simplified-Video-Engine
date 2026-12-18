// Spend ledger and budget guard (docs/AUTOMATION-DESIGN.md §7.11). Every paid API call is recorded in
// data/ledger.json (git-ignored). Pay-per-use calls are refused when they could push this calendar
// month over project.json budget.monthlyUsd minus the ElevenLabs subscription.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProjectSpec } from "../src/schema/project.ts";
import { LEDGER_FILE } from "./paths.ts";

export type LedgerEntry = {
  at: string;
  service: "elevenlabs" | "anthropic" | "pexels" | "youtube";
  units: number;
  unit: "characters" | "tokens" | "requests";
  usd: number;
  note?: string;
};

export type Ledger = { entries: LedgerEntry[] };

export const monthOf = (iso: string) => iso.slice(0, 7);

export const spentInMonth = (ledger: Ledger, month: string) =>
  ledger.entries.filter((e) => monthOf(e.at) === month).reduce((usd, e) => usd + e.usd, 0);

export const budgetCheck = (ledger: Ledger, budget: ProjectSpec["budget"], estimateUsd: number, month: string) => {
  const available = Math.max(0, budget.monthlyUsd - budget.elevenlabsPlanUsd);
  const spent = spentInMonth(ledger, month);
  return { ok: spent + estimateUsd <= available + 1e-9, spent, available, remaining: Math.max(0, available - spent) };
};

export const readLedger = (file = LEDGER_FILE): Ledger =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Ledger) : { entries: [] };

export const recordSpend = (entry: LedgerEntry, file = LEDGER_FILE) => {
  const ledger = readLedger(file);
  ledger.entries.push(entry);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(ledger, null, 1)}\n`);
};

// Throws before a pay-per-use call that could break the monthly cap.
export const assertBudget = (project: ProjectSpec, service: string, estimateUsd: number, now = new Date()) => {
  const check = budgetCheck(readLedger(), project.budget, estimateUsd, monthOf(now.toISOString()));
  if (!check.ok) {
    throw new Error(
      `Budget: ${service} call (~$${estimateUsd.toFixed(2)}) would exceed this month's $${check.available.toFixed(2)} ` +
        `for pay-per-use APIs ($${check.spent.toFixed(2)} spent). Raise budget.monthlyUsd in project.json to continue.`,
    );
  }
  return check;
};

export const spendSummary = (month: string, ledger = readLedger()) => {
  const rows = new Map<string, { units: number; unit: string; usd: number; calls: number }>();
  for (const e of ledger.entries.filter((x) => monthOf(x.at) === month)) {
    const row = rows.get(e.service) ?? { units: 0, unit: e.unit, usd: 0, calls: 0 };
    row.units += e.units;
    row.usd += e.usd;
    row.calls += 1;
    rows.set(e.service, row);
  }
  return [...rows.entries()].map(([service, r]) => ({ service, ...r }));
};
