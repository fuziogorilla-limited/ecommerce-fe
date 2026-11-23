"use client";

/**
 * components/store/Assessment.tsx
 * Fuzio Solar Intelligence: questionnaire, sizing engine, financial report,
 * charts, PDF export and (optional) catalogue administration.
 *
 * Requires:  pnpm add jspdf
 * Usage:     <Assessment />                      (customer view)
 *            <Assessment admin />                (adds the catalogue admin panel)
 *            <Assessment loadCatalog={...} saveCatalog={...} />   (persist to your API)
 */

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";

/* ================================================================== */
/* Types                                                               */
/* ================================================================== */
type Sys = "h" | "o";
type Item = Record<string, any>;
type Dict<T = number> = Record<string, T>;
type PT = "panel" | "inverter" | "battery";

export interface Catalog {
  panel: Dict;
  inverter: Dict;
  battery: Dict;
  sel: { panel: string; inverter: string; battery: string };
  items: { panel: Item[]; inverter: Item[]; battery: Item[] };
  compat: Dict<string[]>;
  asm: Dict;
  set: Dict<string>;
  date: string;
}
interface Ctx {
  A: Dict;
  CAT: Catalog;
}
export interface AssessmentProps {
  /** Show the catalogue / pricing administration panel (editors only). */
  admin?: boolean;
  /** Require an access code (catalogue setting "codes") before showing the full report. */
  gated?: boolean;
  /** Load the shared catalogue from your backend. Falls back to localStorage. */
  loadCatalog?: () => Promise<Partial<Catalog> | null>;
  /** Save the shared catalogue to your backend. Falls back to localStorage. */
  saveCatalog?: (c: Catalog) => Promise<void>;
  storageKey?: string;
}

/* ================================================================== */
/* Constants                                                           */
/* ================================================================== */
const AL: [string, string, number][] = [
  ["tariff", "Electricity tariff (KES/kWh)", 26],
  ["pr", "Performance ratio", 0.78],
  ["pmargin", "Panel design margin (always multiplied)", 1.15],
  ["vocf", "Panel Voc cold-temperature factor", 1.12],
  ["vmpf", "Panel Vmp hot-temperature factor", 0.85],
  ["panelW", "Planning module size (Wp)", 550],
  ["dod", "Battery usable depth of discharge", 0.9],
  ["eff", "Inverter efficiency", 0.95],
  ["peak", "Peak load ÷ average load", 4],
  ["frac", "Hybrid: share of consumption solar covers", 0.85],
  ["margin", "Off-grid: PV oversize margin", 1.15],
  ["bos", "Mounting, cabling, protection (KES/Wp)", 22],
  ["lab", "Installation and commissioning (% of equipment)", 10],
  ["esc", "Tariff escalation (%/yr)", 5],
  ["deg", "Panel degradation (%/yr)", 0.5],
  ["disc", "Discount rate (%)", 12],
  ["om", "Annual O&M (% of CAPEX, escalating)", 1],
];
const ASMK = ["tariff", "bos", "lab", "pmargin", "frac", "pr", "dod", "eff", "vocf", "vmpf", "esc", "deg", "disc", "om"];

const DEFAULT_CAT: Catalog = {
  panel: { JinkoSolar: 20, LONGi: 20, "Trina Solar": 20, "JA Solar": 20, "Canadian Solar": 20 },
  inverter: { Huawei: 20000, Sungrow: 20000, "Victron Energy": 20000 },
  battery: { BYD: 17000, Pylontech: 17000, Huawei: 17000, Sungrow: 17000 },
  sel: { panel: "JinkoSolar", inverter: "Huawei", battery: "BYD" },
  items: { panel: [], inverter: [], battery: [] },
  compat: {},
  asm: {},
  set: {},
  date: "",
};

const CNT = "Baringo,Bomet,Bungoma,Busia,Elgeyo-Marakwet,Embu,Garissa,Homa Bay,Isiolo,Kajiado,Kakamega,Kericho,Kiambu,Kilifi,Kirinyaga,Kisii,Kisumu,Kitui,Kwale,Laikipia,Lamu,Machakos,Makueni,Mandera,Marsabit,Meru,Migori,Mombasa,Murang’a,Nairobi,Nakuru,Nandi,Narok,Nyamira,Nyandarua,Nyeri,Samburu,Siaya,Taita-Taveta,Tana River,Tharaka-Nithi,Trans-Nzoia,Turkana,Uasin Gishu,Vihiga,Wajir,West Pokot".split(",");

const PSHG: [number, string, string][] = [
  [5.8, "north/north-eastern arid zone", "turkana lodwar marsabit moyale mandera wajir garissa isiolo samburu west pokot baringo tana"],
  [5.4, "coastal zone", "mombasa kilifi malindi kwale diani lamu taita voi"],
  [4.6, "cloudier western/central highlands", "kericho nandi kakamega bungoma kisii nyamira vihiga bomet busia meru embu tharaka nyeri kirinyaga murang"],
];
const psh = (loc: string) => {
  const l = loc.toLowerCase().replace(/’/g, "");
  for (const g of PSHG) if (g[2].split(" ").some((k) => l.includes(k))) return { v: g[0], z: g[1] };
  return { v: 5.0, z: "general central/Rift/lake region (default)" };
};

const SZ = [3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
const DINV = [5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
const DBAT = [5, 10, 15, 20, 25, 30];
const T1 = ["jinko", "longi", "trina", "ja solar", "canadian"];
const W0: Dict = { cap: 30, war: 25, cost: 25, eff: 0, cyc: 10, ip: 10, sup: 0 };
const STS = ["In stock", "Supplier available", "Out of stock", "Discontinued"];
const UN: Dict<string> = { panel: "/Wp", inverter: "/kW", battery: "/kWh" };

const MOT = ["fridge|Refrigerator|150", "freezer|Deep freezer|200", "pump|Water pump|750", "bore|Borehole pump|1100", "ac|Air conditioner (typical 1.5 ton)|1800", "wash|Washing machine|500", "comp|Electric compressor|1500", "work|Workshop machinery|2200", "gate|Electric gate motor|400", "garage|Garage door opener|500", "othm|Other motor-driven equipment|750"].map((x) => {
  const p = x.split("|");
  return { id: p[0], n: p[1], W: +p[2] };
});
const AP: Record<string, { id: string; n: string; W: number }> = Object.fromEntries(MOT.map((m) => [m.id, m]));

const BIZ = "Ice cube manufacturing|15|30;Commercial laundry|15|35;Water purification and dispensing|5|15;Cold storage facility|20|50;Frozen food shop|10|25;Milk cooling and storage|10|25;Meat processing and refrigeration|15|35;Fish freezing and storage|15|40;Barbershop|2|5;Beauty salon|5|12;Printing and photocopying|5|15;Digital printing shop|8|20;Internet cafe|8|20;Computer training centre|10|25;Phone repair workshop|2|5;Electronics repair workshop|3|8;Carpentry workshop|8|20;Welding workshop|15|40;Metal fabrication|15|40;Grain milling / posho mill|10|30;Animal feed production|10|25;Grain grinding and packaging|8|20;Peanut butter production|5|15;Fruit juice production|5|15;Milk pasteurisation|10|25;Yoghurt production|10|25;Baking and small bakery|10|25;Commercial food preparation|8|20;Coffee roasting and grinding|5|15;Egg incubation|3|10;Poultry brooding|5|15;Greenhouse irrigation and ventilation|3|10;Solar-powered irrigation pumping|3|15;Hydroponic farming|5|15;Mushroom farming with climate control|5|15;Fish farming with aeration|3|12;Water bottling|10|30;Ice cream production|10|25;Commercial refrigeration for beverages|5|15;Car wash with electric pumps|5|15;Vehicle detailing workshop|3|10;Tyre inflation and servicing|2|5;Small manufacturing workshop|10|30;Plastic recycling and shredding|15|40;Soap and detergent production|5|15;Candle manufacturing|2|8;Packaging and sealing operations|3|10;Water pumping and commercial supply|5|20;EV charging station (cars and motorcycles)|10|30"
  .split(";")
  .map((x) => {
    const a = x.split("|");
    return { n: a[0], lo: +a[1], hi: +a[2] };
  });

const PROS: Record<Sys, string[]> = {
  h: ["Grid acts as free backup: no blackouts even on long cloudy spells", "Smaller panels and battery, so lower CAPEX", "Keeps working if the battery is depleted"],
  o: ["Removes your KES bill entirely and ends dependence on the grid", "Ideal where grid is absent or unreliable", "Full control of your energy"],
};
const LIM: Record<Sys, string[]> = {
  h: ["Still pays for the grid share of your use, plus any fixed charges", "Solar offsets only part of the bill (see the share removed)", "No export credit is assumed"],
  o: ["Larger panels and battery raise CAPEX", "With limited storage, several cloudy days can cause outages unless a generator is added", "Needs careful load discipline in the evenings"],
};
const MAINT = [
  "Clean panels 2 to 4 times a year (more in dusty areas); use water and a soft brush",
  "Annual electrical inspection: connectors, torque, earthing and surge protection",
  "Keep inverter ventilated and update firmware as advised",
  "Check battery BMS data and keep it within the maker’s temperature range",
  "Planned allowance in this model: inverter replacement in year 12, battery replacement in year 15 at 70% of today’s cost",
];
const DISC = [
  "Free outputs are preliminary estimates based on the information you provided and stated assumptions.",
  "This report supports a decision; it is not a construction-ready electrical design. Final design needs a site survey covering roof, shading, wiring, earthing, protection and utility requirements.",
  "Actual generation and savings vary with weather, shading, orientation, behaviour, tariffs and downtime. Payback is a forecast, not a guarantee.",
  "Battery backup varies with actual loads, usable capacity, temperature, age and inverter settings.",
  "Prices, stock, delivery and warranties change; a current written quotation is required before purchase.",
  "Financing is subject to lender approval. Fuzio Gorilla does not guarantee approval or that savings will cover repayments.",
  "Use qualified, licensed professionals for design, installation and commissioning.",
  "Fuzio Gorilla sells solar equipment and may earn a margin on products shown. You are free to buy from any supplier.",
];
const GL: [string, string][] = [
  ["kWh", "Energy used or produced over time."],
  ["kW", "Rate of power use or supply."],
  ["kWp", "Rated peak DC capacity of the panels under test conditions."],
  ["kVA", "Apparent power; equals kW only at unity power factor."],
  ["Usable capacity", "Battery energy actually available after depth-of-discharge limits."],
  ["Hybrid", "Combines solar, battery and grid; backup behaviour depends on the inverter."],
  ["Off-grid", "Works without the utility grid; must cover low-sun periods and peak loads."],
  ["CAPEX", "Upfront cost to buy and install."],
  ["Payback", "Estimated time for savings to equal the investment; a forecast."],
  ["NPV", "Value today of future net cash flows minus the investment."],
  ["IRR", "Discount rate at which NPV is zero."],
  ["LCOE", "Lifetime cost divided by lifetime energy produced."],
];

/* ================================================================== */
/* Formatting helpers                                                  */
/* ================================================================== */
const K = (n: number) => Math.round(n).toLocaleString("en-KE");
const KS = (n: number) => "KES " + K(n);
const P1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const PB = (x: number | null) => (x === null ? "> 25 years" : P1(x) + " years");
const IR = (x: number | null) => (x === null ? "n/a" : P1(x * 100) + "%");
const N = (s: string) => (s === "h" ? "Hybrid" : "Off-grid");
const num = (v: any) => (+v > 0 ? +v : 0);
const wy = (y: any) => (y ? y + " yrs" : "not stated");
const today = () => new Date().toISOString().slice(0, 10);

const rate = (p: number | null) =>
  p === null || p > 12
    ? { t: "Weak", c: "#b3261e", m: "Pays back late and depends on tariffs rising. Consider a smaller battery or a solar-only option." }
    : p < 5
      ? { t: "Excellent", c: "#1a7f4b", m: "Pays back in under 5 years, leaving 20 or more years of savings." }
      : p <= 8
        ? { t: "Good", c: "#4a9d2f", m: "Pays back well before the first inverter replacement." }
        : { t: "Fair", c: "#c77d0a", m: "Pays back, but replacement costs reduce the margin." };

function npv(f: number[], r: number) {
  return f.reduce((s, x, t) => s + x / Math.pow(1 + r, t), 0);
}

/* ================================================================== */
/* Assumptions / catalogue helpers                                     */
/* ================================================================== */
function mkA(cat: Catalog, user: Dict): Dict {
  const A: Dict = {};
  AL.forEach((a) => (A[a[0]] = a[2]));
  for (const k in cat.asm) {
    const v = +cat.asm[k];
    if (v > 0) A[k] = v;
  }
  for (const k in user) if (user[k] > 0) A[k] = user[k];
  const sel = selOf(cat);
  A.pv = cat.panel[sel.panel];
  A.inv = cat.inverter[sel.inverter];
  A.bat = cat.battery[sel.battery];
  return A;
}
function selOf(cat: Catalog) {
  const s = { ...cat.sel };
  (["panel", "inverter", "battery"] as PT[]).forEach((t) => {
    if (!(s[t] in cat[t])) s[t] = Object.keys(cat[t])[0];
  });
  return s;
}
function normCat(j: Partial<Catalog> | null | undefined): Catalog {
  const c = { ...DEFAULT_CAT, ...(j || {}) } as Catalog;
  c.items = { panel: [], inverter: [], battery: [], ...((j && j.items) || {}) };
  c.compat = (j && j.compat) || {};
  c.asm = (j && j.asm) || {};
  c.set = (j && j.set) || {};
  return c;
}

/* ================================================================== */
/* Product / compatibility logic                                       */
/* ================================================================== */
const tok = (s: any) => String(s || "").toLowerCase().split(/[,;]/).map((x) => x.trim()).filter(Boolean);
const allows = (l0: any, brand: string, model: string) => {
  const l = tok(l0);
  if (!l.length) return null;
  if (l.includes("any")) return true;
  const t = ((brand || "") + " " + (model || "")).toLowerCase();
  return l.some((x) => t.includes(x));
};
const ipn = (v: any) => {
  const m = String(v || "").match(/\d{2}/);
  return m ? +m[0] : 0;
};
const nums = (v: any) => (String(v || "").match(/[\d.]+/g) || []).map(Number);
const avail = (i: Item) => !["Out of stock", "Discontinued"].includes(i.status || "In stock") && i.av !== false;
const nz = (i: Item, ks: string[]) => {
  const o = { ...i };
  ks.forEach((k) => (o[k] = num(i[k])));
  return o;
};
const KP = ["wp", "eff", "vmp", "imp", "voc", "isc", "warranty", "perfw", "price", "support"];
const KV = ["kw", "maxpv", "maxdc", "mpptmin", "mpptmax", "mppts", "maxi", "maxchg", "surge", "warranty", "price", "support"];
const KB = ["kwh", "usable", "volt", "maxkw", "maxpar", "cycles", "warranty", "price", "support"];

const szList = (X: Ctx, t: PT, f: string, def: number[]) => {
  const a = [...new Set((X.CAT.items[t] || []).filter((i) => avail(i) && num(i[f])).map((i) => +i[f]))].sort((x, y) => x - y);
  return a.length ? a : def;
};
const pick = (l: number[], r: number) => {
  const x = l.find((v) => v >= r - 1e-9);
  if (x !== undefined) return x;
  const m = l[l.length - 1];
  return Math.ceil(r / m) * m;
};

function strCheck(p: Item, v: Item, n: number, A: Dict): any {
  if (!(p.voc && p.vmp && v.maxdc && v.mpptmin && v.mpptmax)) return null;
  const minL = Math.ceil(v.mpptmin / (p.vmp * A.vmpf));
  const maxL = Math.min(Math.floor(v.maxdc / (p.voc * A.vocf)), Math.floor(v.mpptmax / p.vmp));
  const cap = (v.mppts || 1) * (v.maxi && p.isc ? Math.max(1, Math.floor(v.maxi / p.isc)) : 1);
  for (let L = maxL; L >= Math.max(1, minL); L--) if (n % L === 0 && n / L <= cap) return { L, S: n / L };
  return false;
}
function battOK(v: Item, b: Item, CAT: Catalog) {
  const cp = CAT.compat[v.brand + "|" + v.model];
  if (cp ? !cp.includes(b.brand + "|" + b.model) : allows(v.batt, b.brand, b.model) !== true) return "unverified";
  if (allows(b.invs, v.brand, v.model) === false) return "no";
  const pv = tok(v.proto), pb = tok(b.proto);
  if (pv.length && pb.length && !pv.some((x) => pb.includes(x))) return "no";
  const r = nums(v.battv);
  if (r.length && b.volt) {
    const lo = r.length > 1 ? r[0] : r[0] * 0.85, hi = r.length > 1 ? r[1] : r[0] * 1.15;
    if (b.volt < lo || b.volt > hi) return "no";
  }
  return "ok";
}

/* ================================================================== */
/* Sizing engine                                                       */
/* ================================================================== */
function designs(s: Sys, I: any, X: Ctx): any {
  I._d = I._d || {};
  if (I._d[s]) return I._d[s];
  const { A, CAT } = X;
  const d = I.d;
  const avg = (d * (s === "o" ? 1 : I.f)) / 24;
  const dn = I.day + (1 - I.day) / 0.9;
  const need = s === "h" ? d * A.frac * dn : d * dn * A.margin;
  const kwpReq = Math.max((need * A.pmargin) / (I.psh * A.pr), (d * (s === "h" ? A.frac : 1)) / 4);
  const usableReq = avg * I.hrs;
  const pk = (s === "o" ? I.peakO : I.peak) || (d / 24) * A.peak;
  const invReq = Math.max(pk, kwpReq, 3);
  const C = CAT.items;
  const st = { unv: 0, no: 0, str: 0 };
  const P = C.panel.filter((i) => avail(i) && num(i.wp)).map((i) => nz(i, KP));
  const B = C.battery.filter((i) => avail(i) && num(i.kwh)).map((i) => nz(i, KB));
  const V = C.inverter
    .filter((i) => avail(i) && num(i.kw) && (!i.phase || invReq <= 8 || /three/.test(i.phase)) && (!i.type || i.type === "both" || i.type === (s === "h" ? "hybrid" : "offgrid")))
    .map((i) => nz(i, KV));
  const out: any = { kwpReq, usableReq, invReq, avg, opts: [], has: !!(P.length && B.length && V.length), st };
  const cs: any[] = [];
  if (out.has)
    V.forEach((v) => {
      if (v.kw < invReq) return;
      P.forEach((p) => {
        const n0 = Math.max(2, Math.ceil((Math.max(kwpReq, 0.7 * v.kw) * 1000) / p.wp));
        let n = n0, sc: any = false;
        for (let e = 0; e < 5; e++) {
          n = n0 + e;
          const k = (n * p.wp) / 1000;
          if (k > v.kw + 1e-9 || (v.maxpv && k > v.maxpv)) { sc = false; break; }
          sc = strCheck(p, v, n, A);
          if (sc !== false) break;
        }
        const kwp = (n * p.wp) / 1000;
        if (sc === false) { st.str++; return; }
        B.forEach((b) => {
          const ok = battOK(v, b, CAT);
          if (ok !== "ok") { ok === "unverified" ? st.unv++ : st.no++; return; }
          const uk = b.usable || b.kwh * A.dod;
          let u = Math.max(Math.ceil(usableReq / A.eff / uk), Math.ceil(v.kw / b.kwh));
          if (b.maxkw) u = Math.max(u, Math.ceil(v.kw / b.maxkw));
          if (u > (b.maxpar || 8)) return;
          const eqP = p.price ? n * p.price : kwp * 1000 * A.pv;
          const acc = kwp * 1000 * A.bos;
          const invP = v.price || v.kw * A.inv;
          const batP = b.price ? u * b.price : u * b.kwh * A.bat;
          cs.push({ p, v, b, n, kwp, u, str: sc, eqP, acc, invP, batP, cost: (eqP + acc + invP + batP) * (1 + A.lab / 100) });
        });
      });
    });
  if (cs.length) {
    const W = { ...W0 };
    const mx = (f: (c: any) => number) => Math.max(1e-9, ...cs.map(f));
    const mnC = Math.min(...cs.map((c) => c.cost));
    const maxW = mx((c) => c.p.warranty + c.v.warranty + c.b.warranty), maxE = mx((c) => c.p.eff), maxCy = mx((c) => c.b.cycles);
    cs.forEach((c) => {
      const tp = Math.max(kwpReq, 0.7 * c.v.kw), nb = usableReq / A.eff;
      const cap = 1 - Math.min(1, (Math.abs(c.kwp - tp) / tp + Math.max(0, (c.u * (c.b.usable || c.b.kwh * A.dod)) / nb - 1)) / 2);
      c.parts = {
        cap,
        war: (c.p.warranty + c.v.warranty + c.b.warranty) / maxW,
        cost: mnC / c.cost,
        eff: c.p.eff / maxE,
        cyc: c.b.cycles / maxCy,
        ip: ((m: number[]) => (m.length ? Math.min(...m) / 68 : 0))([c.p.ip, c.v.ip, c.b.ip].map(ipn).filter((x) => x > 0)),
        sup: (c.p.support + c.v.support + c.b.support) / 15,
      };
      const sc = (w: Dict) => {
        let a = 0, t = 0;
        for (const k in w) { a += w[k] * c.parts[k]; t += w[k]; }
        return t ? (a / t) * 100 : 0;
      };
      c.score = sc(W);
      c.qscore = sc({ ...W, cost: 0 });
    });
    const ipm = (c: any) => {
      const m = [c.p.ip, c.v.ip, c.b.ip].map(ipn).filter((x) => x > 0);
      return m.length ? Math.min(...m) : 0;
    };
    const M: [string, (c: any) => number, (x: number) => string][] = [
      ["combined warranty", (c) => c.p.warranty + c.v.warranty + c.b.warranty, (x) => x + " years"],
      ["battery cycle life", (c) => c.b.cycles, (x) => Math.round(x).toLocaleString("en-US") + " cycles"],
      ["IP rating", ipm, (x) => "IP" + x],
      ["panel efficiency", (c) => c.p.eff, (x) => x + "%"],
    ];
    const pts = (c: any, o: any[]) => M.filter((m) => m[1](c) > 0 && o.every((d) => m[1](c) >= m[1](d)) && o.some((d) => m[1](c) > m[1](d))).map((m) => `${m[0]} of ${m[2](m[1](c))}`);
    const lows = (c: any, r: any) => M.filter((m) => m[1](r) > m[1](c) && m[1](r) > 0).map((m) => `${m[0]} of ${m[2](m[1](c))} versus ${m[2](m[1](r))}`);
    const cheap = [...cs].sort((a, b) => a.cost - b.cost)[0];
    const o1 = [...cs].sort((a, b) => b.score - a.score)[0];
    const pool = cs.filter((c) => c !== o1 && c !== cheap);
    const o2 = [...pool].sort((a, b) => b.qscore - a.qscore)[0];
    const o3 = [...pool.filter((c) => c !== o2)].sort((a, b) => b.parts.cap - a.parts.cap || b.score - a.score)[0];
    ([[o1, cheap === o1 ? "Best overall and lowest cost" : "Best overall"], [o2, "Premium"], [o3, "Closest capacity match"], [cheap !== o1 ? cheap : null, "Lowest cost"]] as [any, string][])
      .filter((x) => x[0])
      .forEach((x) => { x[0].label = x[1]; out.opts.push(x[0]); });
    const all = out.opts as any[];
    const us = (o: any) => o.u * (o.b.usable || o.b.kwh * A.dod) * A.eff;
    const j = (a: string[]) => a.join("; ");
    all.forEach((o) => {
      const sg = pts(o, all.filter((d) => d !== o)), lw = lows(o, o1), dc = o.cost - o1.cost;
      if (o === o1)
        o.why = `Provides ${P1(us(o))} kWh of deliverable backup for your ${I.hrs}-hour requirement, with verified-compatible equipment and the strongest balance of capacity fit, warranty, price and durability (score ${Math.round(o.score)} of 100).` + (sg.length ? ` It stands out for its ${j(sg)}.` : "") + (o.label.includes("lowest") ? " It is also the lowest-priced compatible option." : "");
      else if (o.label === "Premium")
        o.why = `Highest quality score (${Math.round(o.qscore)} of 100) across warranty, durability, protection and efficiency` + (sg.length ? `, including ${j(sg)}` : "") + `. It costs ${KS(Math.abs(dc))} ${dc >= 0 ? "more" : "less"} than the Best overall option.`;
      else if (o.label === "Closest capacity match")
        o.why = `Sized closest to your requirement: ${P1(o.kwp)} kWp of panels against ${P1(kwpReq)} kWp needed, and ${P1(us(o))} kWh of deliverable battery capacity against ${P1(usableReq)} kWh needed.` + (sg.length ? ` It also offers the ${j(sg)}.` : "");
      else
        o.why = `Lowest-priced compatible combination, ${KS(Math.abs(dc))} less than the Best overall option.` + (lw.length ? ` The saving comes with trade-offs: ${j(lw)}.` : " The saving comes from lower unit prices; specifications are comparable.") + ` It still meets your ${I.hrs}-hour backup requirement.`;
    });
  }
  I._d[s] = out;
  return out;
}

function calc(s: Sys, I: any, X: Ctx, gf = 1, cf = 1, ef?: number, k = 0, th = false): any {
  const { A } = X;
  const D = designs(s, I, X);
  const o = !th && D.opts.length ? D.opts[Math.min(k, D.opts.length - 1)] : null;
  const d = I.d, { kwpReq, usableReq, invReq } = D;
  let n: number, kwp: number, inv: number, bat: number, usable: number, pvC: number, invC: number, batC: number, accC: number, units = 0;
  if (o) {
    n = o.n; kwp = o.kwp; inv = o.v.kw; units = o.u; bat = units * o.b.kwh;
    usable = units * (o.b.usable || o.b.kwh * A.dod) * A.eff;
    accC = o.acc; pvC = o.eqP + accC; invC = o.invP; batC = o.batP;
  } else {
    n = Math.max(2, Math.ceil((kwpReq * 1000) / A.panelW));
    kwp = (n * A.panelW) / 1000;
    const iv = Math.max(invReq, kwp);
    inv = th ? SZ.find((x) => x >= iv) || Math.ceil(iv) : pick(szList(X, "inverter", "kw", DINV), iv);
    if (kwp < 0.7 * inv) { n = Math.ceil((0.7 * inv * 1000) / A.panelW); kwp = (n * A.panelW) / 1000; }
    const bneed = Math.max(Math.ceil(usableReq / A.eff / A.dod), Math.ceil(inv));
    bat = th ? bneed : pick(szList(X, "battery", "kwh", DBAT), bneed);
    usable = bat * A.dod * A.eff;
    accC = kwp * 1000 * A.bos; pvC = kwp * 1000 * A.pv + accC; invC = inv * A.inv; batC = bat * A.bat;
  }
  const avg = D.avg;
  const surgeKw = o && o.v.surge ? o.v.surge : inv * 2;
  const dis = o && o.b.maxkw ? units * o.b.maxkw : null;
  const gcap = o && o.v.maxpv ? Math.min(inv, o.v.maxpv) : inv;
  const checks: [string, boolean | null, string][] = [
    ["Panels within inverter limits (70% to 100% of inverter kW)", kwp <= gcap + 1e-9 && kwp >= 0.7 * inv - 1e-9, `${P1(kwp)} kWp on a ${inv} kW inverter (${Math.round((kwp / inv) * 100)}% of inverter capacity; required 70% to 100%).`],
    ["Panel strings within inverter voltage and current limits", o ? (o.str ? true : null) : null, o && o.str ? `${o.str.S} string(s) of ${o.str.L} panels, checked against maximum DC voltage, MPPT range and current (cold Voc factor ${A.vocf}, hot Vmp factor ${A.vmpf}).` : "String design could not be verified from the data entered; confirm from the datasheets."],
    ["Battery storage versus inverter (guidance: 1 kWh per kW)", bat >= inv - 1e-9, `${P1(bat)} kWh battery for a ${inv} kW inverter. This is a preliminary guide; discharge power and backup energy are checked separately.`],
    ["Battery can deliver inverter power", dis === null ? null : dis >= inv - 1e-9, dis === null ? "Battery discharge rating not in the catalogue; confirm from the datasheet." : `Battery can deliver ${P1(dis)} kW against a ${inv} kW inverter.`],
    ["Battery covers backup energy", usable >= usableReq - 1e-6, `${P1(usable)} kWh deliverable for ${P1(usableReq)} kWh needed over ${I.hrs} hours.`],
    ["Inverter covers household load", inv >= (I.run || 0) - 1e-9, `${inv} kW inverter against about ${P1(I.run || 0)} kW running load.`],
    ["Inverter covers motor starting", surgeKw >= (I.surge || 0) - 1e-9, `Surge capacity about ${P1(surgeKw)} kW${o && o.v.surge ? "" : " (assumed 2x rating)"} against about ${P1(I.surge || 0)} kW starting demand.`],
    ["Battery and inverter compatible", o ? true : null, o ? "Compatibility verified in the catalogue (brand, protocol and voltage)." : "Confirmed when models are matched to current stock."],
  ];
  const gen1 = kwp * I.psh * A.pr * 365 * gf;
  const cons = d * 365;
  const cap = s === "h" ? cons * A.frac : cons;
  const used = Math.min(gen1, cap);
  const capex = (pvC + invC + batC) * (1 + A.lab / 100) * cf;
  const f = [-capex], cum = [-capex], sav: number[] = [], gens: number[] = [], om = [0];
  let pay: number | null = null;
  for (let t = 1; t <= 25; t++) {
    const e = Math.pow(1 + (ef ?? A.esc) / 100, t - 1), dg = Math.pow(1 - A.deg / 100, t - 1);
    const sv = Math.min(gen1 * dg, cap) * A.tariff * e, om1 = (capex * A.om) / 100 * e;
    let rp = 0;
    if (t === 12) rp += invC;
    if (t === 15) rp += batC * 0.7;
    const net = sv - om1 - rp;
    f.push(net); sav.push(sv); gens.push(gen1 * dg); om.push(om1 + rp);
    cum.push(cum[t - 1] + net);
    if (pay === null && cum[t] >= 0) pay = t - 1 + -cum[t - 1] / net;
  }
  let lo = -0.5, hi = 1, irr: number | null = null;
  if (npv(f, lo) * npv(f, hi) < 0) {
    for (let i = 0; i < 80; i++) { const mm = (lo + hi) / 2; npv(f, lo) * npv(f, mm) <= 0 ? (hi = mm) : (lo = mm); }
    irr = (lo + hi) / 2;
  }
  const r = A.disc / 100;
  const pvE = gens.reduce((a, x, i) => a + x / Math.pow(1 + r, i + 1), 0);
  const pvC2 = om.reduce((a, x, t) => a + x / Math.pow(1 + r, t), 0);
  return {
    s, th, n, kwp, bat, inv, units,
    label: o ? o.label : th ? "Theoretical sizing (from your consumption)" : "Available market sizes",
    why: o ? o.why : th ? "Calculated purely from your consumption, backup hours and appliance loads, at planning rates. It is not limited to sizes sold in the market." : "",
    k: o ? D.opts.indexOf(o) : 0,
    eq: pvC - accC + invC + batC, acc: accC, ins: ((pvC + invC + batC) * A.lab) / 100,
    nomatch: !o && D.has, st: D.st, has: D.has,
    prod: o ? { p: o.p, inv: o.v, b: o.b, u: units, str: o.str } : null,
    checks, gen1, used, pvC, invC, batC, capex, sav, cum, f, pay, irr,
    npv: npv(f, r), lcoe: (capex + pvC2) / pvE, sy: used * A.tariff,
    roi: cum[25] / capex, b10: cum[10], b25: cum[25], cover: used / cons, usable, avg,
  };
}

/* ================================================================== */
/* Report-level helpers (shared by screen and PDF)                     */
/* ================================================================== */
interface Rep {
  I: any; h: any; o: any; rec: Sys; why: string; pref: Sys; S: any; T: any; L: any[]; TH: any; X: Ctx; sel: number;
}
const backup = (S: any) => `${P1(S.usable / S.avg)} hours at your backup load of ${P1(S.avg)} kW (${P1(S.usable)} kWh usable)`;

function finRows(S: any, I: any, A: Dict): [string, string, string][] {
  const r = rate(S.pay);
  return [
    [`${I.hrs}-hour backup`, backup(S), "How long your battery can keep your essential appliances running during a power outage."],
    ["Installation cost (CAPEX)", `${KS(S.capex)} (panels ${KS(S.pvC)}, inverter ${KS(S.invC)}, battery ${KS(S.batC)}, plus installation ${A.lab}%)`, "The total one-off cost to buy and install the complete system."],
    ["Year-1 solar generation", K(S.gen1) + " kWh", "The electricity your panels should produce in the first year. Output falls very slightly each year as panels age."],
    ["Monthly / annual savings (year 1)", `${KS(S.sy / 12)} / ${KS(S.sy)}`, "What you no longer pay KPLC because you use your own solar power instead."],
    ["Share of bill removed", Math.round(((S.used * A.tariff) / (I.bill * 12)) * 100) + "%", "The part of your current electricity bill that solar covers. You still pay KPLC for the rest."],
    ["Payback period", PB(S.pay), `You get your money back in about ${PB(S.pay)} from the bills you no longer pay. After that, the system keeps saving you money for 25 years or more with minimal maintenance. Major parts such as the inverter or battery may need replacing after roughly 8 to 12 years.`],
    ["Investment rating (by payback)", r.t, r.m],
    ["25-year ROI", P1(S.roi * 100) + "% (net of all costs, undiscounted)", `Over 25 years, for every KES 1 you invest you get your KES 1 back plus about KES ${P1(S.roi)} extra, after all costs.`],
    ["LCOE", `KES ${P1(S.lcoe)}/kWh vs KES ${A.tariff}/kWh grid today`, `The average cost of each unit of solar electricity over the system’s life. It is like buying electricity at KES ${P1(S.lcoe)} per unit instead of KES ${A.tariff} per unit from the grid today.`],
    [`NPV at ${A.disc}%`, KS(S.npv), S.npv > 0 ? "The value today of all your future savings, minus what you pay now. A positive number means the system is worth the investment even after allowing for the time value of money." : "The value today of all your future savings, minus what you pay now. A negative number means the savings do not outweigh the cost at this rate."],
    ["IRR", IR(S.irr), `The yearly return on your money. Putting your money into this system earns about ${IR(S.irr)} a year, compared with roughly 8% from a typical bank deposit (check current rates).`],
    ["Net benefit after CAPEX: 10 years", KS(S.b10), "Your total savings over 10 years minus the system cost. A positive number means you are already ahead."],
    ["Net benefit after CAPEX: 25 years", KS(S.b25), "Your total savings over 25 years minus the system cost: the money you keep after the system has paid for itself."],
  ];
}

function bizList(d: number) {
  const full = BIZ.filter((b) => b.hi <= d).sort((a, b) => b.hi - a.hi);
  const part = BIZ.filter((b) => b.lo <= d && b.hi > d).sort((a, b) => b.lo - a.lo);
  return [...full.map((b) => ({ ...b, f: true })), ...part.map((b) => ({ ...b, f: false }))].slice(0, 8);
}
function adviceData(rep: Rep) {
  const { S, TH: T, L, I, X } = rep, A = X.A;
  const tips: { b: string; t: string }[] = [];
  const sur = Math.max(0, S.gen1 - S.used), mo = sur / 12, val = mo * A.tariff, ex = sur * A.tariff, sy = S.sy || 0;
  const ps = sy > 0 ? S.capex / sy - S.capex / (sy + ex) : 0;
  const bs = Math.round((S.batC / (S.pvC + S.invC + S.batC)) * 100);
  const cheap = [...L].sort((a, b) => a.capex - b.capex)[0];
  const dk = S.kwp - T.kwp, di = S.inv - T.inv, db = S.bat - T.bat;
  if (I.hrs > 6) tips.push({ b: "Choose less battery backup.", t: `The battery is about ${bs}% of your system price and it earns little by itself. Going from ${I.hrs} to 6 hours of backup cuts battery size and cost, so payback is shorter.` });
  if (cheap && cheap.capex < S.capex - 1) tips.push({ b: "Compare the lower-cost option.", t: `${cheap.label} costs about ${KS(S.capex - cheap.capex)} less, and a lower price means faster payback.` });
  tips.push({ b: "Run heavy loads during the day.", t: "Washing, ironing, pumps and water heating between about 9am and 3pm use solar directly instead of cycling the battery, so you save more of the bill." });
  tips.push({ b: "Cut consumption first.", t: "Efficient appliances and LED lighting lower the kWh you must produce, so a smaller system can do the same job." });
  if (sur > 1) tips.push({ b: "Use the surplus energy (see below).", t: "Putting spare daytime power to work adds income or savings without extra equipment." });
  const diff = dk > 0.05 || di > 0.05 || db > 0.05 ? `Market sizes are larger than your calculated need by ${dk > 0.05 ? P1(dk) + " kWp of panels" : ""}${dk > 0.05 && (di > 0.05 || db > 0.05) ? ", " : ""}${di > 0.05 ? P1(di) + " kW of inverter" : ""}${di > 0.05 && db > 0.05 ? " and " : ""}${db > 0.05 ? P1(db) + " kWh of battery" : ""}. That extra capacity is what produces the surplus.` : "";
  return { tips, sur, mo, val, ps, diff, d: sur / 365, biz: bizList(sur / 365) };
}

function recText(rep: Rep) {
  const { h, o, rec, why, I } = rep;
  if (why) return why;
  return rec === "h"
    ? `For a home that already has grid power, the hybrid system is the stronger investment: its NPV is ${KS(h.npv - o.npv)} higher, it costs ${KS(o.capex - h.capex)} less upfront and the grid remains a safety net on cloudy days.`
    : `On the numbers, off-grid delivers an NPV ${KS(o.npv - h.npv)} higher because it removes the whole bill. It only makes sense if you can accept the outage risk of ${I.hrs} hours of storage, or add a generator.`;
}

function sens(rep: Rep) {
  const { S, I, X } = rep;
  return ([["Base case", 1, 1], ["Generation 20% lower", 0.8, 1], ["No tariff increase", 1, 1, 0], ["Project cost 20% higher", 1, 1.2]] as [string, number, number, number?][]).map((x) => {
    const y = calc(S.s, I, X, x[1], x[2], x[3]);
    return [x[0], PB(y.pay), KS(y.npv), IR(y.irr)];
  });
}
interface AQ { save: string; rate: string; term: string }
function acqRows(S: any, aq: AQ): [string, string][] {
  const save = +aq.save || 20000, rt = +aq.rate || 0, n = Math.max(1, +aq.term || 36);
  const P = S.capex, r = rt / 1200;
  const pm = r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n;
  const mo = S.sy / 12;
  return [
    ["Full cash purchase", `${KS(P)} upfront with no interest. Simplest route; confirm equipment, warranties, installation scope and payment milestones in a written quotation.`],
    ["Buy components gradually", "Spreads the cost but is not automatically cheaper or safer. Get a complete compatible design first, check battery storage conditions, warranty start dates, model discontinuation, price rises and theft risk, and buy the matched inverter and battery together."],
    ["Save first", `At KES ${K(save)} a month you would reach ${KS(P)} in about ${Math.ceil(P / save)} months (${P1(P / save / 12)} years). Prices may change meanwhile, so re-quote before buying.`],
    ["Deposit and staged payments", "Pay a deposit against a confirmed quotation, then milestone payments. Agree cancellation, refund, price-change and delay terms in writing first."],
    ["Bank or asset finance", `Illustrative only: borrowing ${KS(P)} at ${rt}% over ${n} months gives about ${KS(pm)} a month (total ${KS(pm * n)}). Year-1 bill savings are about ${KS(mo)} a month, so savings ${pm > mo ? "do NOT cover" : "cover"} the instalment. If savings are 30% lower (${KS(mo * 0.7)}) they ${pm > mo * 0.7 ? "do not cover" : "cover"} it. Enter your lender’s real terms; approval is not guaranteed.`],
    ["Employer or SACCO loan", "Availability is customer-specific. Compare all charges, eligibility, period and total cost with other options."],
    ["Lease or PAYGo", "You pay for energy or service over time instead of owning. Check deposit, recurring fees, contract length, maintenance, ownership at the end, early termination and repossession terms. Use only verified providers."],
    ["Hybrid funding", "Pay part in cash and finance the rest, keeping every component compatible. Compare the total repayment."],
  ];
}

const waLink = (wa: string, t: string) => `https://wa.me/${(wa || "").replace(/\D/g, "")}?text=${encodeURIComponent(t).replace(/'/g, "%27")}`;
function waText(S: any, rep: Rep, q: any) {
  const p = S.prod;
  return `Hello Fuzio Gorilla, I would like a quotation.\nSystem: ${N(S.s)} (${S.label})\nSolar: ${p ? S.n + " x " + p.p.brand + " " + p.p.model + " " + p.p.wp + "W" : S.n + " panels, " + P1(S.kwp) + " kWp"}\nInverter: ${p ? p.inv.brand + " " + p.inv.model + " " + S.inv + "kW" : S.inv + " kW"}\nBattery: ${p ? S.units + " x " + p.b.brand + " " + p.b.model + " (" + p.b.kwh + "kWh)" : S.bat + " kWh"}\nEstimated total: ${KS(S.capex)}\nLocation: ${rep.I.loc}\nMonthly bill: KES ${K(rep.I.bill)}\nName: ${q.nm || ""}  Phone: ${q.ph || ""}`;
}

/* ================================================================== */
/* Equipment text (PDF)                                                */
/* ================================================================== */
function brandTxt(X: Ctx, k: PT, q: number, u: string, n: string) {
  const sel = selOf(X.CAT);
  return `Quoted brand: ${sel[k]}. Prices: ${Object.entries(X.CAT[k]).map(([b, p]) => `${b} KES ${K(p)}${u} (${KS(p * q)})`).join("; ")}. ${n}`;
}
function equipG(S: any, X: Ctx): string[][] {
  const { A } = X;
  const ri = pick(szList(X, "inverter", "kw", DINV), S.inv), rb = pick(szList(X, "battery", "kwh", DBAT), S.bat);
  const ni = ri !== S.inv ? ` (calculated need ${S.inv} kW; next available size)` : "";
  const nb = rb !== S.bat ? ` (calculated need ${S.bat} kWh; next available size)` : "";
  return [
    ["Solar panels", `${S.n} × ${A.panelW} Wp (planning size) = ${P1(S.kwp)} kWp`, brandTxt(X, "panel", S.kwp * 1000, "/Wp", "Module brands on BloombergNEF’s Q2 2026 Tier 1 list."), "Request: IEC 61215 and IEC 61730 certificates, N-type or equivalent, linear power warranty from the maker."],
    ["Inverter", `${ri} kW (${ri} kVA at unity power factor), ${S.s === "h" ? "grid-tied hybrid" : "off-grid"}${ni}`, brandTxt(X, "inverter", ri, "/kW", "Established makers; no formal tier list exists for inverters."), "Request: IEC 62109 safety, MPPT range covering the array, surge rating for pumps and fridges."],
    ["Lithium battery", `${rb} kWh nominal LiFePO4, ${P1(rb * A.dod * A.eff)} kWh usable${nb}`, brandTxt(X, "battery", rb, "/kWh", "Established makers; no formal tier list exists for batteries."), "Request: built-in BMS, UN38.3 and IEC 62619 certificates, cycle-life warranty in writing."],
  ];
}
function equip(S: any, X: Ctx, cat: Catalog): string[][] {
  if (!S.prod) return equipG(S, X);
  const { p, inv, b, u } = S.prod;
  const t1 = T1.some((x) => (p.brand || "").toLowerCase().includes(x));
  const g = equipG(S, X);
  return [
    ["Solar panels", `${S.n} × ${p.brand} ${p.model}, ${p.wp} Wp = ${P1(S.kwp)} kWp`, t1 ? `${p.brand} is on BloombergNEF’s Q2 2026 Tier 1 module list.` : `${p.brand} was not found on the Tier 1 list we verified; confirm bankability before purchase.`, g[0][3]],
    ["Inverter", `${inv.brand} ${inv.model}, ${inv.kw} kW (${inv.kw} kVA at unity power factor)${inv.maxpv ? `, max PV input ${inv.maxpv} kWp` : ""}`, `Selected from current market availability (catalogue dated ${cat.date || "not set"}).`, g[1][3]],
    ["Lithium battery", `${u} × ${b.brand} ${b.model} (${b.kwh} kWh each) = ${P1(u * b.kwh)} kWh nominal`, "Compatible with the selected inverter per the catalogue.", g[2][3]],
  ];
}

/* ================================================================== */
/* Questionnaire definition                                            */
/* ================================================================== */
interface Form {
  loc: string; beds: string; hh: string; bill: string; grid: string; usage: string; outage: string;
  apps: Record<string, number>; motx: string; sys: string; hrs: string; goal: string; exist: string; roof: string;
  when: string; svc: string; cty: string; ctc: string; nm: string; ph: string; em: string; cs: boolean;
}
const F0: Form = { loc: "", beds: "", hh: "", bill: "", grid: "", usage: "", outage: "", apps: {}, motx: "", sys: "", hrs: "", goal: "", exist: "", roof: "", when: "", svc: "", cty: "", ctc: "", nm: "", ph: "", em: "", cs: false };

type Opt = [string, string];
const RQ: { k: keyof Form; step: number; label: string; opts: Opt[] }[] = [
  { k: "beds", step: 0, label: "How many bedrooms do you have?", opts: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5 or more"]] },
  { k: "hh", step: 0, label: "How many people live in the household?", opts: [["2", "1 to 2"], ["5", "3 to 5"], ["8", "6 to 8"], ["9", "More than 8"]] },
  { k: "grid", step: 1, label: "Do you have electricity from the national grid (KPLC)?", opts: [["yes", "Yes, grid electricity is available"], ["none", "No, the property is off-grid"], ["unreliable", "Yes, but supply is unreliable"]] },
  { k: "usage", step: 1, label: "When do you use most of your electricity?", opts: [["day", "Mostly daytime"], ["night", "Mostly nighttime"], ["both", "Both daytime and nighttime"], ["ns", "Not sure"]] },
  { k: "sys", step: 3, label: "Which solar system would you prefer?", opts: [["h", "Hybrid solar system"], ["o", "Off-grid solar system"], ["ns", "Not sure: use hybrid"]] },
  { k: "hrs", step: 3, label: "How many hours of battery backup would you like?", opts: [["6", "6 hours"], ["12", "12 hours"], ["24", "24 hours"]] },
  { k: "goal", step: 3, label: "What is your main reason for installing solar?", opts: [["both", "Reduce bills and provide backup"], ["bill", "Reduce electricity bills"], ["backup", "Backup during power outages"], ["dep", "Reduce dependence on grid electricity"], ["full", "Full energy independence"]] },
  { k: "exist", step: 3, label: "Do you already have a solar system?", opts: [["no", "No"], ["full", "Yes"], ["help", "No, I need help sourcing"]] },
  { k: "roof", step: 3, label: "What is your roof type or intended installation location?", opts: [["conc", "Concrete or tile roof"], ["metal", "Mabati / metal roof"], ["ground", "Ground-mounted installation"], ["ns", "Not sure"]] },
  { k: "when", step: 4, label: "When are you planning to install?", opts: [["now", "Immediately"], ["6", "Within 6 months"], ["res", "Just researching"]] },
  { k: "svc", step: 4, label: "What service are you interested in?", opts: [["sup", "Equipment supply and installation"], ["eq", "Equipment supply only"], ["des", "Design and consultation"], ["assess", "Just an assessment"]] },
  { k: "cty", step: 4, label: "Would you like us to contact you in case you are interested?", opts: [["yes", "Yes"], ["no", "No"]] },
  { k: "ctc", step: 4, label: "If yes, how would you prefer us to contact you?", opts: [["wa", "WhatsApp"], ["call", "Phone call"], ["mail", "Email"]] },
];

function getQ(f: Form) {
  const c = f.cty === "yes";
  return {
    ...f, bill: +f.bill || 0, outage: +f.outage || 0, loc: f.loc.trim(),
    nm: c ? f.nm.trim() : "", ph: c ? f.ph.trim() : "", em: c ? f.em.trim() : "",
    apps: MOT.filter((m) => f.apps[m.id] !== undefined).map((m) => ({ id: m.id, nm: m.n, n: Math.max(1, f.apps[m.id] || 1), W: m.W })),
  };
}

function buildI(q: any, A: Dict) {
  const none = q.grid === "none";
  let run0 = 0, big = 0;
  q.apps.forEach((a: any) => { run0 += (a.n * a.W) / 1000; big = Math.max(big, a.W / 1000); });
  const z = psh(q.loc);
  const d = ((q.bill / A.tariff) * 12) / 365;
  const day = ({ day: 0.7, night: 0.3, both: 0.5, ns: 0.5 } as Dict)[q.usage] || 0.5;
  const hrs = +q.hrs || 12;
  const base = (d / 24) * A.peak;
  const run = Math.max(base, run0), surge = run + 2 * big;
  const peak = run0 > 0 ? Math.max(run, surge / 2) : base;
  const ids = q.apps.map((a: any) => a.id);
  const nt: string[] = [];
  nt.push(`Panel capacity includes a ${A.pmargin}x design margin on the calculated requirement. Savings are still capped at the share of your bill the system is designed to cover, so the margin adds resilience (cloudy days, faster battery charging, degradation) rather than extra savings.`);
  if (none) nt.push("No grid connection: an off-grid system is required. Hybrid figures are shown for reference only and do not apply to you.");
  nt.push(run0 > 0 ? `Motor-driven appliances: ${q.apps.map((a: any) => a.nm + " x " + a.n).join(", ")} (typical Kenyan wattage, starting power x3). Estimated running load ${P1(run)} kW. Starting power is taken as 3 times the running power of the largest motor, giving a surge demand of about ${P1(surge)} kW. The inverter is sized so its continuous rating is at least half of that surge demand, assuming roughly double short-term surge capacity. Confirm the surge rating and duration at quotation.` : `No motor-driven appliances were selected, so the inverter is sized from your average load with a typical peak factor of ${A.peak}.`);
  if (ids.includes("ac")) nt.push("Fixed-speed air conditioners have a high starting surge. Inverter-type units or soft starters can reduce the inverter size.");
  if (q.outage > 0 && !none) nt.push(`You report about ${q.outage} power outage(s) a month; the battery is sized for ${hrs} hours of backup.`);
  if (q.exist === "help") nt.push("You asked for help sourcing or selecting solar equipment: our team can advise and quote matched equipment.");
  if (!["no", "help"].includes(q.exist)) nt.push("You have existing solar equipment. It is not credited in these figures; a consultation should review what can be reused.");
  if (q.grid === "unreliable") nt.push("Unreliable grid: a hybrid system keeps the grid as a charging and backup source.");
  nt.push(({ conc: "Concrete or tile roof: confirm fixing method and waterproofing.", metal: "Mabati roof: check sheet condition and fixing method.", ground: "Ground mounting needs space and a secure area, and usually raises installation cost because of the metal mounting structure and foundations (not priced here).", ns: "Roof type unknown: a site visit will confirm suitability." } as Dict<string>)[q.roof] || "");
  return { run, surge, peakO: peak, peak, bill: q.bill, loc: q.loc, psh: z.v, zone: z.z, E: (d * 365) / 12, d, f: 1, hrs, day, Ea: 0, Eb: d, q, sched: [] as string[][], notes: nt.filter(Boolean), _d: {} as any };
}

/* ================================================================== */
/* CSV helpers (admin)                                                 */
/* ================================================================== */
type FLDT = [string, string, boolean?][];
const FLD: Record<PT, FLDT> = {
  panel: [["brand", "Brand"], ["model", "Model"], ["wp", "Capacity (W)"], ["price", "Unit price (KES)"], ["warranty", "Product warranty (years)"], ["perfw", "Performance warranty (years)"], ["ip", "IP rating", true], ["eff", "Efficiency (%)", true], ["vmp", "Vmp (V)", true], ["imp", "Imp (A)", true], ["voc", "Voc (V)", true], ["isc", "Isc (A)", true]],
  inverter: [["brand", "Brand"], ["model", "Model"], ["kw", "Capacity (kW)"], ["phase", "Phase"], ["type", "Type"], ["ip", "IP rating"], ["warranty", "Warranty (years)"], ["price", "Unit price (KES)"], ["maxpv", "Max PV input (kWp)", true], ["maxdc", "Max DC voltage (V)", true], ["mpptmin", "MPPT min voltage (V)", true], ["mpptmax", "MPPT max voltage (V)", true], ["mppts", "Number of MPPTs", true], ["maxi", "Max input current per MPPT (A)", true], ["battv", "Battery voltage (V or range)", true], ["proto", "Communication protocol", true]],
  battery: [["brand", "Brand"], ["model", "Model"], ["kwh", "Capacity (kWh)"], ["chem", "Battery type"], ["warranty", "Warranty (years)"], ["cycles", "Cycle life (cycles)"], ["ip", "IP rating"], ["price", "Unit price (KES)"], ["usable", "Usable capacity (kWh)", true], ["volt", "Nominal voltage (V)", true], ["maxkw", "Max discharge power (kW)", true], ["maxpar", "Max units in parallel", true], ["proto", "Communication protocol", true]],
};
const SEL: Record<string, Opt[]> = { phase: [["single", "Single-phase"], ["three", "Three-phase"]], type: [["hybrid", "Hybrid"], ["offgrid", "Off-grid"]], chem: [["Lithium", "Lithium"], ["Other", "Other"]] };
const TT: Dict<string> = { panel: "Solar panels", inverter: "Inverters", battery: "Batteries" };
const MAINK: Dict<string> = { panel: "wp", inverter: "kw", battery: "kwh" };
const MAINU: Dict<string> = { panel: "W", inverter: "kW", battery: "kWh" };
const TXT = ["brand", "model", "phase", "type", "chem", "status", "ip", "proto", "battv"];
const ALS: Dict<string[]> = { wp: ["watts", "power", "capacity", "panelcapacity"], kw: ["capacity", "power", "size", "ratedoutput"], kwh: ["capacity", "storage", "size", "nominalcapacity"], price: ["unitprice", "pricekes", "cost", "kes", "price"], warranty: ["productwarranty", "warrantyyears"], perfw: ["performancewarranty", "performance"], cycles: ["cyclelife", "cycles"], chem: ["batterytype", "type"], ip: ["iprating"], status: ["availability", "status"], phase: ["phases"], type: ["systemtype", "invertertype"] };
const nk = (x: any) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function nrm(t: PT, o: Item) {
  if (!STS.includes(o.status)) o.status = "In stock";
  if (t === "inverter") {
    o.type = /off/i.test(o.type) ? "offgrid" : /both/i.test(o.type) ? "both" : "hybrid";
    o.phase = /3|three/i.test(o.phase) ? "three" : "single";
  }
  if (t === "battery") o.chem = /lithium|li-?ion|lfp|lifepo/i.test(o.chem || "lithium") ? "Lithium" : "Other";
}
function parseCSV(t: string, dl = ",") {
  const rows: string[][] = [];
  let r: string[] = [], c = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === dl) { r.push(c); c = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; r.push(c); rows.push(r); r = []; c = ""; }
    else c += ch;
  }
  if (c || r.length) { r.push(c); rows.push(r); }
  return rows.filter((x) => x.some((y) => y.trim()));
}
function csvImport(t: PT, txt: string, cat: Catalog): string {
  txt = String(txt || "").replace(/^\uFEFF/, "");
  const first = txt.split(/\r?\n/)[0] || "";
  const dl = [",", ";", "\t"].map((c) => [c, first.split(c).length] as [string, number]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = parseCSV(txt, dl);
  if (rows.length < 2) return "No rows found. The file needs a header row and at least one product row.";
  const hd = rows[0].map(nk), col: Dict = {};
  (FLD[t] as [string, string, boolean?][]).concat([["status", "Availability"]]).forEach((f) => {
    const c = [nk(f[0]), nk(f[1]), nk(f[1].replace(/\(.*?\)/g, "")), ...(ALS[f[0]] || []).map(nk)];
    const i = hd.findIndex((h) => c.includes(h));
    if (i >= 0) col[f[0]] = i;
  });
  const miss = ["brand", "model", MAINK[t]].filter((k) => !(k in col));
  if (miss.length) return "Could not find these columns in the header row: " + miss.join(", ") + '. Use "Download template" to get the right headings.';
  let n = 0, sk = 0;
  rows.slice(1).forEach((r) => {
    const o: Item = { upd: today() };
    for (const k in col) {
      let v = (r[col[k]] || "").trim();
      if (!TXT.includes(k)) { const m = v.replace(/,/g, "").match(/\d+(\.\d+)?/); v = m ? m[0] : ""; }
      o[k] = v;
    }
    nrm(t, o);
    if (o.brand && o.model && +o[MAINK[t]] > 0) { cat.items[t].push(o); n++; } else sk++;
  });
  return n + " product(s) imported" + (sk ? ", " + sk + " row(s) skipped (missing brand, model or size)" : "") + ".";
}
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ================================================================== */
/* Small UI pieces                                                     */
/* ================================================================== */
const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(" ");
const CARD = "card p-4 sm:p-5";
const KPI = "rounded-xl bg-secondary-soft p-3";
const TH = "bg-secondary-soft px-2.5 py-2 text-left align-top text-[12px] font-semibold text-secondary";
const TD = "border-b border-line px-2.5 py-2 align-top text-[13px] text-secondary";

function Badge({ pay }: { pay: number | null }) {
  const r = rate(pay);
  return <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white" style={{ background: r.c }}>{r.t}</span>;
}
function RateNote({ pay }: { pay: number | null }) {
  const r = rate(pay);
  return (
    <p className="mt-3 rounded-md bg-secondary-soft px-3 py-2 text-[13px]" style={{ borderLeft: `4px solid ${r.c}` }}>
      <b>Investment rating: {r.t}</b> (based on payback). {r.m}
    </p>
  );
}
function Kpi({ l, v, u }: { l: string; v: React.ReactNode; u?: React.ReactNode }) {
  return (
    <div className={KPI}>
      <small className="text-[11px] text-muted">{l}</small>
      <b className="block text-base sm:text-lg">{v}</b>
      {u ? <small className="mt-1 block text-[11px] text-muted">{u}</small> : null}
    </div>
  );
}
function Table({ children }: { children: React.ReactNode }) {
  return <div className="w-full overflow-x-auto"><table className="w-full border-collapse">{children}</table></div>;
}
function NumField({ value, onCommit, className, step = "any" }: { value: number; onCommit: (v: number) => void; className?: string; step?: string }) {
  const [t, setT] = useState(String(value));
  useEffect(() => { if (parseFloat(t) !== value) setT(String(value)); /* eslint-disable-next-line */ }, [value]);
  return <input className={className || "input"} type="number" step={step} value={t} onChange={(e) => { setT(e.target.value); const v = parseFloat(e.target.value); if (v > 0) onCommit(v); }} />;
}

function Chart({ id, title, labels, series, mx = 12 }: { id: string; title: string; labels: (string | number)[]; series: { n: string; c: string; t: "bar" | "line"; d: number[] }[]; mx?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify([title, labels, series]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !cv.parentElement) return;
    const draw = () => {
      const W = cv.parentElement!.clientWidth || 460, H = 270, q = 2;
      cv.width = W * q; cv.height = H * q;
      const c = cv.getContext("2d");
      if (!c) return;
      c.scale(q, q); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      const l = 56, r = 10, t = 34, b = 26, all = series.flatMap((s) => s.d);
      const mn = Math.min(0, ...all), mxv = Math.max(...all) * 1.08 || 1;
      const y = (v: number) => t + ((mxv - v) / (mxv - mn || 1)) * (H - t - b);
      const n = labels.length, gw = (W - l - r) / n;
      c.fillStyle = "#0d2818"; c.textAlign = "left"; c.font = "bold 12px sans-serif"; c.fillText(title, 8, 16); c.font = "11px sans-serif";
      const fm = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + "k" : String(Math.round(v)));
      for (let i = 0; i <= 4; i++) {
        const v = mn + ((mxv - mn) * i) / 4;
        c.strokeStyle = "#e3ebe6"; c.beginPath(); c.moveTo(l, y(v)); c.lineTo(W - r, y(v)); c.stroke();
        c.fillStyle = "#5b6b61"; c.textAlign = "right"; c.fillText(fm(v), l - 5, y(v) + 4);
      }
      c.strokeStyle = "#5b6b61"; c.beginPath(); c.moveTo(l, y(0)); c.lineTo(W - r, y(0)); c.stroke();
      c.textAlign = "center";
      const st = Math.ceil(n / mx);
      labels.forEach((x, i) => { if (i % st === 0) { c.fillStyle = "#5b6b61"; c.fillText(String(x), l + gw * (i + 0.5), H - 9); } });
      const bars = series.filter((s) => s.t === "bar"), bw = (gw * 0.72) / (bars.length || 1);
      bars.forEach((s, k) => { c.fillStyle = s.c; s.d.forEach((v, i) => { const x = l + gw * i + gw * 0.14 + k * bw; c.fillRect(x, Math.min(y(v), y(0)), bw * 0.92, Math.abs(y(v) - y(0))); }); });
      series.filter((s) => s.t === "line").forEach((s) => { c.strokeStyle = s.c; c.lineWidth = 2.5; c.beginPath(); s.d.forEach((v, i) => { const x = l + gw * (i + 0.5); i ? c.lineTo(x, y(v)) : c.moveTo(x, y(v)); }); c.stroke(); c.lineWidth = 1; });
      let lx = l;
      series.forEach((s) => { c.fillStyle = s.c; c.fillRect(lx, 22, 10, 8); c.fillStyle = "#0d2818"; c.textAlign = "left"; c.fillText(s.n, lx + 14, 30); lx += c.measureText(s.n).width + 34; });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv.parentElement);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <div className="min-w-0"><canvas id={id} ref={ref} className="w-full rounded-lg border border-line bg-white" /></div>;
}

/* ================================================================== */
/* PDF                                                                 */
/* ================================================================== */
async function makePdf(rep: Rep, cat: Catalog, aq: AQ) {
  const { jsPDF } = await import("jspdf");
  const { I, h, o, rec, pref, S, L, X } = rep, A = X.A;
  const doc: any = new jsPDF({ unit: "mm", format: "a4" });
  let y = 0;
  const M = 15, PW = 180;
  const pg = () => { doc.addPage(); y = 20; };
  const nd = (x: number) => { if (y + x > 278) pg(); };
  const clean = (s: any) => String(s).replace(/[×]/g, "x").replace(/[’]/g, "'").replace(/[÷]/g, "/").replace(/[·]/g, "|").replace(/[–—]/g, "-");
  const H = (t: string) => { nd(16); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(13, 40, 24); doc.text(clean(t), M, y); y += 2; doc.setDrawColor(245, 197, 24); doc.setLineWidth(0.6); doc.line(M, y, M + PW, y); y += 6; };
  const Pp = (t: string, sz = 9.5, b = false) => { doc.setFont("helvetica", b ? "bold" : "normal"); doc.setFontSize(sz); doc.setTextColor(40); const l = doc.splitTextToSize(clean(t), PW); nd(l.length * 4.7); doc.text(l, M, y); y += l.length * 4.7 + 2; };
  const Tb = (rs: any[][], cw: number[], hd: boolean) => {
    rs.forEach((r, i) => {
      doc.setFontSize(8.5);
      const ls = r.map((c, j) => doc.splitTextToSize(clean(c), cw[j] - 3));
      const hh = Math.max(...ls.map((x: any[]) => x.length)) * 3.9 + 3;
      nd(hh);
      if (hd && i === 0) { doc.setFillColor(13, 40, 24); doc.rect(M, y, PW, hh, "F"); doc.setTextColor(255); doc.setFont("helvetica", "bold"); }
      else { if (i % 2) { doc.setFillColor(238, 245, 240); doc.rect(M, y, PW, hh, "F"); } doc.setTextColor(40); doc.setFont("helvetica", "normal"); }
      let x = M + 1.5;
      ls.forEach((l: any, j: number) => { doc.text(l, x, y + 4.2); x += cw[j]; });
      y += hh;
    });
    y += 4;
  };
  const img = (id: string): [string, number] => { const c = document.getElementById(id) as HTMLCanvasElement; return [c.toDataURL("image/png"), ((PW * c.height) / c.width) * 0.62]; };

  doc.setFillColor(13, 40, 24); doc.rect(0, 0, 210, 52, "F"); doc.setFillColor(245, 197, 24); doc.rect(0, 52, 210, 2.5, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(26); doc.text("FUZIO GORILLA", M, 25);
  doc.setFontSize(14); doc.setFont("helvetica", "normal"); doc.text("Fuzio Solar Intelligence | Solar Investment Report", M, 35);
  doc.setFontSize(9);
  doc.text(clean("Prepared " + new Date().toLocaleDateString("en-GB") + "  |  Prepared for: " + (I.q.nm || "Customer") + "  |  Location: " + I.loc + "  |  Monthly bill: KES " + K(I.bill) + "  |  Preferred: " + N(pref)), M, 43, { maxWidth: 180 });
  doc.text("Report ID FG-" + Date.now().toString(36).toUpperCase() + "  |  Prices as of " + (cat.date || "not dated"), M, 50);
  y = 66;

  H("1. Summary");
  Tb([["Measure", "Result"], ["Monthly / daily consumption", K(I.E) + " kWh / " + P1(I.d) + " kWh (at KES " + A.tariff + "/kWh)"], ["Solar capacity", P1(S.kwp) + " kWp (" + S.n + " panels)"], ["Inverter", S.inv + " kW (" + S.inv + " kVA at unity PF)"], ["Lithium battery", P1(S.bat) + " kWh nominal (" + P1(S.usable) + " kWh usable)"], ...finRows(S, I, A).map((r) => [r[0], r[2] ? r[1] + "\n" + r[2] : r[1]])], [48, 132], true);
  H("2. Recommended equipment (" + N(pref) + ")");
  Tb([["Item", "Size", "Brands", "Specifications to request"], ...equip(S, X, cat)], [24, 40, 56, 60], true);
  Pp("Module brands appear on BloombergNEF's Q2 2026 Tier 1 list (a bankability indicator, not a quality certificate). No formal tier list exists for inverters and batteries; brands are established makers. Final models are confirmed at quotation.", 8.5);
  H("3. Charts");
  [["c1", "c2"], ["c3", "c4"]].forEach((p) => { const a = img(p[0]), b = img(p[1]); nd(a[1] + 4); doc.addImage(a[0], "PNG", M, y, PW / 2 - 2, a[1]); doc.addImage(b[0], "PNG", M + PW / 2 + 2, y, PW / 2 - 2, b[1]); y += a[1] + 4; });

  {
    const P = (s: any) => s.prod;
    const rr: string[][] = [
      ["Solar panels", ...L.map((s) => (P(s) ? `${s.n} x ${P(s).p.brand} ${P(s).p.model} (${P(s).p.wp} W) = ${P1(s.kwp)} kWp` : `${s.n} x ${A.panelW} W (generic) = ${P1(s.kwp)} kWp`))],
      ["Inverter", ...L.map((s) => (P(s) ? `${P(s).inv.brand} ${P(s).inv.model}, ${s.inv} kW` : `${s.inv} kW (generic)`))],
      ["Battery", ...L.map((s) => (P(s) ? `${s.units} x ${P(s).b.brand} ${P(s).b.model} (${P(s).b.kwh} kWh each) = ${P1(s.bat)} kWh` : `${s.bat} kWh (generic)`))],
      ["Availability", ...L.map((s) => (P(s) ? [P(s).p, P(s).inv, P(s).b].map((x: any) => x.status || "In stock").join(" / ") : "Confirmed at quotation"))],
      ["Equipment", ...L.map((s) => KS(s.eq))],
      ["Accessories (estimated)", ...L.map((s) => KS(s.acc))],
      ["Installation and commissioning", ...L.map((s) => KS(s.ins))],
      ["Total estimated price", ...L.map((s) => KS(s.capex))],
      ["Warranty (panel / inverter / battery)", ...L.map((s) => (P(s) ? `${wy(P(s).p.warranty)} / ${wy(P(s).inv.warranty)} / ${wy(P(s).b.warranty)}` : "To confirm"))],
      ["Battery cycle life", ...L.map((s) => (P(s) && P(s).b.cycles ? P(s).b.cycles + " cycles" : "Not stated"))],
      ["IP rating (panel / inverter / battery)", ...L.map((s) => (P(s) ? [P(s).p.ip, P(s).inv.ip, P(s).b.ip].map((x: any) => x || "n/s").join(" / ") : "To confirm"))],
      ["Payback", ...L.map((s) => PB(s.pay))],
      ["NPV", ...L.map((s) => KS(s.npv))],
      ["25-year net benefit", ...L.map((s) => KS(s.b25))],
      ["Why this option", ...L.map((s) => s.why || "Generic sizing from your requirements; models are matched at quotation.")],
    ];
    H("3b. Recommended system options");
    Tb([["", ...L.map((s) => s.label)], ...rr], [36, ...L.map(() => 144 / L.length)], true);
    Pp("Prices and availability last updated by Fuzio Gorilla on " + (cat.date || "a date not set") + "; availability is administrator-maintained and not independently verified live supplier stock.", 8.5);
  }
  {
    const a = adviceData(rep);
    H("3c. Ways to shorten your payback");
    a.tips.forEach((x) => Pp("- " + x.b + " " + x.t, 9));
    H("3d. Surplus solar energy");
    if (a.sur > 1) {
      Tb([["Measure", "Value"], ["Unused energy (produced but not used by your home)", K(a.mo) + " kWh/month"], ["Possible value if used", "KES " + K(a.val) + "/month at KES " + A.tariff + "/kWh"], ["Payback could drop by (simple estimate)", a.ps > 0.05 ? "about " + P1(a.ps) + " years" : "a little"]], [110, 70], true);
      Pp(a.biz.length ? "Daytime business ideas that fit your surplus (about " + P1(a.d) + " kWh a day):" : "Your surplus is below the smallest business load in our list, roughly 2 kWh a day.", 9.5, true);
      a.biz.forEach((b) => Pp(`- ${b.n}: ${b.lo}-${b.hi} kWh/day (${b.f ? "fits fully" : "fits at the low end"})`, 9));
      Pp("Estimate only. It assumes the extra power is used during the day. Check inverter and panel capacity with your installer before adding loads.", 8.5);
    } else Pp("Your system produces very little energy beyond what your home uses, so there is almost no surplus to put to work.", 9);
  }
  H("4. Hybrid versus off-grid");
  const c = (l: string, f: (s: any) => string) => [l, f(h), f(o)];
  Tb([["", "Hybrid", "Off-grid"], c("Solar", (s) => P1(s.kwp) + " kWp / " + s.n + " panels"), c("Inverter", (s) => s.inv + " kW"), c("Battery", (s) => P1(s.bat) + " kWh"), c("CAPEX", (s) => KS(s.capex)), c("Year-1 savings", (s) => KS(s.sy)), c("Payback", (s) => PB(s.pay)), c("NPV", (s) => KS(s.npv)), c("IRR", (s) => IR(s.irr)), c("LCOE KES/kWh", (s) => P1(s.lcoe)), c("10-yr net benefit", (s) => KS(s.b10)), c("25-yr net benefit", (s) => KS(s.b25))], [60, 60, 60], true);
  H("5. Recommendation: " + N(rec));
  Pp(recText(rep) + " " + (pref !== rec ? "You chose " + N(pref) + "; it remains workable but " + N(rec) + " scores better for the inputs given." : "This matches your preference."));
  H("6. Advantages, limitations and maintenance");
  (["h", "o"] as Sys[]).forEach((k) => { Pp(N(k) + " advantages", 9.5, true); PROS[k].forEach((x) => Pp("- " + x, 9)); Pp(N(k) + " limitations", 9.5, true); LIM[k].forEach((x) => Pp("- " + x, 9)); });
  Pp("Maintenance", 9.5, true); MAINT.forEach((x) => Pp("- " + x, 9));
  H("7. Assumptions and method");
  Pp(`Solar resource ${I.psh} kWh/kWp/day (${I.zone}); a regional planning value, verify with PVGIS or Global Solar Atlas. Consumption = bill / tariff, treating the whole bill as energy. Panel size is the calculated requirement multiplied by ${A.pmargin} (design margin). Hybrid solar is sized to cover ${Math.round(A.frac * 100)}% of consumption; off-grid PV also feeds the battery (90% round trip) with a ${Math.round((A.margin - 1) * 100)}% margin. Battery sized for ${I.hrs} hours at average load, ${A.dod * 100}% usable depth, ${A.eff * 100}% inverter efficiency. Inverter sized to ${A.peak}x average load or array/1.3, rounded to a standard size. Costs (planning rates, not a quotation): modules KES ${A.pv}/Wp, mounting and BOS KES ${A.bos}/Wp, inverter KES ${K(A.inv)}/kW, battery KES ${K(A.bat)}/kWh, installation ${A.lab}%. Excludes VAT, permits and financing. Tariff escalation ${A.esc}%/yr, degradation ${A.deg}%/yr, discount rate ${A.disc}%, O&M ${A.om}% of CAPEX escalating. Inverter replaced year 12; battery year 15 at 70% of cost. No grid export income. Generation shown without monthly seasonality.`, 8.5);
  H("8. Sensitivity analysis"); Tb([["Scenario", "Payback", "NPV", "IRR"], ...sens(rep)], [70, 35, 45, 30], true);
  H("9. Ways to acquire your system"); Tb([["Method", "Estimate and cautions"], ...acqRows(S, aq)], [45, 135], true);
  H("10. Glossary"); Tb([["Term", "Meaning"], ...GL], [40, 140], true);
  H("11. Notes and disclaimers"); DISC.forEach((x) => Pp("- " + x, 9));
  Pp("Equipment prices as of " + (cat.date || "date not set") + ". Data quality: only monthly bill and location were supplied; consumption is derived from bill and tariff.", 8.5);
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(120); doc.text("Fuzio Gorilla | Indicative planning estimate, not a quotation. Site survey required.   Page " + i + " of " + n, M, 290); }
  return doc.output("blob") as Blob;
}

/* ================================================================== */
/* Admin panel                                                         */
/* ================================================================== */
const SETF: [string, string][] = [["wa", "WhatsApp number (for quotation requests)"], ["coffee", "Coffee link or M-Pesa details (shown after the report)"], ["vat", "VAT note (e.g. Prices exclude VAT)"], ["till", "Payment till / paybill (only for gated reports)"], ["price", "Report price (KES, gated reports)"], ["ref", "Payment reference text"], ["codes", "Access codes, comma separated (gated reports)"]];

function AdminPanel({ cat, persist, msg }: { cat: Catalog; persist: (fn: (c: Catalog) => void, msg?: string) => void; msg: string }) {
  const [set, setSet] = useState<Dict<string>>(cat.set);
  const [asm, setAsm] = useState<Dict>({});
  const [nf, setNf] = useState<Record<PT, Item>>({ panel: {}, inverter: {}, battery: {} });
  const [ed, setEd] = useState<Record<PT, number>>({ panel: -1, inverter: -1, battery: -1 });
  const [csvMsg, setCsvMsg] = useState<Dict<string>>({});
  const [paste, setPaste] = useState<Dict<string>>({});
  const [err, setErr] = useState("");
  useEffect(() => setSet(cat.set), [cat.set]);
  const A = useMemo(() => mkA(cat, {}), [cat]);

  const saveAll = () => persist((c) => {
    c.set = { ...set };
    const as: Dict = {};
    ASMK.forEach((k) => { const v = asm[k] ?? A[k]; if (v > 0) as[k] = v; });
    c.asm = as;
  }, "Saved. Customers now see the new prices.");

  const field = (t: PT, f: [string, string, boolean?]) => (
    <div key={f[0]}>
      <label className="label">{f[1]}</label>
      {SEL[f[0]] ? (
        <select className="input" value={nf[t][f[0]] ?? SEL[f[0]][0][0]} onChange={(e) => setNf((p) => ({ ...p, [t]: { ...p[t], [f[0]]: e.target.value } }))}>
          {SEL[f[0]].map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}
        </select>
      ) : (
        <input className="input" value={nf[t][f[0]] ?? ""} onChange={(e) => setNf((p) => ({ ...p, [t]: { ...p[t], [f[0]]: e.target.value } }))} />
      )}
    </div>
  );
  const addProduct = (t: PT) => {
    const o: Item = { upd: today() };
    FLD[t].forEach((f) => { o[f[0]] = String(nf[t][f[0]] ?? (SEL[f[0]] ? SEL[f[0]][0][0] : "")).trim(); });
    o.status = nf[t].status || "In stock";
    nrm(t, o);
    if (!o.brand || !o.model || !(+o[MAINK[t]] > 0) || !(+o.price > 0)) { setErr("Enter brand, model, size and unit price."); return; }
    setErr("");
    const ix = ed[t];
    persist((c) => { if (ix >= 0) c.items[t][ix] = o; else c.items[t].push(o); }, ix >= 0 ? "Product updated." : "Product added.");
    setNf((p) => ({ ...p, [t]: {} })); setEd((p) => ({ ...p, [t]: -1 }));
  };
  const template = (t: PT) => {
    const fs = FLD[t].filter((f) => !f[2]);
    const ex: Record<PT, any[]> = { panel: ["LONGi", "Hi-MO 635", 635, 17000, 12, 25, "IP68"], inverter: ["Solis", "S6-EH1P6K", 6, 90000, 10, "IP65"], battery: ["Dyness", "Tower 12", 12.8, 200000, 10, 6000, "IP65"] };
    const e = ex[t];
    const sample = fs.map((f) => ({ brand: e[0], model: e[1], wp: e[2], kw: e[2], kwh: e[2], price: e[3], warranty: e[4], perfw: 25, cycles: e[5], ip: e[e.length - 1], phase: "single", type: "hybrid", chem: "Lithium" } as Dict<any>)[f[0]] ?? "");
    const csv = fs.map((f) => f[1]).concat(["Availability"]).join(",") + "\n" + sample.concat(["In stock"]).join(",") + "\n";
    downloadBlob(new Blob([csv], { type: "text/csv" }), `fuzio-${t}-template.csv`);
  };
  const doCsv = (t: PT, txt: string) => {
    let m = "";
    persist((c) => { m = csvImport(t, txt, c); }, undefined);
    setCsvMsg((p) => ({ ...p, [t]: m }));
  };

  return (
    <section className={CARD}>
      <h2 className="heading-2 mb-1">Administration (editors only)</h2>
      <p className="text-small mb-3">Manage products, prices, availability and compatibility. Saving updates every customer’s report.</p>
      <h3 className="heading-3 mb-2">Contact, payment and support</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SETF.map(([k, l]) => (<div key={k}><label className="label">{l}</label><input className="input" value={set[k] || ""} onChange={(e) => setSet((p) => ({ ...p, [k]: e.target.value }))} /></div>))}
      </div>
      <h3 className="heading-3 mb-2 mt-5">Sizing and pricing assumptions (apply to all customers)</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ASMK.map((k) => { const a = AL.find((x) => x[0] === k)!; return (<div key={k}><label className="label">{a[1]}</label><NumField value={asm[k] ?? A[k]} onCommit={(v) => setAsm((p) => ({ ...p, [k]: v }))} /></div>); })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={saveAll}>Save prices</button>
        <span className="text-small">{msg}</span>
      </div>

      <h3 className="heading-3 mb-1 mt-6">Product catalogue</h3>
      <p className="text-small mb-3"><b>Last catalogue update: {cat.date || "not yet saved"}.</b> Out of stock and discontinued products are never recommended. Panels, inverters and batteries are matched by the compatibility section below.</p>
      {err && <p className="mb-2 text-[13px] font-semibold text-red-700">{err}</p>}
      {(["panel", "inverter", "battery"] as PT[]).map((t) => (
        <details key={t} className="mb-2 rounded-lg border border-line px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold">{TT[t]} ({cat.items[t].length})</summary>
          <div className="mt-3 space-y-2">
            {cat.items[t].map((i, x) => (
              <div key={x} className="flex flex-wrap items-center gap-2 rounded-lg bg-primary-muted p-2 text-[13px]">
                <b className="min-w-0 flex-1 basis-40">{i.brand} {i.model} <span className="font-normal text-muted">{i[MAINK[t]]} {MAINU[t]}</span></b>
                <select className="input !w-auto" value={i.status || "In stock"} onChange={(e) => persist((c) => { c.items[t][x].status = e.target.value; c.items[t][x].upd = today(); })}>{STS.map((s) => <option key={s}>{s}</option>)}</select>
                <input className="input !w-32" type="number" placeholder="Price KES" defaultValue={i.price || ""} onBlur={(e) => { if (e.target.value !== String(i.price || "")) persist((c) => { c.items[t][x].price = e.target.value; c.items[t][x].upd = today(); }); }} />
                <button type="button" className="btn-outline btn-sm" onClick={() => { setNf((p) => ({ ...p, [t]: { ...i } })); setEd((p) => ({ ...p, [t]: x })); }}>Edit</button>
                <button type="button" className="btn-outline btn-sm" onClick={() => persist((c) => { c.items[t].splice(x, 1); })}>Delete</button>
                <span className="text-small">updated {i.upd || "n/a"}</span>
              </div>
            ))}
            {!cat.items[t].length && <p className="text-small">None added yet.</p>}
          </div>
          <h4 className="mb-2 mt-4 text-[13px] font-semibold text-muted">{ed[t] >= 0 ? `Editing ${nf[t].brand || ""} ${nf[t].model || ""}` : "Add a product"}</h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FLD[t].filter((f) => !f[2]).map((f) => field(t, f))}
            <div><label className="label">Availability</label><select className="input" value={nf[t].status || "In stock"} onChange={(e) => setNf((p) => ({ ...p, [t]: { ...p[t], status: e.target.value } }))}>{STS.map((s) => <option key={s}>{s}</option>)}</select></div>
          </div>
          <details className="mt-3 rounded-lg border border-line px-3 py-2">
            <summary className="cursor-pointer text-[13px] font-semibold">Optional technical details (background checks only)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{FLD[t].filter((f) => f[2]).map((f) => field(t, f))}</div>
          </details>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => addProduct(t)}>{ed[t] >= 0 ? "Update" : "Save"} {TT[t].toLowerCase()} product</button>
            {ed[t] >= 0 && <button type="button" className="btn-outline btn-sm" onClick={() => { setNf((p) => ({ ...p, [t]: {} })); setEd((p) => ({ ...p, [t]: -1 })); }}>Cancel edit</button>}
          </div>
          <h4 className="mb-1 mt-4 text-[13px] font-semibold text-muted">Bulk upload (CSV)</h4>
          <p className="text-small mb-2">Use the template so the column headings match. Excel: Save As, CSV.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-outline btn-sm" onClick={() => template(t)}>Download template</button>
            <input type="file" accept=".csv,.txt,text/csv" className="text-[12px]" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) fl.text().then((txt) => doCsv(t, txt)).catch((er) => setCsvMsg((p) => ({ ...p, [t]: "Could not read the file: " + er.message }))); e.target.value = ""; }} />
          </div>
          <p className="text-small mb-1 mt-2">Or paste rows here (including the header row):</p>
          <textarea className="input" rows={3} value={paste[t] || ""} onChange={(e) => setPaste((p) => ({ ...p, [t]: e.target.value }))} />
          <p className="mt-2 flex flex-wrap items-center gap-3"><button type="button" className="btn-outline btn-sm" onClick={() => doCsv(t, paste[t] || "")}>Import pasted rows</button><b className="text-small">{csvMsg[t]}</b></p>
        </details>
      ))}

      <h3 className="heading-3 mb-1 mt-6">Brand compatibility</h3>
      <p className="text-small mb-2">For each inverter, tick the batteries it works with. Only ticked combinations are ever recommended.</p>
      {cat.items.inverter.map((v) => {
        const k = v.brand + "|" + v.model, cp = cat.compat[k] || [];
        return (
          <details key={k} className="mb-2 rounded-lg border border-line px-3 py-2">
            <summary className="cursor-pointer text-[13px] font-semibold">{v.brand} {v.model} ({cp.length} compatible)</summary>
            <div className="mt-2 grid gap-1 sm:grid-cols-2">
              {cat.items.battery.map((b) => { const bk = b.brand + "|" + b.model; return (<label key={bk} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={cp.includes(bk)} onChange={(e) => persist((c) => { const q = new Set(c.compat[k] || []); e.target.checked ? q.add(bk) : q.delete(bk); c.compat[k] = [...q]; })} /> {b.brand} {b.model}</label>); })}
              {!cat.items.battery.length && <p className="text-small">Add batteries first.</p>}
            </div>
          </details>
        );
      })}
      {!cat.items.inverter.length && <p className="text-small">Add inverters first.</p>}
    </section>
  );
}

/* ================================================================== */
/* Main component                                                      */
/* ================================================================== */
export default function Assessment({ admin = false, gated = false, loadCatalog, saveCatalog, storageKey = "fuzio-catalog" }: AssessmentProps) {
  const [cat, setCat] = useState<Catalog>(DEFAULT_CAT);
  const catRef = useRef(cat);
  catRef.current = cat;
  const [userA, setUserA] = useState<Dict>({});
  const [adminMsg, setAdminMsg] = useState("");
  const [f, setF] = useState<Form>(F0);
  const [step, setStep] = useState(0);
  const [msg, setMsg] = useState("");
  const [report, setReport] = useState<{ q: any; at: number } | null>(null);
  const [sel, setSel] = useState(0);
  const [aq, setAq] = useState<AQ>({ save: "20000", rate: "15", term: "36" });
  const [unlocked, setUnlocked] = useState(!gated);
  const [code, setCode] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [pdfMsg, setPdfMsg] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  const resRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);

  /* catalogue load */
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let j: Partial<Catalog> | null = null;
        if (loadCatalog) j = await loadCatalog();
        else { const s = localStorage.getItem(storageKey); if (s) j = JSON.parse(s); }
        if (live && j) setCat(normCat(j));
      } catch { /* keep defaults */ }
    })();
    return () => { live = false; };
  }, [loadCatalog, storageKey]);

  const persist = useCallback(async (fn: (c: Catalog) => void, m?: string) => {
    const next: Catalog = normCat(JSON.parse(JSON.stringify(catRef.current)));
    fn(next);
    next.date = today();
    catRef.current = next;
    setCat(next);
    let out = m || "Saved. Customers now see the updated catalogue.";
    try {
      if (saveCatalog) await saveCatalog(next);
      else { localStorage.setItem(storageKey, JSON.stringify(next)); if (!m) out = "Saved on this device."; }
    } catch (e: any) { out = "Could not save: " + (e?.message || e); }
    setAdminMsg(out);
  }, [saveCatalog, storageKey]);

  const A = useMemo(() => mkA(cat, userA), [cat, userA]);
  const X = useMemo<Ctx>(() => ({ A, CAT: cat }), [A, cat]);
  const set = <k extends keyof Form>(k: k, v: Form[k]) => setF((p) => ({ ...p, [k]: v }));
  const none = f.grid === "none";

  useEffect(() => { if (none && f.sys !== "o") setF((p) => ({ ...p, sys: "o" })); }, [none, f.sys]);
  useEffect(() => { if (firstStep.current) { firstStep.current = false; return; } topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [step]);
  useEffect(() => { if (report) resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [report]);

  const visible = (k: keyof Form) => (k === "ctc" ? f.cty === "yes" : true);

  const generate = () => {
    const q = getQ(f);
    if (!q.loc) { setStep(0); return setMsg("Please enter the property location."); }
    const un = RQ.find((r) => visible(r.k) && !(f[r.k] as string));
    if (un) { setStep(un.step); return setMsg("Please answer: " + un.label); }
    if (!(q.bill >= 1000)) { setStep(1); return setMsg("Enter your average monthly electricity bill (at least KES 1,000). With no grid supply, enter what you spend on electricity, generator fuel or charging."); }
    if (q.cty === "yes" && (!q.nm || !(q.ph || q.em))) { setStep(4); return setMsg("Please enter your full name and a phone number or email address so we can contact you."); }
    if (!q.cs) return setMsg("Please tick the consent box to continue.");
    setMsg(""); setSel(0); setReport({ q, at: Date.now() });
  };

  /* report model */
  const I = useMemo(() => (report ? buildI(report.q, A) : null), [report, A]);
  const rep = useMemo<Rep | null>(() => {
    if (!I) return null;
    const q = I.q, nn = q.grid === "none";
    const h = calc("h", I, X, 1, 1, undefined, sel), o = calc("o", I, X, 1, 1, undefined, sel);
    const rec: Sys = nn || q.goal === "full" ? "o" : "h";
    const hrs = I.hrs;
    const why = rec === "h"
      ? `Because you have grid supply, hybrid is recommended: it costs ${KS(o.capex - h.capex)} less upfront and keeps the grid as a fallback on cloudy days. ${o.npv > h.npv ? `Off-grid shows a higher NPV on paper (${KS(o.npv - h.npv)}) because it removes the whole bill, but it has no fallback beyond ${hrs} hours of storage.` : "Off-grid also scores lower on NPV."}`
      : nn ? "You have no grid connection, so a hybrid system does not apply: an off-grid system with battery storage is the suitable design." : "You want full energy independence, so off-grid is recommended. It needs a larger array and battery and has no grid fallback on cloudy days; a generator can be added.";
    const pref: Sys = nn ? "o" : q.sys === "o" ? "o" : "h";
    const S = pref === "h" ? h : o, T = pref === "h" ? o : h;
    const n = Math.max(1, designs(pref, I, X).opts.length);
    const L = Array.from({ length: n }, (_, k) => calc(pref, I, X, 1, 1, undefined, k));
    const TH = calc(pref, I, X, 1, 1, undefined, 0, true);
    return { I, h, o, rec, why, pref, S, T, L, TH, X, sel };
  }, [I, X, sel]);

  const doPdf = async () => {
    if (!rep) return;
    setPdfMsg("Preparing PDF…");
    try { const blob = await makePdf(rep, cat, aq); downloadBlob(blob, "Fuzio-Gorilla-Solar-Report.pdf"); setPdfMsg("PDF saved."); }
    catch (e: any) { setPdfMsg("Could not create the PDF: " + (e?.message || e)); }
  };

  /* -------- questionnaire render helpers -------- */
  const rg = (k: keyof Form, nod?: boolean) => {
    const r = RQ.find((x) => x.k === k)!;
    if (!visible(k)) return null;
    const opts = k === "sys" && none ? r.opts.filter((o) => o[0] !== "h") : r.opts;
    return (
      <div className="my-4" key={k}>
        <label className="label !normal-case !tracking-normal text-[13px]">{r.label}</label>
        <div className="flex flex-wrap gap-2">
          {opts.map((o) => (
            <label key={o[0]} className="inline-flex cursor-pointer items-center rounded-lg border border-line px-3 py-2 text-[13px] has-[:checked]:border-secondary has-[:checked]:bg-secondary-soft has-[:checked]:font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-tertiary">
              <input type="radio" className="sr-only" name={k as string} value={o[0]} checked={f[k] === o[0]} onChange={() => set(k, o[0] as any)} />
              {o[1]}
            </label>
          ))}
        </div>
      </div>
    );
  };
  const sv = (k: string) => cat.set[k] || "";
  const estimate = +f.bill >= 1000 ? `Estimated consumption at KES ${A.tariff}/kWh: about ${K(+f.bill / A.tariff)} kWh a month` : "";
  const progress = ((step + 1) / 5) * 100;

  /* -------- option card -------- */
  const OptionCard = ({ S, i, th }: { S: any; i: number; th?: boolean }) => {
    const p = S.prod;
    const rows = p
      ? [["Solar panels", p.p.brand + " " + p.p.model, p.p.wp + " W", S.n, S.pvC - S.acc], ["Inverter", p.inv.brand + " " + p.inv.model, S.inv + " kW", 1, S.invC], ["Battery", p.b.brand + " " + p.b.model, p.b.kwh + " kWh", S.units, S.batC]]
      : [["Solar panels", "Generic", P1(S.kwp) + " kWp", S.n, S.pvC - S.acc], ["Inverter", "Generic", S.inv + " kW", 1, S.invC], ["Battery", "Generic", P1(S.bat) + " kWh", "-", S.batC]];
    const bad = S.checks.filter((c: any) => c[1] === false);
    return (
      <div className="card mb-3 p-4">
        <h3 className="heading-3 mb-3">{th ? "" : `Option ${i + 1}: `}{S.label}{S.k === sel && !th ? " (selected)" : ""}</h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {th && <Kpi l="Monthly consumption" v={K(rep!.I.E) + " kWh"} />}
          {th && <Kpi l="Daily consumption" v={P1(rep!.I.d) + " kWh"} />}
          <Kpi l="Solar capacity" v={P1(S.kwp) + " kWp"} u={p ? S.n + " x " + p.p.brand + " " + p.p.model : S.n + " panels"} />
          <Kpi l="Inverter" v={S.inv + " kW"} u={p ? p.inv.brand + " " + p.inv.model : "Generic"} />
          <Kpi l="Battery" v={P1(S.bat) + " kWh"} u={p ? S.units + " x " + p.b.brand + " " + p.b.model : "Generic"} />
          <Kpi l="Equipment price" v={KS(S.eq)} />
          <Kpi l="Total system price (CAPEX)" v={KS(S.capex)} />
          <Kpi l="Payback" v={PB(S.pay)} u={<Badge pay={S.pay} />} />
        </div>
        <RateNote pay={S.pay} />
        <details className="mt-3 rounded-lg border border-line px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold">View full details</summary>
          <div className="mt-2">
            <Table>
              <thead><tr>{["Component", "Brand / model", "Size", "Quantity", "Price"].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
              <tbody>{rows.map((r, x) => <tr key={x}>{r.map((c, y) => <td key={y} className={TD}>{y === 4 ? KS(c as number) : c}</td>)}</tr>)}</tbody>
            </Table>
            <ul className="my-2 list-disc space-y-1 pl-5 text-[13px]">
              <li>Total equipment price: {KS(S.eq)}</li>
              <li>Warranty (panel / inverter / battery): {p ? `${wy(p.p.warranty)}${p.p.perfw ? " (performance " + wy(p.p.perfw) + ")" : ""} / ${wy(p.inv.warranty)} / ${wy(p.b.warranty)}` : "To confirm"}</li>
              <li>Battery cycle life: {p && p.b.cycles ? p.b.cycles + " cycles" : "Not stated"}</li>
              <li>IP ratings (panel / inverter / battery): {p ? [p.p.ip, p.inv.ip, p.b.ip].map((x: any) => x || "n/s").join(" / ") : "To confirm"}</li>
              <li><b>Total estimated system price: {KS(S.capex)}</b> (equipment, accessories and installation)</li>
              <li>Estimated payback: {PB(S.pay)}</li>
            </ul>
            <p className="text-[13px]"><b>{S.label === "Lowest cost" ? "Why it costs less" : "Why this option"}:</b> {S.why || "Generic sizing from your requirements; models are matched at quotation."}</p>
            <h4 className="mb-1 mt-4 text-[13px] font-semibold">System balance checks</h4>
            <p className="text-[13px]"><b>{bad.length ? "Needs adjustment" : "Preliminary ratio checks passed"}.</b> {bad.length ? bad.map((c: any) => c[2]).join(" ") : "Your system meets the preliminary sizing guidelines. Final compatibility and backup performance must still be verified."}</p>
            {S.nomatch && <p className="text-small my-2"><b>No fully compatible, available combination exists in the current product catalogue</b> ({S.st.unv} excluded as unverified, {S.st.no} incompatible, {S.st.str} failed panel string limits). Generic sizing is shown; please request a custom quotation.</p>}
            {!S.nomatch && !S.prod && <p className="text-small my-2">Specific models will be matched to current market stock at quotation.</p>}
            <Table><tbody>{S.checks.map((c: any, x: number) => <tr key={x}><th className={TH}>{c[0]}</th><td className={TD}>{c[1] === true ? "Passed" : c[1] === false ? "Needs adjustment" : "To confirm"}</td><td className={TD}>{c[2]}</td></tr>)}</tbody></Table>
          </div>
        </details>
        {!th && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setSel(S.k)}>Use this option</button>
            {sv("wa") && <a className="link-arrow" href={waLink(sv("wa"), waText(S, rep!, rep!.I.q))} target="_blank" rel="noopener noreferrer">Request quotation on WhatsApp</a>}
          </div>
        )}
      </div>
    );
  };

  /* -------- report render -------- */
  const renderReport = () => {
    if (!rep) return null;
    const { h, o, rec, pref, S, T, L, TH } = rep, I2 = rep.I;
    const adv = adviceData(rep);
    const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], dm = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const Y = Array.from({ length: 25 }, (_, i) => i + 1);
    const cmp = (l: string, fn: (s: any) => string) => [l, fn(h), fn(o)];
    const cmpRows = [cmp("Solar capacity", (s) => P1(s.kwp) + " kWp (" + s.n + " panels)"), cmp("Inverter", (s) => s.inv + " kW"), cmp("Battery", (s) => P1(s.bat) + " kWh"), cmp("CAPEX", (s) => KS(s.capex)), cmp("Year-1 savings", (s) => KS(s.sy)), cmp("Payback", (s) => PB(s.pay)), cmp("NPV", (s) => KS(s.npv)), cmp("IRR", (s) => IR(s.irr)), cmp("LCOE (KES/kWh)", (s) => P1(s.lcoe)), cmp("10-year net benefit", (s) => KS(s.b10)), cmp("25-year net benefit", (s) => KS(s.b25))];
    const aqr = acqRows(S, aq);

    if (!unlocked) {
      const k = SZ.indexOf(S.inv), lo = SZ[Math.max(0, k - 1)] || S.inv, hi = SZ[k + 1] || S.inv;
      return (
        <section className={CARD}>
          <h2 className="heading-2 mb-1">Your free preliminary assessment</h2>
          <p className="text-small mb-3">{I2.loc} · KES {K(I2.bill)}/month · tariff assumption KES {A.tariff}/kWh · solar resource {I2.psh} kWh/kWp/day ({I2.zone})</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Kpi l="Monthly use" v={K(I2.E) + " kWh"} /><Kpi l="Daily use" v={P1(I2.d) + " kWh"} /><Kpi l="Likely system type" v={N(rec)} />
            <Kpi l="Solar range" v={`${P1(S.kwp * 0.85)} to ${P1(S.kwp * 1.15)} kWp`} /><Kpi l="Inverter range" v={`${lo} to ${hi} kW`} /><Kpi l="Battery range" v={`${Math.round(S.bat * 0.85)} to ${Math.round(S.bat * 1.15)} kWh`} />
          </div>
          <ul className="my-3 list-disc space-y-1 pl-5 text-[13px]">{I2.notes.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
          <p className="text-small mb-3">These ranges come from your answers and typical planning assumptions. A site survey and your past bills would refine them.</p>
          <p className="mb-3 text-[13px]"><b>Daily energy versus peak power:</b> kWh a day is how much electricity you use; kW is how much you need at one moment. Daily energy sizes the panels and battery; peak power sizes the inverter.</p>
          <h3 className="heading-3 mb-2">Unlock the full report</h3>
          <ul className="mb-3 list-disc space-y-1 pl-5 text-[13px]"><li>Exact sizing, brand options with dated prices and itemised CAPEX</li><li>Savings, payback, NPV, IRR, LCOE and 25-year cash flow</li><li>Hybrid versus off-grid comparison and recommendation</li><li>Charts, sensitivity analysis and ways to acquire the system</li><li>Branded PDF download</li></ul>
          <div className={KPI}>
            {sv("till") ? <p className="text-[13px]"><b>Pay KES {K(+sv("price") || 0)}</b> to {sv("till")}. Reference: {sv("ref") || "your phone number"}. {sv("vat")}</p> : <p className="text-small">Online payment details are not configured yet. Please contact us to arrange payment.</p>}
            <label className="label mt-3">Access code (sent after your payment is confirmed)</label>
            <input className="input" value={code} onChange={(e) => setCode(e.target.value)} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className="btn-primary" onClick={() => { const cs = sv("codes").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean); if (cs.includes(code.trim().toLowerCase())) { setUnlocked(true); setCodeMsg(""); } else setCodeMsg("Code not recognised. Check it or contact us."); }}>Unlock full report</button>
              {sv("wa") && <a className="link-arrow" href={`https://wa.me/${sv("wa").replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
              <span className="text-[13px] font-semibold text-red-700">{codeMsg}</span>
            </div>
          </div>
        </section>
      );
    }

    return (
      <>
        <section className={CARD}>
          <h2 className="heading-2 mb-1">Your solar investment report: {N(pref)} system</h2>
          <p className="text-small mb-3">{I2.loc} · KES {K(I2.bill)}/month bill · solar resource {I2.psh} kWh/kWp/day ({I2.zone})</p>
          <h3 className="heading-3 mb-2">System sizing and equipment</h3>
          <h4 className="mb-2 text-[13px] font-semibold text-muted">A. Theoretical sizing (calculated from your consumption)</h4>
          <OptionCard S={TH} i={0} th />
          <h4 className="mb-1 mt-4 text-[13px] font-semibold text-muted">B. Based on products available in the market (used for this report)</h4>
          <p className="text-small mb-3">{L[0].prod ? "Options use products currently listed by Fuzio Gorilla that are compatible with each other." : "Generic sizing from your requirements; specific brands and models are confirmed at quotation."} Prices and availability were last updated on {cat.date || "a date not yet set"}; availability is maintained by our team and is not live supplier stock.</p>
          {L.map((s, i) => <OptionCard key={i} S={s} i={i} />)}
          {sv("wa") && <p className="mb-4"><a className="link-arrow" href={waLink(sv("wa"), "Hello Fuzio Gorilla, I would like a free solar consultation. Location: " + I2.loc)} target="_blank" rel="noopener noreferrer">Request a free consultation on WhatsApp</a></p>}

          <div className="card mb-3 p-4">
            <h3 className="heading-3 mb-2">Ways to shorten your payback</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-[13px]">{adv.tips.map((t, i) => <li key={i}><b>{t.b}</b> {t.t}</li>)}</ul>
          </div>
          <div className="card mb-3 p-4">
            <h3 className="heading-3 mb-2">Surplus solar energy</h3>
            {adv.sur > 1 ? (
              <>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <Kpi l="Unused energy" v={K(adv.mo) + " kWh/month"} u="Produced but not used by your home" />
                  <Kpi l="Possible value" v={KS(adv.val) + "/month"} u={`At KES ${A.tariff}/kWh if used`} />
                  <Kpi l="Payback could drop by" v={adv.ps > 0.05 ? "about " + P1(adv.ps) + " years" : "a little"} u="Simple estimate" />
                </div>
                {adv.diff && <p className="text-small mt-2">{adv.diff}</p>}
                {adv.biz.length ? (
                  <>
                    <p className="mb-2 mt-3 text-[13px]"><b>Daytime business ideas that fit your surplus (about {P1(adv.d)} kWh a day):</b></p>
                    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                      {adv.biz.map((b) => (<div key={b.n} className={KPI}><b className="text-[13px]">{b.n}</b><small className="mt-1 block text-[11px] text-muted">{b.lo}-{b.hi} kWh/day</small><small className="mt-0.5 block text-[11px] font-semibold" style={{ color: b.f ? "#1a7f4b" : "#c77d0a" }}>{b.f ? "Fits fully" : "Fits at the low end"}</small></div>))}
                    </div>
                  </>
                ) : <p className="mt-3 text-[13px]">Your surplus (about {P1(adv.d)} kWh a day) is below the smallest business load in our list, roughly 2 kWh a day.</p>}
                <p className="text-small mt-3">Estimate only. It assumes the extra power is actually used during the day. Check inverter and panel capacity with your installer before adding loads.</p>
              </>
            ) : <p className="text-[13px]">Your system produces very little energy beyond what your home uses, so there is almost no surplus to put to work.</p>}
          </div>

          <p className="text-small mb-3">Brand lists are shortlists, not endorsements of a specific model. Final models and datasheets are confirmed at quotation. Equipment prices as of {cat.date || "date not set"}; {sv("vat") || "VAT treatment to be confirmed"}. Data quality: bill, location and questionnaire answers; no bill uploads were provided.</p>
          <h3 className="heading-3 mb-2">Notes on your inputs</h3>
          <ul className="mb-4 list-disc space-y-1 pl-5 text-[13px]">{I2.notes.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
          <h3 className="heading-3 mb-2">Backup and finances</h3>
          <Table><tbody>{finRows(S, I2, A).map((r, i) => <tr key={i}><th className={TH + " w-2/5 sm:w-1/3"}>{r[0]}</th><td className={TD}>{r[1]}{r[2] && <><br /><small className="text-[12px] text-muted">{r[2]}</small></>}</td></tr>)}</tbody></Table>
        </section>

        <section className={CARD}>
          <h2 className="heading-2 mb-3">Charts</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Chart id="c1" title="Monthly solar generation, year 1" labels={M} series={[{ n: "Solar generation (kWh)", c: "#f5c518", t: "bar", d: dm.map((x) => (S.gen1 / 365) * x) }, { n: "Your consumption (kWh)", c: "#0d2818", t: "line", d: dm.map(() => I2.E) }]} />
            <Chart id="c2" title="Electricity savings per year" labels={Y} mx={13} series={[{ n: "Annual savings (KES)", c: "#0d2818", t: "bar", d: S.sav }]} />
            <Chart id="c3" title="Investment recovery (cumulative cash, KES)" labels={[0, ...Y]} mx={13} series={[{ n: N(S.s), c: "#0d2818", t: "line", d: S.cum }, { n: N(T.s), c: "#d9aa07", t: "line", d: T.cum }]} />
            <Chart id="c4" title="Net financial benefit after CAPEX (KES)" labels={["10 years", "25 years"]} mx={4} series={[{ n: "Hybrid", c: "#0d2818", t: "bar", d: [h.b10, h.b25] }, { n: "Off-grid", c: "#f5c518", t: "bar", d: [o.b10, o.b25] }]} />
          </div>
        </section>

        <section className={CARD}>
          <h2 className="heading-2 mb-3">Hybrid versus off-grid</h2>
          <Table><thead><tr><th className={TH}></th><th className={TH}>Hybrid</th><th className={TH}>Off-grid</th></tr></thead><tbody>{cmpRows.map((r, i) => <tr key={i}><th className={TH}>{r[0]}</th><td className={TD}>{r[1]}</td><td className={TD}>{r[2]}</td></tr>)}</tbody></Table>
        </section>

        <section className={cx(CARD, "border-l-4 !border-l-tertiary")}>
          <h2 className="heading-2 mb-2">Our recommendation: {N(rec)}</h2>
          <p className="text-[13px] leading-relaxed">{recText(rep)}</p>
          <p className="mt-2 text-[13px]">{pref !== rec ? <><b>You chose {N(pref)}.</b> It remains workable, but {N(rec)} scores better on value and risk for the inputs provided.</> : "This matches your preference."}</p>
          <p className="text-small mt-2">Off-grid is recommended only where grid supply is missing or unreliable. A site survey should confirm roof area, shading and actual loads.</p>
        </section>

        <section className={CARD}>
          <h2 className="heading-2 mb-3">Advantages, limitations and maintenance</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {(["h", "o"] as Sys[]).map((k) => (
              <div key={k}>
                <h3 className="heading-3 mb-1">{N(k)}: advantages</h3><ul className="mb-3 list-disc space-y-1 pl-5 text-[13px]">{PROS[k].map((x) => <li key={x}>{x}</li>)}</ul>
                <h3 className="heading-3 mb-1">{N(k)}: limitations</h3><ul className="list-disc space-y-1 pl-5 text-[13px]">{LIM[k].map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
          <h3 className="heading-3 mb-1 mt-4">Maintenance requirements</h3>
          <ul className="list-disc space-y-1 pl-5 text-[13px]">{MAINT.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>

        <section className={CARD}>
          <h2 className="heading-2 mb-3">How to acquire your system</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label">Monthly amount you can save (KES)</label><input className="input" type="number" value={aq.save} onChange={(e) => setAq((p) => ({ ...p, save: e.target.value }))} /></div>
            <div><label className="label">Loan interest, % a year (illustrative)</label><input className="input" type="number" value={aq.rate} onChange={(e) => setAq((p) => ({ ...p, rate: e.target.value }))} /></div>
            <div><label className="label">Loan term (months)</label><input className="input" type="number" value={aq.term} onChange={(e) => setAq((p) => ({ ...p, term: e.target.value }))} /></div>
          </div>
          <div className="mt-3"><Table><thead><tr><th className={TH}>Method</th><th className={TH}>Estimate and cautions</th></tr></thead><tbody>{aqr.map((r, i) => <tr key={i}><th className={TH + " w-1/3 sm:w-1/4"}>{r[0]}</th><td className={TD}>{r[1]}</td></tr>)}</tbody></Table></div>
          <p className="text-small mt-2">We do not say which method is best: compare your cash position, urgency, financing cost and expected savings.</p>
          <h3 className="heading-3 mb-2 mt-5">Sensitivity: what if things go worse?</h3>
          <Table><thead><tr>{["Scenario", "Payback", "NPV", "IRR"].map((x) => <th key={x} className={TH}>{x}</th>)}</tr></thead><tbody>{sens(rep).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={TD}>{c}</td>)}</tr>)}</tbody></Table>
          <h3 className="heading-3 mb-2 mt-5">Plain-language glossary</h3>
          <dl className="grid gap-x-6 sm:grid-cols-2">{GL.map((g) => <Fragment key={g[0]}><div className="mb-2"><dt className="text-[13px] font-bold">{g[0]}</dt><dd className="text-[13px] text-muted">{g[1]}</dd></div></Fragment>)}</dl>
          <h3 className="heading-3 mb-2 mt-4">Important notes</h3>
          <ul className="list-disc space-y-1 pl-5 text-[13px]">{DISC.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>

        <section className={CARD}>
          <h2 className="heading-2 mb-1">Assumptions (editable)</h2>
          <p className="text-small mb-3">Equipment and installation rates are indicative planning rates, not a quotation. Equipment prices per brand are managed by Fuzio Gorilla. Changing a value here updates the report instantly.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AL.map((a) => (<div key={a[0]}><label className="label !normal-case !tracking-normal">{a[1]}</label><NumField value={A[a[0]]} onCommit={(v) => setUserA((p) => ({ ...p, [a[0]]: v }))} /></div>))}
          </div>
          {Object.keys(userA).length > 0 && <button type="button" className="btn-outline btn-sm mt-3" onClick={() => setUserA({})}>Reset to defaults</button>}
        </section>

        <section className={CARD}>
          <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn-primary" onClick={doPdf}>Download PDF report</button><span className="text-small">{pdfMsg}</span></div>
        </section>

        {sv("coffee") && (
          <section className={CARD}>
            <h2 className="heading-2 mb-1">Was this report helpful?</h2>
            <p className="text-[13px]">If it helped you decide, you can buy the developer a coffee. It is entirely optional and does not affect your report.</p>
            <p className="mt-3 text-[13px] font-bold">{/^https?:\/\//i.test(sv("coffee")) ? <a className="btn-primary" href={sv("coffee")} target="_blank" rel="noopener noreferrer">☕ Buy the developer a coffee</a> : "☕ " + sv("coffee")}</p>
          </section>
        )}
      </>
    );
  };

  /* ================================================================ */
  return (
    <div className="bg-primary-muted">
      <section className="section-dark">
        <div className="container-page flex items-center gap-3 py-8 sm:py-10">
          <div className="icon-box !size-11 !text-base font-bold">FG</div>
          <div>
            <h1 className="heading-1">Fuzio Solar Intelligence</h1>
            <p className="text-lead !text-primary/75">Know your energy. Understand your investment. Choose with confidence.</p>
          </div>
        </div>
      </section>

      <main className="container-page pb-12">
        {admin && <div className="mt-4"><AdminPanel cat={cat} persist={persist} msg={adminMsg} /></div>}

        <section ref={topRef} id="start" className={cx(CARD, "mt-4 scroll-mt-20")}>
          <h2 className="heading-2 mb-1">Your solar questionnaire</h2>
          <p className="text-small mb-3">Five short sections. Your KPLC bill gives us your energy use; we only ask about motor-driven appliances to size the inverter. No budget is required.</p>
          <div className="h-2 overflow-hidden rounded-full bg-line"><i className="block h-full bg-tertiary transition-all" style={{ width: progress + "%" }} /></div>
          <p className="text-small mb-2 mt-1">Section {step + 1} of 5</p>

          {step === 0 && (
            <div>
              <h3 className="heading-3 mb-2">1. Property</h3>
              <div className="my-3">
                <label className="label !normal-case !tracking-normal text-[13px]">Where is the property located? (town or county)</label>
                <input className="input" list="fg-counties" placeholder="e.g. Nairobi" autoComplete="off" value={f.loc} onChange={(e) => set("loc", e.target.value)} />
                <datalist id="fg-counties">{CNT.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              {rg("beds")}{rg("hh")}
            </div>
          )}
          {step === 1 && (
            <div>
              <h3 className="heading-3 mb-2">2. Electricity consumption</h3>
              <div className="my-3">
                <label className="label !normal-case !tracking-normal text-[13px]">Average monthly electricity bill (KES) <span className="text-small">{none ? "(what you spend on electricity, fuel or charging)" : ""}</span></label>
                <input className="input" type="number" min={0} step={100} placeholder="e.g. 15000" value={f.bill} onChange={(e) => set("bill", e.target.value)} />
                <p className="text-small mt-1">{estimate}</p>
              </div>
              {rg("grid")}{rg("usage")}
              {!none && (
                <div className="my-4">
                  <label className="label !normal-case !tracking-normal text-[13px]">About how many power outages do you experience in a month? (for example 1 for once a month, 0 for none)</label>
                  <input className="input !max-w-40" type="number" min={0} step={1} placeholder="e.g. 2" value={f.outage} onChange={(e) => set("outage", e.target.value)} />
                </div>
              )}
            </div>
          )}
          {step === 2 && (
            <div>
              <h3 className="heading-3 mb-2">3. High starting-current appliances</h3>
              <p className="text-small mb-3">Your KPLC bill already tells us how much energy you use, so we only need to know which motor-driven appliances you have. They draw about 3 times their running power for a moment when starting, which sets the inverter size. We use the typical wattage commonly used in Kenya for each appliance (for example 150 W for a refrigerator) and multiply it by 3 for starting power. You only need to tell us whether you have it and how many.</p>
              <div className="space-y-2">
                {MOT.map((m) => {
                  const on = f.apps[m.id] !== undefined;
                  return (
                    <div key={m.id} className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px] has-[:checked]:border-secondary has-[:checked]:bg-secondary-soft">
                        <input type="checkbox" checked={on} onChange={(e) => setF((p) => { const a = { ...p.apps }; if (e.target.checked) a[m.id] = 1; else delete a[m.id]; return { ...p, apps: a }; })} /> {m.n}
                      </label>
                      {on && <label className="flex items-center gap-2 text-[13px] text-muted">Quantity <input className="input !w-20" type="number" min={1} value={f.apps[m.id]} onChange={(e) => setF((p) => ({ ...p, apps: { ...p.apps, [m.id]: Math.max(1, Math.floor(+e.target.value) || 1) } }))} /></label>}
                    </div>
                  );
                })}
              </div>
              <div className="my-4"><label className="label !normal-case !tracking-normal text-[13px]">Any other motor-driven equipment? (optional)</label><input className="input" value={f.motx} onChange={(e) => set("motx", e.target.value)} /></div>
            </div>
          )}
          {step === 3 && (
            <div>
              <h3 className="heading-3 mb-2">4. Solar system requirements</h3>
              {rg("sys")}
              <div className="my-3 rounded-lg bg-secondary-soft p-3 text-[13px] text-muted">
                <b className="text-secondary">Hybrid solar system:</b> works together with the KPLC grid and has a battery. Solar powers your home during the day, the battery covers outages and the evening, and the grid tops up when needed. It is the most common choice where grid power is available.<br />
                <b className="text-secondary">Off-grid solar system:</b> works completely on its own, with no grid connection. Solar panels and a larger battery must cover all your power needs, so it costs more and suits places with no grid or very unreliable supply.
              </div>
              {rg("hrs")}
              <p className="text-small">Longer backup means a bigger battery, which raises the battery cost and the overall cost of the system.</p>
              {rg("goal")}{rg("exist")}
              {!["no", "help", ""].includes(f.exist) && <p className="text-small">Existing equipment is not credited in the estimate; we will review what can be reused.</p>}
              {rg("roof")}
              <p className="text-small">Ground-mounted systems usually cost more to install because they need a metal mounting structure, foundations and a secure area. Roof-mounted systems are generally cheaper.</p>
            </div>
          )}
          {step === 4 && (
            <div>
              <h3 className="heading-3 mb-2">5. Purchase readiness</h3>
              {rg("when")}{rg("svc")}{rg("cty")}{rg("ctc")}
              {f.cty === "yes" && (
                <div className="my-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><label className="label">Full name</label><input className="input" value={f.nm} onChange={(e) => set("nm", e.target.value)} /></div>
                    <div><label className="label">Phone / WhatsApp number</label><input className="input" value={f.ph} onChange={(e) => set("ph", e.target.value)} /></div>
                    <div><label className="label">Email address</label><input className="input" type="email" value={f.em} onChange={(e) => set("em", e.target.value)} /></div>
                  </div>
                  <p className="text-small mt-1">Please enter your full name and at least a phone number or an email address.</p>
                </div>
              )}
              <label className="my-4 flex cursor-pointer items-start gap-2 rounded-lg border border-line px-3 py-2 text-[13px]"><input className="mt-0.5" type="checkbox" checked={f.cs} onChange={(e) => set("cs", e.target.checked)} /> I agree to the use of my information to prepare my solar assessment and respond to my enquiry, as explained in the privacy notice.</label>
              <p className="text-small">Your answers are used in this page to build your report. They are not stored or sent to Fuzio Gorilla unless you contact us.</p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {step > 0 && <button type="button" className="btn-outline" onClick={() => setStep(step - 1)}>Back</button>}
            {step < 4 ? <button type="button" className="btn-secondary" onClick={() => setStep(step + 1)}>Next</button> : <button type="button" className="btn-primary" onClick={generate}>Generate my report</button>}
            <span className="text-[13px] font-semibold text-red-700" role="alert">{msg}</span>
          </div>
          <p className="text-small mt-3">Assumes an electricity tariff of KES {A.tariff}/kWh. Appliance figures are typical planning estimates. All assumptions are shown with the report.</p>
        </section>

        <div ref={resRef} className="scroll-mt-20 space-y-4 pt-4">{renderReport()}</div>

        <section id="how" className={cx(CARD, "mt-4")}>
          <h2 className="heading-2 mb-3">How it works</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="heading-3 mb-1">1. Assessment</h3><p className="text-body mb-3">Answer a short five-section questionnaire. Your full report is generated instantly.</p>
              <h3 className="heading-3 mb-1">2. Full report</h3><p className="text-body">See exact sizing, brand options with dated prices, savings, payback, NPV, IRR, charts, sensitivity analysis, ways to acquire the system and a branded PDF.</p>
            </div>
            <div>
              <h3 className="heading-3 mb-1">3. Next step</h3><p className="text-body mb-3">Buy equipment from Fuzio Gorilla, use another supplier, or ask a qualified installer to quote from your report.</p>
              <h3 className="heading-3 mb-1">Our disclosure</h3><p className="text-body">Fuzio Gorilla sells solar equipment and may earn a margin on products shown. You are free to buy anywhere. Estimates are not a final engineering design.</p>
            </div>
          </div>
        </section>

        <section id="contact" className={cx(CARD, "mt-4")}>
          <h2 className="heading-2 mb-1">Contact</h2>
          <p className="text-body">Ask us anything about your assessment or request a consultation.</p>
          {sv("wa") && <p className="mt-2"><a className="link-arrow" href={`https://wa.me/${sv("wa").replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></p>}
          <p className="text-small mt-2">Fuzio Gorilla | Tougher than the job | Supply. Install. Support.</p>
        </section>
      </main>
    </div>
  );
}