import { CONFIG } from "./config";
import type { EconomicEvent, KlineBar } from "./market-data";
import {
  calculateEMA,
  extractPreviousDayLevels,
  extractSessionBox,
  type DayLevels,
  type SessionBox,
} from "./indicators";

export interface AnalysisReport {
  session: "ASIA" | "US" | "SNAPSHOT";
  timestamp: string;
  currentPrice: number;
  bias: "BULLISH" | "BEARISH" | "NEUTRAL_CHOP";
  d1Ema50: number;
  h4Ema20: number;
  h4Ema50: number;
  dayLevels: DayLevels;
  sessionBox: SessionBox;
  action: "BUY" | "SELL" | "PASS";
  reason: string;
  entryPrice?: number;
  slPrice?: number;
  tpPrice?: number;
  riskUsd?: number;
  rewardUsd?: number;
  highImpactNews: EconomicEvent[];
  dataSource?: string;
}

export function evaluateAsiaSession(
  d1Bars: KlineBar[],
  h4Bars: KlineBar[],
  h1Bars: KlineBar[],
  m15Bars: KlineBar[],
  news: EconomicEvent[],
  mode: "ASIA" | "SNAPSHOT" = "ASIA"
): AnalysisReport {
  const currentPrice = m15Bars[m15Bars.length - 1].close;

  // D1 EMA50
  const d1Ema50Arr = calculateEMA(d1Bars, 50);
  const d1Ema50 = d1Ema50Arr.length > 0 ? d1Ema50Arr[d1Ema50Arr.length - 1] : currentPrice;

  // H4 EMA20 & EMA50
  const h4Ema20Arr = calculateEMA(h4Bars, 20);
  const h4Ema50Arr = calculateEMA(h4Bars, 50);
  const h4Ema20 = h4Ema20Arr.length > 0 ? h4Ema20Arr[h4Ema20Arr.length - 1] : currentPrice;
  const h4Ema50 = h4Ema50Arr.length > 0 ? h4Ema50Arr[h4Ema50Arr.length - 1] : currentPrice;

  // Trend Bias
  let bias: "BULLISH" | "BEARISH" | "NEUTRAL_CHOP" = "NEUTRAL_CHOP";
  if (currentPrice > d1Ema50 && h4Ema20 > h4Ema50) {
    bias = "BULLISH";
  } else if (currentPrice < d1Ema50 && h4Ema20 < h4Ema50) {
    bias = "BEARISH";
  }

  // Previous Day Levels
  const dayLevels = extractPreviousDayLevels(d1Bars);

  // Asian Range Box (02:30 - 08:30 TSİ)
  const sessionBox = extractSessionBox(m15Bars, 2, 30, 8, 30);

  // Distance from H4 EMA20
  const distEma20 = currentPrice - h4Ema20;

  let action: "BUY" | "SELL" | "PASS" = "PASS";
  let reason = "";
  let entryPrice: number | undefined;
  let slPrice: number | undefined;
  let tpPrice: number | undefined;

  const maxSl = CONFIG.risk.maxSlOns;
  const tpDist = CONFIG.risk.targetTpOns;

  if (bias === "BULLISH") {
    if (distEma20 > 25.0) {
      action = "PASS";
      reason = `Fiyat H4 EMA20 ortalamasından +${distEma20.toFixed(1)}$ aşırı uzaklaşmış (Parabolik tepe/FOMO riski). Geri çekilme beklenmeli.`;
    } else {
      action = "BUY";
      reason = "D1 ve H4 trendi yukarı uyumlu. Asya sakinliğinde anlık fiyattan piyasa alımı.";
      entryPrice = currentPrice;
      slPrice = Number((entryPrice - maxSl).toFixed(2));
      tpPrice = Number((entryPrice + tpDist).toFixed(2));
    }
  } else if (bias === "BEARISH") {
    if (distEma20 < -25.0) {
      action = "PASS";
      reason = `Fiyat H4 EMA20 ortalamasından ${distEma20.toFixed(1)}$ aşırı aşağı sarkmış (Aşırı satım tükenmesi). Retest beklenmeli.`;
    } else {
      action = "SELL";
      reason = "D1 ve H4 trendi aşağı uyumlu. Asya sakinliğinde anlık fiyattan piyasa satışı.";
      entryPrice = currentPrice;
      slPrice = Number((entryPrice + maxSl).toFixed(2));
      tpPrice = Number((entryPrice - tpDist).toFixed(2));
    }
  } else {
    action = "PASS";
    reason = "D1 ve H4 ortalamaları birbiriyle çelişiyor (Testere/Yatay Piyasa). Sermaye koruma kuralı gereği pas.";
  }

  return {
    session: mode,
    timestamp: new Date().toISOString(),
    currentPrice,
    bias,
    d1Ema50: Number(d1Ema50.toFixed(2)),
    h4Ema20: Number(h4Ema20.toFixed(2)),
    h4Ema50: Number(h4Ema50.toFixed(2)),
    dayLevels,
    sessionBox,
    action,
    reason,
    entryPrice,
    slPrice,
    tpPrice,
    riskUsd: action !== "PASS" ? maxSl : undefined,
    rewardUsd: action !== "PASS" ? tpDist : undefined,
    highImpactNews: news,
  };
}

export function evaluateUsSession(
  d1Bars: KlineBar[],
  h4Bars: KlineBar[],
  h1Bars: KlineBar[],
  m15Bars: KlineBar[],
  news: EconomicEvent[]
): AnalysisReport {
  const currentPrice = m15Bars[m15Bars.length - 1].close;

  // D1 EMA50
  const d1Ema50Arr = calculateEMA(d1Bars, 50);
  const d1Ema50 = d1Ema50Arr.length > 0 ? d1Ema50Arr[d1Ema50Arr.length - 1] : currentPrice;

  // H4 EMA20 & EMA50
  const h4Ema20Arr = calculateEMA(h4Bars, 20);
  const h4Ema50Arr = calculateEMA(h4Bars, 50);
  const h4Ema20 = h4Ema20Arr.length > 0 ? h4Ema20Arr[h4Ema20Arr.length - 1] : currentPrice;
  const h4Ema50 = h4Ema50Arr.length > 0 ? h4Ema50Arr[h4Ema50Arr.length - 1] : currentPrice;

  let bias: "BULLISH" | "BEARISH" | "NEUTRAL_CHOP" = "NEUTRAL_CHOP";
  if (currentPrice > d1Ema50 && h4Ema20 > h4Ema50) {
    bias = "BULLISH";
  } else if (currentPrice < d1Ema50 && h4Ema20 < h4Ema50) {
    bias = "BEARISH";
  }

  const dayLevels = extractPreviousDayLevels(d1Bars);

  // London Box: 09:00 - 15:00 TSİ
  const londonBox = extractSessionBox(m15Bars, 9, 0, 15, 0);

  const usSl = CONFIG.risk.usSlOns;
  const usTp = CONFIG.risk.usTpOns;

  let action: "BUY" | "SELL" | "PASS" = "PASS";
  let reason = "";
  let entryPrice: number | undefined;
  let slPrice: number | undefined;
  let tpPrice: number | undefined;

  // Direct Market Execution Logic
  if (bias === "BULLISH") {
    if (currentPrice >= londonBox.high - 0.5) {
      action = "BUY";
      entryPrice = currentPrice;
      slPrice = Number((entryPrice - usSl).toFixed(2));
      tpPrice = Number((entryPrice + usTp).toFixed(2));
      reason = `Ana trend yukarı ve fiyat Londra Tavanı (${londonBox.high}) bölgesinde/üzerinde. Anlık fiyattan direkt ALIM.`;
    } else {
      action = "PASS";
      reason = `Ana trend yukarı olsa da fiyat (${currentPrice}) henüz Londra Tavanını (${londonBox.high}) kırmadı. Kutu içi testerede işlem açılmaz.`;
    }
  } else if (bias === "BEARISH") {
    if (currentPrice <= londonBox.low + 0.5) {
      action = "SELL";
      entryPrice = currentPrice;
      slPrice = Number((entryPrice + usSl).toFixed(2));
      tpPrice = Number((entryPrice - usTp).toFixed(2));
      reason = `Ana trend aşağı ve fiyat Londra Tabanı (${londonBox.low}) bölgesinde/altında. Anlık fiyattan direkt SATIŞ.`;
    } else {
      action = "PASS";
      reason = `Ana trend aşağı olsa da fiyat (${currentPrice}) henüz Londra Tabanını (${londonBox.low}) kırmadı. Kutu içi testerede işlem açılmaz.`;
    }
  } else {
    action = "PASS";
    reason = "D1 ve H4 trendi belirsiz (Testere). Kutu içi iki yönlü tuzak riski var, işlem açılmaz.";
  }

  return {
    session: "US",
    timestamp: new Date().toISOString(),
    currentPrice,
    bias,
    d1Ema50: Number(d1Ema50.toFixed(2)),
    h4Ema20: Number(h4Ema20.toFixed(2)),
    h4Ema50: Number(h4Ema50.toFixed(2)),
    dayLevels,
    sessionBox: londonBox,
    action,
    reason,
    entryPrice,
    slPrice,
    tpPrice,
    riskUsd: action !== "PASS" ? usSl : undefined,
    rewardUsd: action !== "PASS" ? usTp : undefined,
    highImpactNews: news,
  };
}
