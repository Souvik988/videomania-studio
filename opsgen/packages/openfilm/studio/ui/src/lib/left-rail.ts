/**
 * The left rail's category: which library category the rail last opened. The library drawer follows it (and hides its
 * own row of category tabs while the rail drives it), so one click on the rail opens exactly one list.
 */
import React from 'react';

let current: string | null = null;
const listeners = new Set<(cat: string | null) => void>();

export const railActive = () => current;

export function railShow(cat: string) {
  current = cat;
  for (const fn of listeners) fn(cat);
}

export function onRailShow(fn: (cat: string | null) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function useRailCategory(): string | null {
  const [cat, setCat] = React.useState(current);
  React.useEffect(() => onRailShow(setCat), []);
  return cat;
}
