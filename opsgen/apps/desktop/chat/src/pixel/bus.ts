/**
 * The live conversation, shared with the Agent Lens workspace (shell/pixel/lens): the chat publishes the store of the
 * turn it is showing, the workspace subscribes. One page, so a module is enough.
 */
import type { CrewItem } from './crew-model';

interface Store { get(): unknown; subscribe(fn: () => void): () => void }
let store: Store | null = null;
let unsub: (() => void) | null = null;
const listeners = new Set<() => void>();
let snapshot: CrewItem[] = [];

const emit = () => { snapshot = (store?.get() as CrewItem[] | undefined) ?? []; listeners.forEach((l) => l()); };

export function publishLiveStore(next: Store | null): void {
  if (next === store) return;
  unsub?.();
  store = next;
  unsub = next ? next.subscribe(emit) : null;
  emit();
}

export const liveItems = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  get(): CrewItem[] { return snapshot; },
};

/* The chat registers how it sends (its composer's own text and submit), so the Agent Lens sends exactly as typing does. */
let sender: ((text: string) => void) | null = null;
export function registerSender(fn: (text: string) => void): () => void {
  sender = fn;
  return () => { if (sender === fn) sender = null; };
}

/** Send words to the agent through the chat's own composer (the same path as typing there). */
export function sendToAgent(text: string): boolean {
  if (sender) { remember(text); sender(text); return true; }
  const editor = document.querySelector<HTMLElement>('#of-chat [contenteditable="true"]');
  if (!editor) return false;
  editor.focus();
  document.execCommand('selectAll', false);
  document.execCommand('insertText', false, text);
  /* the composer's own send button (a synthetic Enter is not taken as the person's key) */
  setTimeout(() => {
    const send = [...document.querySelectorAll<HTMLButtonElement>('#of-chat button')].find((b) => /^send/i.test(b.getAttribute('aria-label') ?? ''));
    send?.click();
  }, 80);
  remember(text);
  return true;
}

/* What the person sends from the chat itself (Enter or its send button): the workspace shows it as the prompt. */
const promptListeners = new Set<() => void>();
export const lastPrompt = {
  subscribe(fn: () => void) { promptListeners.add(fn); return () => { promptListeners.delete(fn); }; },
  get(): string { try { return localStorage.getItem('opsgen.lastPrompt.' + location.pathname) ?? ''; } catch { return ''; } },
};
function remember(text: string) {
  const t = text.trim();
  if (!t) return;
  try { localStorage.setItem('opsgen.lastPrompt.' + location.pathname, t); } catch { /* shown for this run only */ }
  promptListeners.forEach((l) => l());
}
if (typeof document !== 'undefined') {
  const editorText = () => document.querySelector<HTMLElement>('#of-chat [contenteditable="true"]')?.innerText ?? '';
  document.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (e.key === 'Enter' && !e.shiftKey && el?.closest('#of-chat [contenteditable="true"]')) remember(editorText());
  }, true);
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest('#of-chat button');
    if (btn && /^send/i.test(btn.getAttribute('aria-label') ?? '')) remember(editorText());
  }, true);
}

/** The person's latest message, from the chat's own conversation (its turns), so it is right whichever view sent it. */
export function publishPrompt(prompt: string | undefined): void {
  if (prompt && prompt !== lastPrompt.get()) remember(prompt);
}
