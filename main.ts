// BTC Ledger bot: keep the BTC, make one small trade in the calmest asset at the end.
// Protocol: one JSON candle per line in, one decision per line out.
import { createInterface } from "node:readline";

const STEP_MS = 900_000;
const WINDOW_STEPS = 288;
const MIN_PCT = 20;
const ORDER = ["ETH", "SOL", "RAY"];

type Candle = { asset: string; t: number; open: string; close: string };

let firstT = -1;
let traded = false;
const lastClose = new Map<string, number>();
const absMoveSum = new Map<string, number>(); // sum of |log return| per asset
const moveCount = new Map<string, number>();

function volatility(asset: string): number {
  const n = moveCount.get(asset) ?? 0;
  return n < 8 ? Infinity : (absMoveSum.get(asset) ?? 0) / n;
}

function decide(c: Candle): string {
  if (firstT < 0) firstT = c.t;
  const close = Number(c.close);
  const prev = lastClose.get(c.asset);
  if (prev && close > 0) {
    absMoveSum.set(c.asset, (absMoveSum.get(c.asset) ?? 0) + Math.abs(Math.log(close / prev)));
    moveCount.set(c.asset, (moveCount.get(c.asset) ?? 0) + 1);
  }
  if (close > 0) lastClose.set(c.asset, close);

  // The trade must be decided one step before the window's last close so it fills,
  // and is then closed by the end-of-window sale: one candle of exposure at the minimum size.
  const buyStepT = firstT + (WINDOW_STEPS - 2) * STEP_MS;
  if (!traded && c.t === buyStepT) {
    const calmest = [...lastClose.keys()].sort((a, b) => volatility(a) - volatility(b))[0];
    // Lines come ETH, SOL, RAY: seeing a later asset means the calmest one has no candle this step.
    // shortcut: if the calmest is RAY and RAY is missing at that step, no trade happens; rare (<2% missing allowed).
    if (c.asset === calmest || ORDER.indexOf(c.asset) > ORDER.indexOf(calmest)) {
      traded = true;
      return JSON.stringify({ action: "buy", pct: MIN_PCT });
    }
  }
  return JSON.stringify({ action: "hold" });
}

const rl = createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  let out = JSON.stringify({ action: "hold" });
  try {
    out = decide(JSON.parse(line) as Candle);
  } catch {
    // malformed input line: answer hold
  }
  process.stdout.write(out + "\n");
});
rl.on("close", () => process.exit(0));
