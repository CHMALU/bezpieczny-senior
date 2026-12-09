# Bezpieczny Senior: prototyp

Prototyp edukacyjny na zajęcia, niezwiązany z InPost.

Klikalny prototyp aplikacji Bezpieczny Senior, która chroni seniora przed oszustwami na telefonie. Scenariusz pokazuje
znany schemat oszustwa: fałszywy SMS o dopłacie do paczki. Aplikacja oznacza wiadomość, zatrzymuje seniora przed
linkiem i podsuwa telefon do córki. Wszystkie imiona, numery i adresy są fikcyjne; link w wiadomości nigdy się nie
otwiera, a strona nie zbiera żadnych danych.

## Adresy

| Adres | Co |
|---|---|
| `/` | widok demo na projektor: telefon seniora w ramce i panel sterowania scenariuszem |
| `/senior/` | aplikacja seniora, samodzielnie na telefonie |

Strona to statyczne pliki (HTML, CSS, moduły ES) bez kroku budowania i bez zapytań na zewnątrz. Wszystkie ścieżki są
względne, więc działa też pod podkatalogiem (GitHub Pages: `/bezpieczny-senior/`).

## Uruchomienie i testy

Wymagany Node 24 lub nowszy.

```sh
npm install
npx playwright install chromium
npm run serve        # http://localhost:4173/bezpieczny-senior/
npm run test:unit    # testy logiki (node --test)
npm run test:e2e     # testy w przeglądarce (Playwright, Chromium); serwer testowy startuje sam
```

Testy wersji opublikowanej: `BASE_URL=https://<adres-strony>/ npm run test:e2e`.

## Pokaz awaryjny bez internetu

W katalogu repo:

```sh
python3 -m http.server
```

i w przeglądarce `http://localhost:8000/` (widok demo) albo `http://localhost:8000/senior/`. Moduły ES nie działają
z adresów `file://`, więc sam plik otwarty z dysku nie wystarczy.

## Czcionka

Atkinson Hyperlegible Next (projektowana z myślą o osobach słabowidzących), pliki w `shared/fonts/`, licencja
SIL Open Font License 1.1 w `shared/fonts/OFL.txt`.
