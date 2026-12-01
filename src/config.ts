export const CONFIG = {
  telegram: {
    botToken: (process.env.TELEGRAM_BOT_TOKEN || "").trim(),
    chatId: (process.env.TELEGRAM_CHAT_ID || "").trim(),
  },
  risk: {
    balance: 148, // USD
    lotSize: 0.01,
    maxSlOns: 11.0, // Max 11 ons ($11 risk)
    targetTpOns: 32.0, // ~1:3 R:R ($32 profit)
    beTriggerOns: 15.0, // Move SL to BE at +15 ons
    usSlOns: 7.0, // Tighter SL for US session breakout (7 ons)
    usTpOns: 20.0, // US session target (20 ons)
  },
  symbols: {
    primary: "XAUUSDT", // Bybit linear
    fallback: "PAXGUSD", // Kraken spot (no US IP geo-block)
  },
};
