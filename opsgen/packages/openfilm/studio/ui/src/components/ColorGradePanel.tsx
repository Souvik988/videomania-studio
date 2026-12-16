/**
 * The Color page's grade in the inspector (lib/color-grade): color wheels (lift, gamma, gain, global), then the basic
 * correction and color control sliders. Every control writes the picked clips' `filter` as one change, from each clip's
 * own grade, so the same push on several clips moves each from where it was.
 */
import * as React from 'react';
import { RotateCcw } from 'lucide-react';
import type { useT } from '@/i18n';
import type { Look, LookEdit, LookSet } from '@/lib/look';
import {
  BASIC_KEYS, COLOR_KEYS, VIGNETTE_KEYS, NEUTRAL_GRADE, SLIDER_RANGE, WHEEL_KEYS, colorGradeOf, isNeutralGrade, withColorGrade,
  type ColorGrade, type SliderKey, type Wheel, type WheelKey,
} from '@/lib/color-grade';
import { MIXED, Section, SectionAction, SliderField, type FieldApply } from './inspector-fields';

type T = ReturnType<typeof useT>;

const LABEL: Record<SliderKey | WheelKey, string> = {
  exposure: 'Exposure', contrast: 'Contrast', highlights: 'Highlights', shadows: 'Shadows', offset: 'Offset', sharpness: 'Sharpness',
  saturation: 'Saturation', vibrance: 'Vibrance', temperature: 'Temperature', tint: 'Tint', vignette: 'Vignette', vignetteSize: 'Vignette size',
  lift: 'Lift', gamma: 'Gamma', gain: 'Gain', global: 'Global',
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** An edit of each clip's grade. */
const gradeEdit = (fn: (g: ColorGrade) => ColorGrade): LookEdit => (read): LookSet => {
  const g = colorGradeOf(read('filter'));
  if (!g) return {};
  return { filter: withColorGrade(read('filter'), fn(g)) };
};

/** One color wheel: drag the puck toward a hue, double-click to put it back; the luminance under it. */
function ColorWheel({ label, value, onPreview, onCommit, onRevert }: {
  label: string;
  value: Wheel | null;
  onPreview: (w: Wheel) => void;
  onCommit: (w: Wheel) => void;
  onRevert: () => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [drag, setDrag] = React.useState<Wheel | null>(null);
  const shown = drag ?? value ?? NEUTRAL_GRADE.lift;
  const SIZE = 74;
  const at = (event: React.PointerEvent): Wheel => {
    const box = ref.current!.getBoundingClientRect();
    let x = ((event.clientX - box.left) / box.width) * 2 - 1;
    let y = -(((event.clientY - box.top) / box.height) * 2 - 1);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    /* a fine push: the wheel's edge is a strong one */
    return { x: r2(x), y: r2(y), lum: shown.lum };
  };
  return (
    <div className="flex min-w-0 flex-col items-center gap-1" data-color-wheel={label.toLowerCase()}>
      <div className="flex items-center gap-1 text-[10.5px] text-[var(--text-muted)]">
        {label}
        <button type="button" aria-label={`Reset ${label}`} className="rounded p-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
          onClick={() => onCommit({ x: 0, y: 0, lum: 0 })}><RotateCcw size={9} /></button>
      </div>
      <div ref={ref} role="slider" aria-label={`${label} wheel`} aria-valuetext={`${shown.x}, ${shown.y}`} tabIndex={0}
        className="relative cursor-crosshair touch-none rounded-full"
        style={{ width: SIZE, height: SIZE, background: 'radial-gradient(circle, rgba(128,128,128,1) 0%, rgba(128,128,128,0) 72%), conic-gradient(from 90deg, #f33, #f3f, #33f, #3ff, #3f3, #ff3, #f33)', boxShadow: 'inset 0 0 0 1px var(--border)' }}
        onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); const w = at(e); setDrag(w); onPreview(w); }}
        onPointerMove={(e) => { if (!drag) return; const w = at(e); setDrag(w); onPreview(w); }}
        onPointerUp={(e) => { if (!drag) return; const w = at(e); setDrag(null); onCommit(w); }}
        onPointerCancel={() => { setDrag(null); onRevert(); }}
        onDoubleClick={() => onCommit({ x: 0, y: 0, lum: shown.lum })}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.1 : 0.02;
          const d = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
          if (!d) return;
          e.preventDefault();
          onCommit({ x: r2(Math.max(-1, Math.min(1, shown.x + d[0]!))), y: r2(Math.max(-1, Math.min(1, shown.y + d[1]!))), lum: shown.lum });
        }}>
        <span className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${50 + shown.x * 50}%`, top: `${50 - shown.y * 50}%` }} />
      </div>
      <input type="range" min={-100} max={100} step={1} value={Math.round(shown.lum * 100)} aria-label={`${label} luminance`}
        className="w-[74px] accent-[var(--accent)]"
        onChange={(e) => { const w = { ...shown, lum: Number(e.target.value) / 100 }; setDrag(w); onPreview(w); }}
        onPointerUp={() => { if (drag) { onCommit(drag); setDrag(null); } }}
        onKeyUp={() => { if (drag) { onCommit(drag); setDrag(null); } }}
        onDoubleClick={() => onCommit({ ...shown, lum: 0 })} />
      <span className="text-[9.5px] tabular-nums text-[var(--text-faint)]">{shown.lum >= 0 ? '+' : ''}{shown.lum.toFixed(2)}</span>
    </div>
  );
}

export function ColorGradeSection({ look, t }: { look: Look; t: T }) {
  void t;
  const grade = look.common((read) => colorGradeOf(read('filter')));
  const readable = look.common((read) => colorGradeOf(read('filter')) != null);
  if (readable === false) {
    return (
      <Section id="color-grade" title="Color grading">
        <p className="text-[10.5px] leading-[15px] text-[var(--text-faint)]">This clip's filter is written by hand; the grade cannot read it.</p>
      </Section>
    );
  }
  const g = grade === MIXED || grade == null ? null : grade;
  const touched = look.common((read) => { const v = colorGradeOf(read('filter')); return v ? !isNeutralGrade(v) : false; });
  const slider = (key: SliderKey) => {
    const r = SLIDER_RANGE[key];
    const v = look.common((read) => colorGradeOf(read('filter'))?.[key] ?? null);
    const edit = (apply: FieldApply) => gradeEdit((now) => ({ ...now, [key]: Math.max(r.min, Math.min(r.max, apply(now[key]))) }));
    return (
      <SliderField key={key} label={LABEL[key]} value={v === null ? undefined : v} min={r.min} max={r.max} neutral={0} step={r.step} unit={r.unit}
        fieldMin={r.min} fieldMax={r.max}
        onPreview={(_, apply) => look.preview(edit(apply))}
        onCommit={(_, apply) => look.commit(edit(apply))}
        onRevert={() => look.revert()} />
    );
  };
  return (
    <>
      <Section id="color-wheels" title="Color wheels"
        aside={touched === false ? null : (
          <SectionAction label="Reset grade" onClick={() => look.commit(gradeEdit(() => ({ ...NEUTRAL_GRADE })))}><RotateCcw size={11} /></SectionAction>
        )}>
        <div className="grid grid-cols-2 gap-x-2 gap-y-3 py-1">
          {WHEEL_KEYS.map((key) => (
            <ColorWheel key={key} label={LABEL[key]} value={g ? g[key] : null}
              onPreview={(w) => look.preview(gradeEdit((now) => ({ ...now, [key]: w })))}
              onCommit={(w) => look.commit(gradeEdit((now) => ({ ...now, [key]: w })))}
              onRevert={() => look.revert()} />
          ))}
        </div>
      </Section>
      <Section id="color-basic" title="Basic correction">{BASIC_KEYS.map(slider)}</Section>
      <Section id="color-control" title="Color control">{COLOR_KEYS.map(slider)}</Section>
      <Section id="color-vignette" title="Vignette">{VIGNETTE_KEYS.map(slider)}</Section>
    </>
  );
}
