# Bezpieczny Senior: prototyp

Prototyp edukacyjny na zajęcia, niezwiązany z InPost ani Meta.

Klikalny prototyp aplikacji Bezpieczny Senior, która chroni seniora przed oszustwami na telefonie. Scenariusz pokazuje
znany schemat oszustwa: fałszywy SMS o dopłacie do paczki. Aplikacja oznacza wiadomość, zatrzymuje seniora przed
linkiem i podsuwa telefon do córki. Wszystkie imiona, numery i adresy są fikcyjne; link w wiadomości nigdy się nie
otwiera, a strona nie zbiera żadnych danych.

## Adresy

Wersja na żywo (GitHub Pages z gałęzi `main`): <https://chmalu.github.io/bezpieczny-senior/> (widok demo) i
<https://chmalu.github.io/bezpieczny-senior/senior/> (aplikacja seniora, na nią prowadzi QR).

| Adres | Co |
|---|---|
| `/` | widok demo na projektor: telefon seniora w ramce i panel sterowania scenariuszem |
| `/senior/` | aplikacja seniora, samodzielnie na telefonie |
| `/oferta/` | strona sprzedażowa dla płacącego dziecka (pokaz czterech modułów: lista i jeden telefon, który sam przechodzi do następnego modułu z „Zatrzymaj”, bez ruchu przy ograniczonym ruchu; zdalna pomoc za zgodą, cennik, pytania); „Wypróbuj…” otwiera okno „To prototyp”; zrzuty telefonów seniora i Anny robi `scripts/oferta-img.mjs` |

Przebieg scenariusza (kroki w panelu widoku demo): Pulpit telefonu → SMS przychodzi → Lista wiadomości → Ostrzeżenie
w rozmowie → Blokada linku → Telefon do Anny → Usunięta i zgłoszona → Ekran aplikacji („Dziś zatrzymano 1 oszustwo.”).
SMS przychodzi na pulpicie, zanim senior wejdzie do aplikacji, jako zwykłe powiadomienie Androida: „Wiadomości • teraz”,
nadawca i początek treści, a pod nimi pasek Tarczy („Tarcza sprawdza wiadomość…”, potem „Podejrzana wiadomość” i „Proszę
nie otwierać linku.”). To samo powiadomienie pokazuje się na każdym ekranie aplikacji; dotknięcie otwiera rozmowę.
Wiadomości (lista i rozmowa, `senior/sms.css`) wyglądają jak zwykła aplikacja do SMS-ów, tylko z większym tekstem: pasek
u góry z „Wróć”, kółkiem i nadawcą (numer oszusta tylko tam), dymki z godziną, a na dole w miejscu pola do pisania
„Zadzwoń do Anny” i „Usuń i zgłoś” (u Anny „Dodaj zdjęcie”). Karta Tarczy z powodami i 🔊 „Przeczytaj” leży nad dymkiem.

Ekran aplikacji (ikona „Bezpieczny Senior” na pulpicie, `senior/screens/home.js`, `senior/home.css`,
`shared/data-home.js`): data i powitanie, karta Tarczy z podsumowaniem dnia, duży „Pomóż mi”, kafelki „Wiadomości”
(lista, licznik nowych) i „Tryb Anty-AI” (ustawienia, poziom), karta „Moja rodzina” (Anna z „Zadzwoń”, powiadomienia,
zdalna pomoc za zgodą, hasło rodzinne) i „Ostatnio” (wpisy z dzisiaj wynikają ze scenariuszy). Ekran się przewija; karta
Tarczy i „Pomóż mi” są widoczne bez przewijania od 360×640, także pod powiadomieniem.

Drugi scenariusz, Pomocnik („Pomóż mi” na ekranie aplikacji): asystent AI (znaczek „AI” i zdanie „Jestem asystentem
AI…”) prowadzi krok po kroku przez wysłanie zdjęcia Annie, ale nic nie klika sam. Pytanie mikrofonem (udawane: tylko
„Słucham…”, bez dostępu do mikrofonu) albo podpowiedzią „Jak wysłać zdjęcie Annie?”, po „Zaczynamy” prowadzenie po
prawdziwych ekranach: podświetlony cel, reszta przyciemniona, karta na dole („Krok N z 5”, polecenie, 🔊, „Zakończ
pomoc”). Kroki w panelu: Ekran aplikacji → Pomocnik: pytanie → Krok 1: Wiadomości → Krok 2: rozmowa z Anną → Krok 3:
Dodaj zdjęcie → Krok 4: galeria → Krok 5: Wyślij → Zdjęcie wysłane. Dotknięcie obok celu nic nie robi i pokazuje
podpowiedź; „Ekran główny” i „Wstecz” kończą prowadzenie. Zdjęcia w galerii to własne ilustracje SVG
(`senior/parts/photos.js`). Telefon Anny dostaje zdarzenie `helper.photo-sent` (bez zdjęcia).

Trzeci scenariusz w panelu, „Tryb Anty-AI: film na Facebooku” (klawisz `3`): na pulpicie ikona „Facebook” otwiera
tablicę podobną do Facebooka (bez jego logo w aplikacji; osoby, posty i obrazki fikcyjne, rysowane w SVG). Obrazek grupy
działkowców ma miękką etykietę z tarczą „Może być zrobione przez AI” (dotknięcie: krótkie wyjaśnienie).
Sponsorowany film-reklama z rysowanym „prezenterem z telewizji” po wjeździe w okno staje i dostaje nakładkę Bezpiecznego
Seniora: „Uwaga: ten film może być fałszywy”, „Dlaczego?” (powody), „Zapytaj rodzinę” (zdarzenie `antyai.ask-family`
z rodzajem `film-fb`, bez treści; telefon Anny: „Mama pyta, czy film na Facebooku jest prawdziwy.”), „Ukryj reklamę”
i 🔊 (w trybie demo czyta się sama). Poziom (wyłączony / ostrzegaj / blokuj) zmienia się na ekranie ustawień z kafelka
„Tryb Anty-AI” na ekranie aplikacji; przy „Blokuj” reklama jest zasłonięta z „Pokaż mimo to”, przy „Wyłączony” bez
oznaczeń. Kroki panelu przewijają tablicę do właściwego posta. Kod: `shared/scenario-antyai.js` (nakładka na
`shared/scenario.js`), `shared/data-antyai.js`, `senior/screens/feed.js`, `senior/parts/feed-art.js`,
`senior/feed.css`, `senior/screens/antyai-settings.js`.

Zdalna pomoc (bez kroków w panelu, startuje z telefonu Anny): „Zdalna pomoc” u Anny → na telefonie seniorki karta zgody
jak okno systemu („Zgadzam się” / „Nie teraz”, za każdym razem). Po zgodzie u seniorki pasek „Anna widzi Pani ekran”
z „Zakończ” (najdłużej 15 minut, tylko tekst), a u Anny ekran „Ekran mamy” z podglądem na żywo: kopia HTML ekranu
seniorki (zdarzenia `remote.frame`) w ramce `rodzina/ekran.html` bez skryptów. Dotknięcie podglądu pokazuje u seniorki
znacznik „Anna dotyka” i po 0,6 s naciska przycisk w tym miejscu. Koniec z dowolnej strony albo „Od nowa” kończy sesję
u obu. Kod: `shared/remote.js`, `shared/data-zdalna.js`, `senior/parts/remote.js`, `senior/remote.css`,
`rodzina/mirror.js`.

Telefon z QR (`/senior/` bez `?demo`) prowadzi sam: ekran startowy („Uruchom” włącza pełny ekran na Androidzie, na
iPhonie jest instrukcja i „Pomiń”), potem pulpit; SMS przychodzi 5 s po wejściu na pulpit, gdziekolwiek senior wtedy
jest (w trakcie Pomocnika czeka do jego końca), a po zakończeniu u dołu jest „Pokaż jeszcze raz”. Ukryty reset (także w widoku demo): przytrzymać zegar na pasku
stanu przez 2 s.

Na dole każdego ekranu telefonu (poza ekranem startowym) jest pasek nawigacji Androida jak w One UI: „Ekran główny”
prowadzi na pulpit, „Wstecz” działa jak systemowe Wstecz (z aplikacji i z listy wiadomości na pulpit, z rozmowy na
listę, z blokady do rozmowy, z połączenia jak „Rozłącz”). Lewy przycisk (ostatnie aplikacje) jest tylko ozdobą.

Widokiem demo sterują przyciski panelu albo klawisze (także pilot do slajdów i z kursorem w telefonie): `→`, `PageDown`,
spacja dalej; `←`, `PageUp` wstecz; `1` start scenariusza SMS; `2` start Pomocnika; `3` start Trybu Anty-AI; `0` od nowa. Lista kroków w panelu
pokazuje scenariusz, który właśnie trwa. Ostrzeżenie i kroki Pomocnika czyta naturalny głos z nagrań MP3 (przełącznik
„Głos” w panelu; zob. „Głos” niżej), więc nie zależy od głosów zainstalowanych w systemie. Tekst bez nagrania czyta
polski głos przeglądarki (najpierw naturalny, np. „Google polski”, „Microsoft Zofia Online (Natural)”); bez nagrań
i bez polskiego głosu przełącznik jest nieaktywny, a reszta działa. Chrome odtwarza dźwięk dopiero po pierwszym
kliknięciu albo klawiszu na stronie (zasady autoodtwarzania), więc pokaz zaczyna się klawiszem albo przyciskiem panelu.

Strona to statyczne pliki (HTML, CSS, moduły ES) bez kroku budowania i bez zapytań na zewnątrz. Wszystkie ścieżki są
względne, więc działa też pod podkatalogiem (GitHub Pages: `/bezpieczny-senior/`).

## Instalacja i praca bez internetu

Aplikację seniora można dodać do ekranu początkowego telefonu (manifest `senior/manifest.webmanifest`, ikony w
`icons/`). Zainstalowana uruchamia się bez paska przeglądarki (`display: standalone`) i od razu na pulpicie, bez ekranu
startowego.

Po jednej wizycie z internetem obie strony (`/` i `/senior/`) działają też bez sieci: service worker `sw.js` przy
instalacji zapisuje wszystkie pliki z listy `ASSETS`; gdy skończy, panel widoku demo pokazuje „Gotowe do pracy bez
internetu”. Pliki zawsze najpierw pobiera z sieci, z pominięciem pamięci HTTP przeglądarki (świeża wersja zaraz po
wdrożeniu), i odświeża nimi swoją kopię. Kopię podaje, gdy sieci nie ma albo gdy sieć nie odpowie w 3 s
(`NETWORK_WAIT_MS`; spóźniona odpowiedź i tak odświeża kopię). Przy martwym Wi-Fi w sali najszybciej jest je wyłączyć
(tryb samolotowy): strona bierze wtedy pliki od razu z pamięci, bez czekania.

Przy każdym wdrożeniu zmiany plików:

- podbić numer w `CACHE` w `sw.js` (`bs-v1` → `bs-v2` …): telefony pobiorą wtedy cały komplet na nowo, a stara kopia
  zniknie;
- nowy plik strony dopisać do `ASSETS` w `sw.js` (test `tests/unit/sw-assets.test.mjs` pilnuje pełnej listy).

Ikony PNG powstają z `icons/icon.svg` (jak ikona aplikacji na pulpicie: tarcza w kolorze `--primary` z białym ✓)
poleceniem `npm run icons` (Chromium z Playwrighta).

## Głos

Stałe teksty czytane na głos (ostrzeżenie, odpowiedź Pomocnika, jego kroki, „Gotowe!”) są nagrane neuronową syntezą
mowy: `audio/*.mp3` (mono, 48 kb/s, razem ok. 300 KB), mapa tekst → plik w `shared/voice-clips.js`, a odtwarza je
`shared/voice.js`. Lista tekstów jest w `scripts/glos-teksty.mjs`; test `tests/unit/voice-clips.test.mjs` pilnuje, że
każdy ma nagranie. Po zmianie czytanego tekstu (albo nowym miejscu czytania, dopisanym do `scripts/glos-teksty.mjs`):

```sh
python3 -m venv ~/.cache/bs-glos/venv && ~/.cache/bs-glos/venv/bin/pip install edge-tts piper-tts  # raz
npm run glos                                       # nagrywa brakujące teksty tym samym głosem, usuwa zbędne pliki
npm run glos -- --voice pl-PL-MarekNeural          # inny głos: wszystkie nagrania od nowa
npm run glos -- --voice piper:pl_PL-gosia-medium   # Piper lokalnie (model .onnx w ~/.cache/bs-glos/piper)
```

Skrypt sam poprawia wpisy `audio/` w `ASSETS` w `sw.js`; przy wdrożeniu jak zwykle podbić `CACHE`. Domyślny głos to
`pl-PL-ZofiaNeural` z `edge-tts` (usługa Microsoftu, wysyła tylko teksty interfejsu), tempo `-5%` (`--rate`).

## Uruchomienie i testy

Wymagany Node 24 lub nowszy.

```sh
npm install
npx playwright install chromium
npm run serve        # http://localhost:4173/bezpieczny-senior/
npm run test:unit    # testy logiki (node --test)
npm run test:e2e     # testy w przeglądarce (Playwright, Chromium); serwer testowy startuje sam
```

Testy wersji opublikowanej: `BASE_URL=https://chmalu.github.io/bezpieczny-senior/ npm run test:e2e`.

Zrzuty ekranu każdego kroku trzech scenariuszy (telefon 390×844 i widok demo 1920×1080: `telefon-sms-01-launcher.png`,
`demo-pomocnik-03-messages.png`, `demo-antyai-…`), trzy zrzuty zdalnej pomocy w widoku demo (`demo-zdalna-…`) oraz
cała strona sprzedażowa i panel firmy (`oferta.png`, `firma.png`, 1280 px szerokości); domyślnie z wersji na żywo do
`zrzuty/`, stare pliki trzeba usunąć ręcznie. Kod QR do aplikacji seniora (PNG 1024 px):

```sh
node scripts/screenshots.mjs [adres] [katalog]
node scripts/qr.mjs [adres] [plik.png]
```

## Pokaz awaryjny bez internetu

W katalogu repo:

```sh
python3 -m http.server
```

i w przeglądarce `http://localhost:8000/` (widok demo) albo `http://localhost:8000/senior/`. Moduły ES nie działają
z adresów `file://`, więc sam plik otwarty z dysku nie wystarczy.

## Czcionka

Atkinson Hyperlegible Next (projektowana z myślą o osobach słabowidzących), pliki w `shared/fonts/`, licencja
SIL Open Font License 1.1 w `shared/fonts/OFL.txt`. Plik latin jest zmieniony: zero bez kreski (krój przekreśla zero,
przez co „7700” wyglądało jak „77Ø0”); jak, opisuje `scripts/zero-bez-kreski.py`.

## Pulpit

`senior/assets/pulpit.jpg` to zrzut prawdziwego telefonu (One UI) z zamazanymi angielskimi podpisami ikon i opisem
pogody; polskie podpisy (jak na polskim Samsungu) nakłada strona. Zamazanie i rozmyte tło pod zrzutem
(`senior/assets/pulpit-tlo.jpg`, zamiast czarnych pasów na niskim albo szerokim ekranie) robi
`scripts/pulpit-bez-podpisow.py` z oryginalnego zrzutu (w historii repo przed tą zmianą).
