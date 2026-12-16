/**
 * The left rail (Claude Editor's clean layout): the viewer and the timeline are the editor; everything else waits behind
 * one icon here and opens only when it is clicked. A second click closes it. Library categories open the library drawer
 * on the left on that category (lib/left-rail); Properties, Layers and Agent toggle their panes.
 */
import React from 'react';
import { Bot, Clapperboard, FolderOpen, Film, Layers, Music, SlidersHorizontal, Sparkles, Sticker, Subtitles, Type, Volume2, Wand2, Shuffle, LayoutTemplate } from 'lucide-react';
import { RAIL_WIDTH } from '@/lib/workspaces';
import { railShow, useRailCategory } from '@/lib/left-rail';

type Pane = 'inspector' | 'layers' | 'chat';
const ITEMS: Array<{ id: string; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }> }> = [
  { id: 'media', label: 'Media', icon: Film },
  { id: 'effect', label: 'Effects', icon: Sparkles },
  { id: 'transition', label: 'Transitions', icon: Shuffle },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'captions', label: 'Captions', icon: Subtitles },
  { id: 'sound', label: 'Sounds', icon: Volume2 },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'filter', label: 'Looks', icon: Wand2 },
  { id: 'sticker', label: 'Stickers', icon: Sticker },
  { id: 'template', label: 'Templates', icon: LayoutTemplate },
];

export function LeftRail({ left, libraryOpen, onLibrary, panes, onPane, hasChat, binOpen = false, onBin }: {
  left: number;
  libraryOpen: boolean;
  onLibrary: (open: boolean) => void;
  panes: Record<Pane, boolean>;
  onPane: (pane: Pane, open: boolean) => void;
  hasChat: boolean;
  /** the Bin (components/BinPanel): media, timelines, edit index, markers, effects, transitions, fonts, LUTs */
  binOpen?: boolean;
  onBin?: (open: boolean) => void;
}) {
  const current = useRailCategory();
  /* its spoken name says what it opens ("Sounds library", "Layers panel"), so it is not mistaken for the library's own
     "Sounds" tab or the Layers pane's title */
  const button = (on: boolean, label: string, Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>, onClick: () => void, key: string, spoken = `${label} panel`) => (
    <button key={key} type="button" onClick={onClick} aria-pressed={on} title={label} aria-label={spoken}
      className={`group flex h-[46px] w-full flex-col items-center justify-center gap-[3px] rounded-md text-[9.5px] leading-none transition ${on ? 'bg-[var(--bg-hover)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]'}`}>
      <Icon size={17} strokeWidth={on ? 2.2 : 1.8} />
      <span className="max-w-full truncate px-0.5">{label}</span>
    </button>
  );
  return (
    <nav data-studio-left-rail="" aria-label="Editor panels"
      className="fixed bottom-0 z-[35] flex flex-col gap-0.5 overflow-y-auto border-r border-[var(--border)] bg-[var(--bg-panel)] px-1 py-1.5 [scrollbar-width:none]"
      style={{ left, top: 32, width: RAIL_WIDTH }}>
      {onBin ? button(binOpen, 'Bin', FolderOpen, () => onBin(!binOpen), 'bin') : null}
      {ITEMS.map(({ id, label, icon }) => {
        const on = libraryOpen && current === id;
        return button(on, label, icon, () => {
          if (on) { onLibrary(false); return; }
          railShow(id);
          onLibrary(true);
        }, id, `${label} library`);
      })}
      <div className="my-1 h-px shrink-0 bg-[var(--border)]" />
      {button(panes.inspector, 'Properties', SlidersHorizontal, () => onPane('inspector', !panes.inspector), 'inspector')}
      {button(panes.layers, 'Layers', Layers, () => onPane('layers', !panes.layers), 'layers')}
      {hasChat ? button(panes.chat, 'Agent', Bot, () => onPane('chat', !panes.chat), 'chat') : null}
      <div className="flex-1" />
      <div className="grid h-8 place-items-center text-[var(--text-muted)]" title="Claude Editor"><Clapperboard size={15} /></div>
    </nav>
  );
}
