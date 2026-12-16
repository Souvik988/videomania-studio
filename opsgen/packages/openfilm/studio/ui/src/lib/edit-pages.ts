/**
 * The editor's pages (invideo / Resolve style): one editor, five jobs, switched from the top bar.
 *   edit      — the cut: viewer, timeline, the rail's panels
 *   audio     — the sound: a tall timeline, the track mixer, the clip's sound in the inspector
 *   color     — the grade: viewer, the Color page's grade (lib/color-grade) and wheels in the inspector
 *   preview   — watching it: the viewer alone
 *   structure — the story's shape: scenes and shots of the main track, with who and where is in them
 * A page is a layout over the same panes plus what the inspector shows; the cut, the selection and the playhead stay.
 */
import type { WorkspaceLayout } from './workspaces.ts';

export type EditPage = 'project' | 'edit' | 'audio' | 'color' | 'preview' | 'structure';
export const EDIT_PAGES: readonly EditPage[] = ['project', 'edit', 'audio', 'color', 'preview', 'structure'];
export const PAGE_LABEL: Record<EditPage, string> = { project: 'Project', edit: 'Edit', audio: 'Audio', color: 'Color', preview: 'Preview', structure: 'Structure' };
export const PAGE_KEY = 'opsgen.page.v1';

let current: EditPage = 'edit';
const listeners = new Set<(p: EditPage) => void>();

export const editPage = () => current;
export function setEditPage(p: EditPage) {
  if (p === current) return;
  current = p;
  try { localStorage.setItem(PAGE_KEY, p); } catch { /* the page is a convenience */ }
  for (const fn of listeners) fn(p);
}
export function onEditPage(fn: (p: EditPage) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export const readPage = (raw: string | null): EditPage => (EDIT_PAGES as readonly string[]).includes(raw ?? '') ? raw as EditPage : 'edit';

/**
 * The panes a page shows, over the Edit page's own layout (`edit`, what the person set up there, kept for coming back).
 * Sizes are the person's; only which panes are open changes, and the Audio page's taller timeline.
 */
export function pageLayout(page: EditPage, edit: WorkspaceLayout): WorkspaceLayout {
  switch (page) {
    case 'edit': return edit;
    case 'project': return { ...edit, timeline: false, inspector: false, layers: false, assets: false };
    case 'audio': return { ...edit, timeline: true, inspector: true, layers: false, assets: false, timelineEdge: 'top', timelineHeight: Math.max(edit.timelineHeight ?? 0, 300) };
    case 'color': return { ...edit, timeline: true, inspector: true, layers: false, assets: false, inspectorWidth: Math.max(edit.inspectorWidth, 380) };
    case 'preview': return { ...edit, timeline: false, inspector: false, layers: false, assets: false, chat: false };
    case 'structure': return { ...edit, timeline: true, inspector: false, layers: false, assets: false };
  }
}
