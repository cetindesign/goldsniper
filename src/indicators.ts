import type { KlineBar } from "./market-data";

export function calculateEMA(bars: KlineBar[], period: number): number[] {
  if (bars.length < period) return [];
  const k = 2 / (period + 1);
  const ema: number[] = [];

  // Initial SMA
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += bars[i].close;
  }
  let prevEma = sum / period;
  ema.push(prevEma);

  for (let i = period; i < bars.length; i++) {
    const current = bars[i].close * k + prevEma * (1 - k);
    ema.push(current);
    prevEma = current;
  }

  return ema;
}

export interface DayLevels {
  pdh: number;
  pdl: number;
  pdc: number;
}

export function extractPreviousDayLevels(d1Bars: KlineBar[]): DayLevels {
  // d1Bars sorted ascending. Last bar [length - 1] is today (unclosed or current day).
  // Bar [length - 2] is completed previous day.
  if (d1Bars.length < 2) {
    const b = d1Bars[d1Bars.length - 1];
    return { pdh: b.high, pdl: b.low, pdc: b.close };
  }
  const prevDay = d1Bars[d1Bars.length - 2];
  return {
    pdh: prevDay.high,
    pdl: prevDay.low,
    pdc: prevDay.close,
  };
}

export interface SessionBox {
  high: number;
  low: number;
  range: number;
}

export function extractSessionBox(
  bars: KlineBar[],
  startHourTsi: number,
  startMinTsi: number,
  endHourTsi: number,
  endMinTsi: number
): SessionBox {
  if (bars.length === 0) {
    return { high: 0, low: 0, range: 0 };
  }

  const TSI_OFFSET_MS = 3 * 60 * 60 * 1000;
  const last = bars[bars.length - 1];
  const latestTsiDay = new Date(last.timestamp + TSI_OFFSET_MS).toISOString().slice(0, 10);

  const startTsiMinutes = startHourTsi * 60 + startMinTsi;
  const endTsiMinutes = endHourTsi * 60 + endMinTsi;

  const filtered = bars.filter((b) => {
    const tsiDate = new Date(b.timestamp + TSI_OFFSET_MS);
    if (tsiDate.toISOString().slice(0, 10) !== latestTsiDay) return false;
    const m = tsiDate.getUTCHours() * 60 + tsiDate.getUTCMinutes();
    return m >= startTsiMinutes && m <= endTsiMinutes;
  });

  if (filtered.length === 0) {
    return { high: last.high, low: last.low, range: Number((last.high - last.low).toFixed(2)) };
  }

  let high = -Infinity;
  let low = Infinity;
  for (const b of filtered) {
    if (b.high > high) high = b.high;
    if (b.low < low) low = b.low;
  }

  return {
    high: Number(high.toFixed(2)),
    low: Number(low.toFixed(2)),
    range: Number((high - low).toFixed(2)),
  };
}
