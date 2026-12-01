# Gold Sniper

Murat'ın kişisel XAUUSD günlük/sabah seans analiz ve Telegram icra kartı servisi.

## Otomatik Çalışma Saatleri (GitHub Actions)

- **07:30 TSİ (Pazartesi - Cuma):** Asya / Sabah İcra Kartı (`02:30 - 08:30 TSİ` Asya bandı + D1/H4 trend)
- **15:15 TSİ (Pazartesi - Cuma):** ABD Seansı İcra Kartı (`09:00 - 15:00 TSİ` Londra kutusu + yüksek etkili USD haberleri)

## Kurulum (GitHub Secrets)

Repo ayarlarında **Settings -> Secrets and variables -> Actions** altına şu iki secret eklenmelidir:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

## Yerel Çalıştırma

`.env.example` dosyasını `.env` olarak kopyalayıp değerleri doldurun:

```bash
bun run asia
bun run us
bun run now
```
