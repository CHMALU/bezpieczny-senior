// Kod QR z adresem aplikacji seniora (dla sali: telefon skanuje i otwiera /senior/). PNG 1024 px, korekcja błędów M,
// czarny na białym z marginesem 4 moduły. Uruchomienie: node scripts/qr.mjs [adres] [plik.png]
// (domyślnie wersja na żywo i qr-aplikacja-seniora.png w bieżącym katalogu).
import QRCode from 'qrcode';

const [url = 'https://chmalu.github.io/bezpieczny-senior/senior/', file = 'qr-aplikacja-seniora.png'] =
  process.argv.slice(2);

await QRCode.toFile(file, url, { width: 1024, errorCorrectionLevel: 'M', margin: 4 });
console.log(`${file} → ${url}`);
