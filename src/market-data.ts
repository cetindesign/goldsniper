export interface KlineBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface EconomicEvent {
  title: string;
  country: string;
  date: string;
  impact: string;
}

export interface KlinesResult {
  bars: KlineBar[];
  source: string;
}

const KRAKEN_INTERVAL_MAP: Record<string, number> = {
  D: 1440,
  "240": 240,
  "60": 60,
  "15": 15,
};

export async function fetchBybitKlines(
  symbol: string,
  interval: string,
  limit: number = 100
): Promise<KlineBar[]> {
  const url = `https://api.bybit.com/v5/market/kline?category=linear&symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Bybit API error (${res.status}): ${res.statusText}`);
  }
  const data = (await res.json()) as any;
  if (data.retCode !== 0 || !data.result?.list) {
    throw new Error(`Bybit returned error code: ${data.retCode} ${data.retMsg}`);
  }

  // Bybit returns list in reverse chronological order: [0] is newest
  const bars: KlineBar[] = data.result.list.map((row: string[]) => ({
    timestamp: Number(row[0]),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5]),
  }));

  // Sort ascending: [0] is oldest, [length - 1] is newest
  bars.sort((a, b) => a.timestamp - b.timestamp);
  return bars;
}

export async function fetchKrakenKlines(
  interval: string,
  limit: number = 100
): Promise<KlineBar[]> {
  const krakenInterval = KRAKEN_INTERVAL_MAP[interval];
  if (!krakenInterval) {
    throw new Error(`Unsupported Kraken interval: ${interval}`);
  }
  const url = `https://api.kraken.com/0/public/OHLC?pair=PAXGUSD&interval=${krakenInterval}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw new Error(`Kraken API error (${res.status}): ${res.statusText}`);
  }
  const data = (await res.json()) as any;
  if (Array.isArray(data.error) && data.error.length > 0) {
    throw new Error(`Kraken returned error: ${data.error.join(", ")}`);
  }

  const pairRows = data.result?.PAXGUSD;
  if (!Array.isArray(pairRows) || pairRows.length === 0) {
    throw new Error("Kraken returned empty PAXGUSD OHLC data");
  }

  // Kraken OHLC row: [timeSec, open, high, low, close, vwap, volume, count]
  const bars: KlineBar[] = pairRows.map((row: any[]) => ({
    timestamp: Number(row[0]) * 1000,
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[6]),
  }));

  bars.sort((a, b) => a.timestamp - b.timestamp);
  return bars.slice(-limit);
}

export async function fetchGoldKlines(
  symbol: string,
  interval: string,
  limit: number = 100
): Promise<KlinesResult> {
  try {
    const bars = await fetchBybitKlines(symbol, interval, limit);
    return { bars, source: `Bybit ${symbol}` };
  } catch (bybitErr: any) {
    console.warn(
      `[Market Data] Bybit failed (${bybitErr?.message || bybitErr}), falling back to Kraken PAXGUSD...`
    );
    const bars = await fetchKrakenKlines(interval, limit);
    return { bars, source: "Kraken PAXGUSD" };
  }
}

export async function fetchEconomicNews(): Promise<EconomicEvent[]> {
  try {
    const url = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const events = (await res.json()) as EconomicEvent[];

    // Filter for USD High Impact events today
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return events.filter((e) => {
      if (e.country !== "USD" || e.impact !== "High") return false;
      return e.date.startsWith(todayStr);
    });
  } catch (err) {
    console.error("Economic news fetch failed (non-critical):", err);
    return [];
  }
}
