/**
 * Avance de un diálogo por páginas con texto progresivo (máquina de escribir).
 * Lógica pura: la escena le pasa el tiempo y las acciones del jugador.
 *
 *  - update(ms)  avanza la aparición del texto
 *  - advance()   si la página se está escribiendo, la completa; si no, pasa
 *                a la siguiente. Devuelve 'typing-complete' | 'next' | 'end'
 *  - skip()      termina el diálogo de inmediato
 *
 * Sin autoavance: cada página espera al jugador (accesibilidad).
 */
export default class DialogueRunner {
  /** @param pages [{ speaker, text }]  @param charsPerSecond velocidad de escritura */
  constructor(pages, { charsPerSecond = 45 } = {}) {
    if (!pages?.length) throw new Error('DialogueRunner: hacen falta páginas');
    this.pages = pages;
    this.cps = charsPerSecond;
    this.index = 0;
    this.shown = 0;
    this.finished = false;
  }

  get page() {
    return this.pages[this.index];
  }

  get typing() {
    return !this.finished && this.shown < this.page.text.length;
  }

  /** Texto visible de la página actual. */
  get visibleText() {
    return this.page.text.slice(0, Math.floor(this.shown));
  }

  get isLastPage() {
    return this.index === this.pages.length - 1;
  }

  update(ms) {
    if (this.finished || !this.typing) return;
    this.shown = Math.min(this.page.text.length, this.shown + (ms / 1000) * this.cps);
  }

  advance() {
    if (this.finished) return 'end';
    if (this.typing) {
      this.shown = this.page.text.length;
      return 'typing-complete';
    }
    if (this.isLastPage) {
      this.finished = true;
      return 'end';
    }
    this.index += 1;
    this.shown = 0;
    return 'next';
  }

  skip() {
    this.finished = true;
    return 'end';
  }
}
