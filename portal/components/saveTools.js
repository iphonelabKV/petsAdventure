import { h, replace, sectionTitle } from './dom.js';
import {
  exportSave, exportFileName, parseImport, writeImportedSave, readCurrentSave, describeSave,
} from '../../src/systems/SaveTransfer.js';
import { resetSharedSave } from '../../src/systems/SaveSystem.js';

/**
 * Panel "Tu partida": exportar e importar como archivo JSON.
 * Importar pide confirmación (con un resumen de ambas partidas) y respalda
 * la actual antes de reemplazarla. Nada se escribe si el archivo no es válido.
 */
const storage = () => {
  try { return window.localStorage; } catch { return null; }
};

const summaryText = (s) => `${s.levelsCompleted} niveles completados · ${s.coins} monedas · ${s.totalXp} XP${s.worldsCompleted ? ` · ${s.worldsCompleted} mundo(s) completo(s)` : ''}`;

export function createSaveTools({ beforeImport, afterImport }) {
  const message = h('p', { class: 'small', role: 'status', 'aria-live': 'polite' });
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'visually-hidden', id: 'save-file', tabindex: -1 });

  const exportButton = h('button', { type: 'button', class: 'btn' }, '⬇ Exportar partida');
  exportButton.addEventListener('click', () => {
    const store = storage();
    const current = store && readCurrentSave(store);
    if (!current) { replace(message, 'Todavía no hay una partida guardada en este navegador.'); return; }
    const blob = new Blob([exportSave(current)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: exportFileName() });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    replace(message, `Partida exportada (${summaryText(describeSave(current))}).`);
  });

  const importButton = h('button', { type: 'button', class: 'btn' }, '⬆ Importar partida');
  importButton.addEventListener('click', () => fileInput.click());

  // Diálogo de confirmación accesible (<dialog> nativo: foco atrapado y Esc).
  const dialogText = h('div');
  const confirmButton = h('button', { type: 'button', class: 'btn btn--gold' }, 'Reemplazar partida');
  const cancelButton = h('button', { type: 'button', class: 'btn' }, 'Cancelar');
  const dialog = h('dialog', { 'aria-labelledby': 'import-title' },
    h('h2', { id: 'import-title' }, '¿Reemplazar la partida actual?'), dialogText,
    h('div', { class: 'btn-row' }, confirmButton, cancelButton));
  let pending = null;
  cancelButton.addEventListener('click', () => dialog.close('cancel'));
  confirmButton.addEventListener('click', () => dialog.close('confirm'));
  dialog.addEventListener('close', () => {
    const save = pending;
    pending = null;
    if (dialog.returnValue !== 'confirm' || !save) { replace(message, 'Importación cancelada. No se cambió nada.'); importButton.focus(); return; }
    beforeImport?.();
    const ok = writeImportedSave(storage(), save);
    resetSharedSave();
    afterImport?.();
    replace(message, ok
      ? 'Partida importada. La anterior quedó respaldada en este navegador.'
      : 'No se pudo guardar (el navegador no permite almacenamiento o está lleno).');
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (!storage()) { replace(message, 'Este navegador no permite guardar partidas (modo privado o almacenamiento bloqueado).'); return; }
    const result = parseImport(await file.text());
    if (!result.ok) { replace(message, `No se importó: ${result.error}`); return; }
    const current = readCurrentSave(storage());
    pending = result.save;
    replace(dialogText,
      h('p', null, h('strong', null, 'Archivo: '), summaryText(result.summary), result.migratedFrom < result.save.version ? ' (formato anterior, se actualiza)' : ''),
      h('p', null, h('strong', null, 'Actual: '), current ? summaryText(describeSave(current)) : 'sin partida'),
      h('p', { class: 'small' }, 'La partida actual se respalda antes de reemplazarla. El juego se reinicia.'));
    dialog.returnValue = '';
    dialog.showModal();
  });

  const element = h('section', { class: 'panel', 'aria-labelledby': 'save-title' },
    sectionTitle('Tu partida', { level: 2, id: 'save-title' }),
    h('p', null, 'El progreso se guarda automáticamente en este navegador. ',
      'Las partidas no viajan solas entre navegadores ni entre la versión local y la publicada: exportala a un archivo e importala donde quieras seguir.'),
    h('div', { class: 'btn-row' }, exportButton, importButton, fileInput),
    message,
    dialog);
  return { element };
}
