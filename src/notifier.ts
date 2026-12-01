import { CONFIG } from "./config";
import type { AnalysisReport } from "./strategy";

async function postTelegramMessage(messageText: string): Promise<boolean> {
  const { botToken, chatId } = CONFIG.telegram;
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: messageText,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const resJson = (await res.json()) as any;
    if (!resJson.ok) {
      console.error("Telegram send failed:", resJson);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Telegram network error:", err);
    return false;
  }
}

export async function sendTelegramError(errorMessage: string): Promise<boolean> {
  const text = [
    "⚠️ <b>GOLD SNIPER SİSTEM HATASI</b>",
    `━━━━━━━━━━━━━━━━━━━━`,
    `Kart üretilirken hata oluştu:`,
    `<code>${errorMessage.slice(0, 500)}</code>`,
  ].join("\n");
  return postTelegramMessage(text);
}

export async function sendTelegramReport(report: AnalysisReport): Promise<boolean> {
  const isAsia = report.session === "ASIA";
  const isUs = report.session === "US";
  const title = isAsia
    ? "🌅 <b>ASYA / SABAH İCRA KARTI (07:30 TSİ)</b>"
    : isUs
    ? "🇺🇸 <b>ABD SEANSI İCRA KARTI (15:15 TSİ)</b>"
    : "⚡ <b>CANLI PİYASA ANLIK KART (XAUUSD)</b>";

  const actionEmoji =
    report.action === "BUY" ? "🟢" : report.action === "SELL" ? "🔴" : "⏸️";
  const actionText =
    report.action === "BUY"
      ? "<b>ALIM (MARKET BUY) - Doğrudan Gir</b>"
      : report.action === "SELL"
      ? "<b>SATIŞ (MARKET SELL) - Doğrudan Gir</b>"
      : "<b>PAS GEÇ - İşlem Açma!</b>";

  const biasText =
    report.bias === "BULLISH"
      ? "Boğa (Yukarı)"
      : report.bias === "BEARISH"
      ? "Ayı (Aşağı)"
      : "Nötr / Testere";

  const lines: string[] = [
    title,
    `━━━━━━━━━━━━━━━━━━━━`,
    `<b>Anlık Fiyat:</b> ${report.currentPrice.toFixed(2)} USD${report.dataSource ? ` (${report.dataSource})` : ""}`,
    `<b>Ana Trend (D1/H4):</b> ${biasText}`,
    `<b>D1 EMA50:</b> ${report.d1Ema50} | <b>H4 EMA20:</b> ${report.h4Ema20}`,
    `<b>Dünkü Seviyeler:</b> PDH: ${report.dayLevels.pdh} | PDL: ${report.dayLevels.pdl}`,
    isUs
      ? `<b>Londra Kutusu (09:00-15:00):</b> ${report.sessionBox.low} - ${report.sessionBox.high} (${report.sessionBox.range}$)`
      : `<b>Asya Bandı (02:30-08:30):</b> ${report.sessionBox.low} - ${report.sessionBox.high} (${report.sessionBox.range}$)`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `${actionEmoji} <b>KARAR:</b> ${actionText}`,
    `<b>Gerekçe:</b> ${report.reason}`,
  ];

  if (report.action !== "PASS") {
    lines.push(
      `━━━━━━━━━━━━━━━━━━━━`,
      `🎯 <b>ANLIK PİYASA EMRİ (0.01 LOT):</b>`,
      `• <b>Emir Tipi:</b> Market Execution (Doğrudan Piyasadan Gir)`,
      `• <b>Giriş Fiyatı:</b> ${report.entryPrice?.toFixed(2)} USD`,
      `• <b>Zarar Durdur (SL):</b> ${report.slPrice?.toFixed(2)} USD (-${report.riskUsd?.toFixed(1)}$ Risk)`,
      `• <b>Kâr Al (TP):</b> ${report.tpPrice?.toFixed(2)} USD (+${report.rewardUsd?.toFixed(1)}$ Hedef)`,
      `• <b>Risk/Ödül:</b> 1:${((report.rewardUsd || 1) / (report.riskUsd || 1)).toFixed(1)}`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `🛡️ <b>DİSİPLİN KANUNLARI:</b>`,
      `1. Fiyat +15$ kâra ulaştığında Stop Loss derhal maliyete (giriş fiyatına) çekilecek.`,
      `2. İşlem stop olursa gün anında kapanır; intikam işlemi kesinlikle YASAKTIR.`,
      `3. 09:30 - 15:30 Londra seansı boyunca ekrana bakmak ve müdahale etmek YASAKTIR.`
    );
  }

  if (report.highImpactNews.length > 0) {
    lines.push(
      `━━━━━━━━━━━━━━━━━━━━`,
      `⚠️ <b>GÜNÜN YÜKSEK ETKİLİ ABD HABERLERİ:</b>`
    );
    for (const n of report.highImpactNews) {
      lines.push(`• ${n.date.slice(11, 16)} TSİ - ${n.title}`);
    }
  }

  return postTelegramMessage(lines.join("\n"));
}
