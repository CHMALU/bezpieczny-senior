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

Telefon z QR (`/senior/` bez `?demo`) prowadzi sam: ekran startowy („Uruchom” włącza pełny ekran na Androidzie, na
iPhonie jest instrukcja i „Pomiń”), pulsująca ikona aplikacji na pulpicie, SMS przychodzi 5 s po wejściu do aplikacji,
a po zakończeniu u dołu jest „Pokaż jeszcze raz”. Ukryty reset (także w widoku demo): przytrzymać zegar na pasku stanu
przez 2 s.

Widokiem demo sterują przyciski panelu albo klawisze (także pilot do slajdów i z kursorem w telefonie): `→`, `PageDown`,
spacja dalej; `←`, `PageUp` wstecz; `1` start scenariusza; `0` od nowa. Ostrzeżenie czyta polski głos przeglądarki
(przełącznik „Głos” w panelu). Systemowe polskie głosy Linuksa (speech-dispatcher) Chrome pokazuje dopiero po
uruchomieniu z `--enable-speech-dispatcher`; bez polskiego głosu przełącznik jest nieaktywny, a reszta działa.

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
