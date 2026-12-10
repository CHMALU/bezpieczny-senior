// Przyciski „Wypróbuj…” i „Zainstaluj…” (data-cta) otwierają okno „To prototyp” zamiast linku do sklepu.
// Okno zamyka „Zamknij”, Escape (dialog modalny) albo dotknięcie tła poza oknem.
const dialog = document.querySelector('[data-dialog]');

for (const button of document.querySelectorAll('[data-cta]')) {
  button.addEventListener('click', () => dialog.showModal());
}

dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
// Treść okna leży w .dialog__body, więc kliknięcie w sam element dialog to kliknięcie w tło.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
