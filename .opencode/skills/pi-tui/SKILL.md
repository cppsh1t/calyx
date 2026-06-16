---
name: pi-tui
description: "Build terminal UI (TUI) applications using @earendil-works/pi-tui. Use when creating interactive CLI apps, terminal-based editors, selection dialogs, settings panels, loading spinners, or any text-based user interface in Node.js/TypeScript. Triggers: 'build a TUI', 'terminal UI', 'interactive CLI', 'select list in terminal', 'text editor in terminal', 'cli menu', 'terminal spinner', 'ansi rendering'."
---

# pi-tui

Minimal terminal UI framework with differential rendering and synchronized output for flicker-free interactive CLI applications.

**Package**: `@earendil-works/pi-tui` (npm)
**Source**: [earendil-works/pi](https://github.com/earendil-works/pi)
**Latest**: 0.79.4 | **License**: MIT | **Node**: >=22.19.0

## Quick Start

```typescript
import { TUI, Text, Editor, ProcessTerminal, matchesKey } from "@earendil-works/pi-tui";

const terminal = new ProcessTerminal();
const tui = new TUI(terminal);

tui.addChild(new Text("Welcome!"));

const editor = new Editor(tui, editorTheme);
editor.onSubmit = (text) => {
  tui.addChild(new Text(`You said: ${text}`));
  tui.requestRender();
};
tui.addChild(editor);
tui.setFocus(editor);

tui.addInputListener((data) => {
  if (matchesKey(data, 'ctrl+c')) { tui.stop(); process.exit(0); }
});

tui.start();
```

## Architecture

### Component Model

Every component implements:

```typescript
interface Component {
  render(width: number): string[];   // Return lines, each MUST fit within width
  handleInput?(data: string): void;    // Receive keyboard input when focused
  invalidate?(): void;                 // Clear cached render state
}
```

### Focusable (IME Support)

Components with text cursors (Input, Editor) implement `Focusable`:

```typescript
interface Focusable {
  focused: boolean;  // Set by TUI on focus change
}
```

Use `CURSOR_MARKER` in render output to position hardware cursor. Container components with embedded inputs **must** propagate `focused` to child.

### Rendering

Three-strategy differential rendering:
1. **First render**: Full output, no scrollback clear
2. **Width/viewport change**: Full clear + re-render
3. **Normal update**: Cursor move + partial update

All wrapped in **synchronized output** (`CSI 2026`) for flicker-free rendering.

## Key Rules

1. **Each line from `render()` must not exceed `width`** - Use `truncateToWidth()` or `wrapTextWithAnsi()`
2. **Styles don't carry across lines** - TUI appends SGR reset per line; reapply styles per line
3. **Call `tui.requestRender()` after state changes** in `handleInput`
4. **Implement `invalidate()` properly** - Clear cached render AND rebuild theme-colored content
5. **Use `matchesKey()` with `Key.*` for input** - Supports Kitty keyboard protocol
6. **Cache render output** - Store `cachedWidth` + `cachedLines`, invalidate on state/theme change

## Component Index

| Component | Purpose |
|-----------|---------|
| `TUI` | Root container, manages rendering, focus, overlays |
| `Container` | Groups child components vertically |
| `Box` | Container with padding + background color |
| `Text` | Multi-line text with word wrapping |
| `TruncatedText` | Single-line, truncates to viewport width |
| `Input` | Single-line text input with horizontal scroll |
| `Editor` | Multi-line editor with autocomplete, paste handling |
| `Markdown` | Markdown rendering with syntax highlighting |
| `Loader` | Animated spinner |
| `CancellableLoader` | Spinner + Escape key cancellation + AbortSignal |
| `SelectList` | Interactive selection with keyboard nav + filter |
| `SettingsList` | Settings panel with value cycling + submenus |
| `Spacer` | Empty vertical lines |
| `Image` | Inline images (Kitty/iTerm2/Ghostty/WezTerm) |

For full API details, type signatures, and usage examples: [references/api.md](references/api.md)

## Key Detection

```typescript
import { matchesKey, Key } from "@earendil-works/pi-tui";

// Basic: Key.enter, Key.escape, Key.tab, Key.up, Key.down
// Modifiers: Key.ctrl("c"), Key.shift("tab"), Key.alt("left"), Key.ctrlShift("p")
// String: "enter", "ctrl+c", "shift+tab"

if (matchesKey(data, Key.up))      moveUp();
if (matchesKey(data, Key.enter))  submit();
if (matchesKey(data, Key.escape)) cancel();
```

## Utilities

```typescript
import { visibleWidth, truncateToWidth, wrapTextWithAnsi } from "@earendil-works/pi-tui";

visibleWidth("\x1b[31mHello\x1b[0m");         // 5 (ignores ANSI)
truncateToWidth("Hello World", 8);              // "Hello..." (preserves ANSI)
truncateToWidth("Hello World", 8, "");           // "Hello Wo" (no ellipsis)
wrapTextWithAnsi("long text here", 10);         // ["long text", "here"]
```

## Common UI Patterns

For ready-to-use patterns (selection dialog, async loader, settings panel, status indicator, custom editor): [references/patterns.md](references/patterns.md)

## Overlay System

Show components on top of existing content (dialogs, menus, modals):

```typescript
const handle = tui.showOverlay(component, {
  width: 60,              // or "80%"
  minWidth: 40,
  anchor: 'center',       // 9 positions available
  margin: 2,
  visible: (w, h) => w >= 100,
});

handle.hide();              // Permanent remove
handle.setHidden(true);    // Temporarily hide
handle.focus();             // Bring to front
handle.unfocus();           // Release input
tui.hideOverlay();          // Hide topmost
```
