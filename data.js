/* Sample portfolio and market snapshot. In the app, these two objects come from the portfolio, screening and metal-price services. */
const MARKET = {
  date: "2026-12-22",
  gold: 115.49, silver: 1.33,                       // USD per gram
  fx: { USD: 1, AUD: 1.5364, GBP: 0.7813, EUR: 0.934, CAD: 1.4338, SAR: 3.75, AED: 3.6725 }, // units per 1 USD
};
/* Company figures in millions: cash, sti short-term investments, rec receivables, inv inventory, stl short-term liabilities, mcap market cap */
const F = (cash, sti, rec, inv, prepaid, stl, mcap) => ({ cash, sti, rec, inv, prepaid, stl, mcap });
const SAMPLE = () => ({
  sample: true,
  holdings: [
    { id: "h1", name: "Utility Co", type: "equity", qty: 220, price: 50, cur: "USD", intent: "hold", fin: F(1200, 500, 1900, 600, 100, 2200, 20000), asOf: "2026-06-30", div: 220, ncr: 1.5 },
    { id: "h2", name: "Halal Global ETF", type: "etf", qty: 250, price: 40, cur: "USD", intent: "hold", div: 140, ncr: 1.2,
      constituents: [
        { name: "Industrial Co", weight: 0.4, fin: F(3000, 1000, 4000, 2500, 300, 5500, 50000), asOf: "2026-06-30" },
        { name: "Healthcare Co", weight: 0.3, fin: F(2000, 800, 2400, 1900, 200, 3500, 30000), asOf: "2026-09-30" },
        { name: "Consumer Co", weight: 0.2, fin: F(1500, 500, 2000, 2600, 150, 2600, 16000), asOf: "2026-06-30" },
        { name: "Hardware Co", weight: 0.1, fin: F(2400, 1300, 900, 100, 100, 1300, 10000), asOf: "2026-09-30" },
      ] },
    { id: "h3", name: "Retail Co", type: "equity", qty: 100, price: 80, cur: "USD", intent: "hold", fin: F(900, 300, 500, 3700, 120, 2400, 12000), asOf: "2026-07-31", div: 160, ncr: 0.8 },
    { id: "h4", name: "Cement Co", type: "equity", qty: 150, price: 40, cur: "USD", intent: "hold", declared: { basePerUnit: 8, asOf: "2025-12-31" }, div: 180, ncr: 2 },
    { id: "h5", name: "Software Co", type: "equity", qty: 20, price: 200, cur: "USD", intent: "hold", fin: F(2900, 2600, 850, 0, 90, 1400, 9000), asOf: "2026-09-30" },
    { id: "h6", name: "Robotics Co", type: "equity", qty: 50, price: 20, cur: "USD", intent: "hold" },
    { id: "h7", name: "Chip Co", type: "equity", qty: 60, price: 250, cur: "USD", intent: "trade", fin: F(6000, 3000, 3500, 2500, 400, 5000, 40000), asOf: "2026-09-30" },
    { id: "h8", name: "Rental REIT", type: "reit", qty: 400, price: 25, cur: "USD", intent: "hold", fin: F(260, 90, 180, 320, 10, 250, 4000), asOf: "2026-06-30", div: 100, ncr: 2.5 },
    { id: "h9", name: "Ijara Sukuk", type: "sukuk", structure: "lease", qty: 120, price: 100, cur: "USD", intent: "hold" },
    { id: "h10", name: "Murabaha Sukuk", type: "sukuk", structure: "debt", qty: 80, price: 100, cur: "USD", intent: "hold" },
  ],
  cash: { balance: 4200, dividends: 800, cur: "USD" },
  external: [
    { id: "e1", kind: "cash", name: "Bank savings", amount: 12000, cur: "USD" },
    { id: "e2", kind: "gold", name: "Gold bars", grams: 100, karat: 24 },
    { id: "e3", kind: "debt", name: "Bills due this year", amount: 3000, cur: "USD" },
  ],
  payments: [],
});
const EMPTY = () => ({ sample: false, holdings: [], cash: { balance: 0, dividends: 0, cur: "USD" }, external: [], payments: [] });
const SETTINGS = () => ({ cur: "USD", basis: "gold", weight: "standard", calendar: "lunar", netting: true, prepaid: false, estRatio: 0.7, date: Zakat.nextRamadan(new Date()) });
if (typeof globalThis !== "undefined") Object.assign(globalThis, { MARKET, SAMPLE, EMPTY, SETTINGS });
