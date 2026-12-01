import { CONFIG } from "./config";
import { fetchGoldKlines, fetchEconomicNews } from "./market-data";
import { evaluateAsiaSession, evaluateUsSession, type AnalysisReport } from "./strategy";
import { sendTelegramError, sendTelegramReport } from "./notifier";

async function main() {
  if (!CONFIG.telegram.botToken || !CONFIG.telegram.chatId) {
    console.error(
      "[Gold Sniper] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID environment variable."
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const isAsia = args.includes("--session=asia");
  const isUs = args.includes("--session=us");

  console.log(
    `[Gold Sniper] Starting analysis (Session: ${isAsia ? "ASIA" : isUs ? "US" : "SNAPSHOT"})...`
  );

  try {
    const symbol = CONFIG.symbols.primary;
    console.log(`[Gold Sniper] Fetching klines for ${symbol} (with Kraken PAXGUSD fallback)...`);

    const [d1Res, h4Res, h1Res, m15Res, news] = await Promise.all([
      fetchGoldKlines(symbol, "D", 100),
      fetchGoldKlines(symbol, "240", 100),
      fetchGoldKlines(symbol, "60", 100),
      fetchGoldKlines(symbol, "15", 100),
      fetchEconomicNews(),
    ]);

    let report: AnalysisReport;
    if (isUs) {
      report = evaluateUsSession(d1Res.bars, h4Res.bars, h1Res.bars, m15Res.bars, news);
    } else {
      report = evaluateAsiaSession(
        d1Res.bars,
        h4Res.bars,
        h1Res.bars,
        m15Res.bars,
        news,
        isAsia ? "ASIA" : "SNAPSHOT"
      );
    }
    report.dataSource = m15Res.source;

    console.log(
      `[Gold Sniper] Source: ${report.dataSource} | Decision: ${report.action} | Bias: ${report.bias} | Price: ${report.currentPrice}`
    );
    console.log(`[Gold Sniper] Sending Telegram card...`);

    const ok = await sendTelegramReport(report);
    if (ok) {
      console.log(`[Gold Sniper] Successfully delivered Telegram report.`);
    } else {
      console.error(`[Gold Sniper] Failed to deliver Telegram report.`);
      process.exit(1);
    }
  } catch (err: any) {
    const msg = err?.message || String(err);
    console.error(`[Gold Sniper] Error:`, msg);
    await sendTelegramError(msg);
    process.exit(1);
  }
}

main();
