/**
 * The app's window: Studio's editor, as the open-source Studio is (its App, unchanged), and the chat in the column
 * Studio leaves for it (lib/host.ts `panel`). One page, one theme, one layer of dialogs over both.
 */
import { host } from './bridge';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from 'opsgen/studio-ui/App.tsx';
import { FocusNav } from 'opsgen/studio-ui/components/FocusNav.tsx';
import { applyStudioHost } from 'opsgen/studio-ui/lib/host.ts';
import { mountChat } from '../chat/src/mount';
import { CanvasModelPicker, canvasWritingModel } from '../chat/src/components/ModelPopover';
import './shell.css';
import '../chat/src/chat.css';
import './pixel/pixel-skin.css';
import { applySkin } from '../chat/src/pixel/skin';
import './pixel/lens/lens.css';
import './pixel/lens/stage.css';
import { Workspace } from './pixel/lens/Workspace';

host.canvasWriting = { Picker: CanvasModelPicker, selection: canvasWritingModel };
applyStudioHost();
applySkin();
createRoot(document.getElementById('root')!).render(<StrictMode><FocusNav /><App /><Workspace /></StrictMode>);
void mountChat(document.getElementById('of-chat')!);
