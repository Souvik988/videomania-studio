/**
 * The editor's pages in the top bar (lib/edit-pages): Edit, Audio, Color, Preview, Structure — and the Structure page
 * itself: the story's shape, every track's shots boxed in order with their times, a click goes to the shot.
 */
import * as React from 'react';
import { EDIT_PAGES, PAGE_LABEL, editPage, onEditPage, setEditPage, type EditPage } from '@/lib/edit-pages';
import { experiments, pxWipe } from '@/lib/opscode-motion';

/** The page shown now, following the switcher. */
export function useEditPage(): EditPage {
  const [p, setP] = React.useState(editPage);
  React.useEffect(() => onEditPage(setP), []);
  return p;
}

export function PageSwitcher({ disabled = false, onPage }: { disabled?: boolean; onPage?: (page: EditPage) => void }) {
  const page = useEditPage();
  return (
    <nav aria-label="Editor pages" data-edit-pages="" className="flex items-center gap-0.5">
      {EDIT_PAGES.map((p, i) => (
        <button key={p} type="button" disabled={disabled} aria-pressed={page === p} data-edit-page={p}
          title={`${PAGE_LABEL[p]} (Shift+${i + 1})`}
          onClick={(e) => {
            if (p !== page && experiments().wipe) {
              const work = document.querySelector('[data-workspace-timeline]')?.parentElement ?? document.body;
              pxWipe(work.getBoundingClientRect(), e.clientX);
            }
            setEditPage(p); onPage?.(p);
          }}
          className={`relative h-[26px] rounded-md px-2.5 text-[12px] transition disabled:opacity-40 ${page === p
            ? 'font-semibold text-[var(--text)] after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-[2px] after:rounded after:bg-[var(--text)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]'}`}>
          {PAGE_LABEL[p]}
        </button>
      ))}
    </nav>
  );
}

export { StructurePage, scenesOf } from './StructurePage';
