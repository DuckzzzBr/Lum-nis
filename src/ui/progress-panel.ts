/** Settings › Progresso: export, import and erase the player's save. */
import {
  clearSave,
  exportSave,
  importSave,
  ImportError,
  writeSave,
  type KeyValueStore,
  type SaveData,
} from '../storage/save.ts';
import { t } from '../i18n/index.ts';
import { byId } from './dom.ts';

interface Deps {
  store: KeyValueStore;
  save: SaveData;
  levelCount: number;
  /** Applied after an import or erase; the page reloads so every screen starts clean. */
  reload?: () => void;
}

export function initProgressPanel({ store, save, levelCount, reload = () => location.reload() }: Deps): void {
  const file = byId<HTMLInputElement>('s-importFile');

  byId('s-export').addEventListener('click', () => {
    const blob = new Blob([exportSave(save)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `luminis-progresso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  byId('s-import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    try {
      const imported = importSave(await f.text(), levelCount);
      const done = imported.progress.done.filter(Boolean).length;
      if (!confirm(t('save.confirmImport', { done, total: levelCount }))) return;
      writeSave(store, imported);
      reload();
    } catch (e) {
      alert(
        t(
          e instanceof ImportError
            ? e.reason === 'notSave'
              ? 'save.notSave'
              : 'save.newer'
            : 'save.unreadable',
        ),
      );
    }
  });

  byId('s-wipe').addEventListener('click', () => {
    if (!confirm(t('save.confirmWipe'))) return;
    clearSave(store);
    reload();
  });
}
