/**
 * The timeline's vertical tool column (invideo's tool strip, in the Opscode system), each a real tool of OpsGen's:
 * Selection (V) and Blade (C) are the timeline's pointer modes; Ripple trim start / end (Q / W), Select forward (])
 * and Split at playhead (⌘B) run its commands; Insert Text, Insert Shape and Insert Adjustment Clip open the library
 * on text, stickers and looks (a look on a track of its own is OpsGen's adjustment layer: it grades what is under it);
 * Pin comment puts a marker at the playhead (M). Tooltips name the key.
 */
import * as React from 'react';
import { ArrowRightToLine, Diamond, FileText, Layers2, MapPin, MousePointer2, Scissors, Shapes, SplitSquareHorizontal, StepBack, StepForward, Type } from 'lucide-react';
import type { TimelineCommands } from './Timeline';

export function ToolColumn({ commands, onLibrary, onMarker, semantic = false, onSemantic, keyframes = false, onKeyframes }: {
  commands: React.MutableRefObject<TimelineCommands | null>;
  /** opens the library drawer on a category (text, sticker, filter) */
  onLibrary: (category: string) => void;
  onMarker: () => void;
  /** Semantic editing: the timeline as the film's transcript (components/SemanticEditor) */
  semantic?: boolean;
  onSemantic?: (on: boolean) => void;
  /** the Keyframe tab (components/KeyframePanel) */
  keyframes?: boolean;
  onKeyframes?: (on: boolean) => void;
}) {
  const [mode, setMode] = React.useState<'select' | 'split'>('select');
  const pick = (m: 'select' | 'split') => { setMode(m); commands.current?.setMode(m); };
  React.useEffect(() => {
    /* follow V / C typed on the timeline */
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'v' || e.key === 'V') setMode('select');
      if (e.key === 'c' || e.key === 'C') setMode('split');
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const b = (label: string, icon: React.ReactNode, onClick: () => void, pressed?: boolean) => (
    <button type="button" className="oc-ib" title={label} aria-label={label} onClick={onClick} {...(pressed != null ? { 'aria-pressed': pressed } : {})}>{icon}</button>
  );
  return (
    <nav className="oc-tools" aria-label="Timeline tools" data-tool-column="">
      {b('Selection (V)', <MousePointer2 size={14} />, () => pick('select'), mode === 'select')}
      {b('Blade (C)', <Scissors size={14} />, () => pick('split'), mode === 'split')}
      <hr />
      {b('Ripple trim start to playhead (Q)', <StepBack size={14} />, () => commands.current?.rippleTrimStart())}
      {b('Ripple trim end from playhead (W)', <StepForward size={14} />, () => commands.current?.rippleTrimEnd())}
      {b('Track select forward (])', <ArrowRightToLine size={14} />, () => commands.current?.selectSide(1))}
      {b('Split at playhead (⌘B)', <SplitSquareHorizontal size={14} />, () => commands.current?.split())}
      <hr />
      {b('Insert Text', <Type size={14} />, () => onLibrary('text'))}
      {b('Insert Shape', <Shapes size={14} />, () => onLibrary('sticker'))}
      {b('Insert Adjustment Clip', <Layers2 size={14} />, () => onLibrary('filter'))}
      <hr />
      {b('Pin comment (M)', <MapPin size={14} />, onMarker)}
      <hr />
      {onSemantic ? b('Semantic editing: edit by the transcript', <FileText size={14} />, () => onSemantic(!semantic), semantic) : null}
      {onKeyframes ? b('Keyframes of the selected clip', <Diamond size={14} />, () => onKeyframes(!keyframes), keyframes) : null}
    </nav>
  );
}
