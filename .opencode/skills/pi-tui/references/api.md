# pi-tui API Reference

## Table of Contents

- [TUI (Root Container)](#tui-root-container)
- [Overlays](#overlays)
- [Terminal Interface](#terminal-interface)
- [Container](#container)
- [Box](#box)
- [Text](#text)
- [TruncatedText](#truncatedtext)
- [Input](#input)
- [Editor](#editor)
- [Markdown](#markdown)
- [Loader](#loader)
- [CancellableLoader](#cancellableloader)
- [SelectList](#selectlist)
- [SettingsList](#settingslist)
- [Spacer](#spacer)
- [Image](#image)
- [CombinedAutocompleteProvider](#combinedautocompleteprovider)
- [Key Detection]((#key-detection)
- [Utilities](#utilities)
- [Type Definitions](#type-definitions)

---

## TUI (Root Container)

Main container managing components, rendering, and focus.

```typescript
const tui = new TUI(terminal);
```

### Methods

| Method | Description |
|--------|-------------|
| `addChild(component)` | Add a child component |
| `removeChild(component)` | Remove a child component |
| `start()` | Start the TUI (enter raw mode, begin render loop) |
| `stop()` | Stop the TUI (exit raw mode) |
| `requestRender()` | Request re-render (call after state changes) |
| `setFocus(component)` | Set keyboard focus to component |
| `addInputListener(fn)` | Add global input listener (bypasses focus) |
| `showOverlay(component, options?)` | Show overlay on top of content |
| `hideOverlay()` | Hide topmost overlay |
| `hasOverlay()` | Check if any visible overlay is active |
| `setShowHardwareCursor(bool)` | Show/hide hardware cursor for IME |
| `onDebug` property | Callback for Shift+Ctrl+D debug key |

---

## Overlays

Render components on top without replacing existing content.

```typescript
const handle = tui.showOverlay(component, {
  // Sizing (number = absolute, string = percentage)
  width: 60,              // columns
  width: "80%",           // percentage of terminal
  minWidth: 40,           // minimum width floor
  maxHeight: 20,          // max rows
  maxHeight: "50%",       // percentage of terminal height

  // Anchor-based positioning (default: 'center')
  anchor: 'bottom-right', // 'center', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'top-center', 'bottom-center', 'left-center', 'right-center'
  offsetX: 2,
  offsetY: -1,

  // Percentage positioning (alternative to anchor)
  row: "25%",             // 0%=top, 100%=bottom
  col: "50%",             // 0%=left, 100%=right

  // Absolute positioning (overrides anchor/percent)
  row: 5,
  col: 10,

  // Margins
  margin: 2,              // all sides
  margin: { top: 1, right: 2, bottom: 1, left: 2 },

  // Responsive
  visible: (termWidth, termHeight) => termWidth >= 100,

  // Focus
  nonCapturing: true,     // don't auto-focus
});
```

**Resolution order**: minWidth floor → absolute row/col > percent > anchor → margin clamp → visible check

### OverlayHandle

| Method | Description |
|--------|-------------|
| `hide()` | Permanently remove |
| `setHidden(bool)` | Temporarily show/hide |
| `isHidden()` | Check visibility |
| `focus()` | Focus and bring to visual front |
| `unfocus()` | Release to normal fallback |
| `unfocus({ target })` | Release to specific component or null |
| `isFocused()` | Check if overlay has focus |

---

## Terminal Interface

```typescript
interface Terminal {
  start(onInput: (data: string) => void, onResize: () => void): void;
  stop(): void;
  write(data: string): void;
  get columns(): number;
  get rows(): number;
  moveBy(lines: number): void;
  hideCursor(): void;
  showCursor(): void;
  clearLine(): void;
  clearFromCursor(): void;
  clearScreen(): void;
}
```

**Built-in**: `ProcessTerminal` (stdin/stdout), `VirtualTerminal` (testing with @xterm/headless)

---

## Container

Groups child components vertically.

```typescript
const c = new Container();
c.addChild(component);
c.removeChild(component);
```

---

## Box

Container with padding and background.

```typescript
const box = new Box(
  1,                              // paddingX (default: 1)
  1,                              // paddingY (default: 1)
  (text) => chalk.bgGray(text)   // optional background function
);
box.addChild(new Text("Content"));
box.setBgFn((text) => chalk.bgBlue(text));  // change dynamically
```

---

## Text

Multi-line text with word wrapping.

```typescript
const text = new Text(
  "Hello World",                  // content
  1,                              // paddingX (default: 1)
  1,                              // paddingY (default: 1)
  (text) => chalk.bgGray(text)   // optional background
);
text.setText("Updated");
text.setCustomBgFn((text) => chalk.bgBlue(text));
```

---

## TruncatedText

Single-line text truncated to viewport width.

```typescript
const t = new TruncatedText("Long text...", 0, 0);
```

---

## Input

Single-line input with horizontal scrolling.

```typescript
const input = new Input();
input.onSubmit = (value) => console.log(value);
input.setValue("initial");
input.getValue();
```

**Key bindings**: Enter (submit), Ctrl+A/E (line start/end), Ctrl+W/Alt+Backspace (delete word back), Ctrl+U (delete to start), Ctrl+K (delete to end), Ctrl+Left/Right & Alt+Left/Right (word nav), arrows/backspace/delete

---

## Editor

Multi-line editor with autocomplete, paste handling, scrolling.

```typescript
interface EditorTheme {
  borderColor: (str: string) => string;
  selectList: SelectListTheme;
}

interface EditorOptions {
  paddingX?: number;  // default: 0
}

const editor = new Editor(tui, theme, options?);
editor.onSubmit = (text) => { /* ... */ };
editor.onChange = (text) => { /* ... */ };
editor.disableSubmit = true;
editor.setAutocompleteProvider(provider);
editor.borderColor = (s) => chalk.blue(s);
editor.setPaddingX(1);
editor.getPaddingX();
```

**Features**: Multi-line with word wrap, slash command autocomplete (`/`), file path autocomplete (Tab), paste markers for >10 lines, horizontal lines, fake cursor.

**Key bindings**: Enter (submit), Shift+Enter/Ctrl+Enter/Alt+Enter (newline), Tab (autocomplete), Ctrl+K (delete to EOL), Ctrl+U (delete to SOL), Ctrl+W/Alt+Backspace (delete word back), Alt+D/Alt+Delete (delete word fwd), Ctrl+A/E (line start/end), Ctrl+] (jump fwd to char), Ctrl+Alt+] (jump back to char), arrows/backspace/delete

---

## Markdown

Renders markdown with syntax highlighting.

```typescript
interface MarkdownTheme {
  heading: (text: string) => string;
  link: (text: string) => string;
  linkUrl: (text: string) => string;
  code: (text: string) => string;
  codeBlock: (text: string) => string;
  codeBlockBorder: (text: string) => string;
  quote: (text: string) => string;
  quoteBorder: (text: string) => string;
  hr: (text: string) => string;
  listBullet: (text: string) => string;
  bold: (text: string) => string;
  italic: (text: string) => string;
  strikethrough: (text: string) => string;
  underline: (text: string) => string;
  highlightCode?: (code: string, lang?: string) => string[];
}

interface DefaultTextStyle {
  color?: (text: string) => string;
  bgColor?: (text: string) => string;
  bold?: boolean;
  italic?: boolean;
  strikethrough?: boolean;
  underline?: boolean;
}

const md = new Markdown(
  "# Hello\n\n**bold**", 1, 1, theme, defaultStyle?
);
md.setText("Updated");
```

**Supports**: headings, bold, italic, code blocks, lists, links, blockquotes, HTML→plain text, optional `highlightCode` for syntax highlighting, render caching.

---

## Loader

Animated loading spinner.

```typescript
const loader = new Loader(
  tui,                           // TUI instance
  (s) => chalk.cyan(s),          // spinner color
  (s) => chalk.gray(s),          // message color
  "Loading..."                   // message (default: "Loading...")
);
loader.start();
loader.setMessage("Still loading...");
loader.stop();
```

---

## CancellableLoader

Extends Loader with Escape + AbortSignal.

```typescript
const loader = new CancellableLoader(tui, spinnerColor, msgColor, "Working...");
loader.onAbort = () => done(null);       // called on Escape
doAsyncWork(loader.signal).then(done);  // signal aborted on Escape
// loader.signal: AbortSignal
// loader.aborted: boolean
```

---

## SelectList

Interactive list with keyboard navigation and filter.

```typescript
interface SelectItem {
  value: string;
  label: string;
  description?: string;
}

interface SelectListTheme {
  selectedPrefix: (text: string) => string;
  selectedText: (text: string) => string;
  description: (text: string) => string;
  scrollInfo: (text: string) => string;
  noMatch: (text: string) => string;
}

const list = new SelectList(items, 5, theme);
list.onSelect = (item) => { /* item: SelectItem */ };
list.onCancel = () => { /* ... */ };
list.onSelectionChange = (item) => { /* ... */ };
list.setFilter("opt"); // filter items
```

**Controls**: arrows (navigate), Enter (select), Escape (cancel)

---

## SettingsList

Settings panel with value cycling and submenus.

```typescript
interface SettingItem {
  id: string;
  label: string;
  description?: string;
  currentValue: string;
  values?: string[];  // cycle with Enter/Space
  submenu?: (currentValue: string, done: (selectedValue?: string) => void) => Component;
}

interface SettingsListTheme {
  label: (text: string, selected: boolean) => string;
  value: (text: string, selected: boolean) => string;
  description: (text: string) => string;
  cursor: string;
  hint: (text: string) => string;
}

const settings = new SettingsList(
  items, 10, theme,
  (id, newValue) => { /* value changed */ },
  () => { /* cancelled */ },
  { enableSearch: true }  // optional fuzzy search
);
settings.updateValue("theme", "light");
```

**Controls**: arrows (navigate), Enter/Space (activate), Escape (cancel)

---

## Spacer

```typescript
const spacer = new Spacer(2); // 2 empty lines (default: 1)
```

---

## Image

Inline images for Kitty/iTerm2/Ghostty/WezTerm terminals.

```typescript
interface ImageTheme { fallbackColor: (str: string) => string; }
interface ImageOptions {
  maxWidthCells?: number;
  maxHeightCells?: number;
  filename?: string;
}

const image = new Image(base64Data, "image/png", theme, options?);
```

Supports: PNG, JPEG, GIF, WebP. Falls back to text placeholder on unsupported terminals.

---

## CombinedAutocompleteProvider

Slash commands + file paths autocomplete.

```typescript
import { CombinedAutocompleteProvider } from "@earendil-works/pi-tui";

const provider = new CombinedAutocompleteProvider(
  [
    { name: "help", description: "Show help" },
    { name: "clear", description: "Clear screen" },
  ],
  process.cwd()
);
editor.setAutocompleteProvider(provider);
```

**Features**: `/` for slash commands, Tab for file paths, `~/` `./` `../` `@` prefix support.

---

## Key Detection

```typescript
import { matchesKey, Key } from "@earendil-works/pi-tui";

// Use Key.* for autocomplete
Key.enter, Key.escape, Key.tab, Key.space, Key.backspace, Key.delete, Key.home, Key.end
Key.up, Key.down, Key.left, Key.right
Key.ctrl("c"), Key.shift("tab"), Key.alt("left"), Key.ctrlShift("p")

// String format also works
"enter", "ctrl+c", "shift+tab", "ctrl+shift+p"
```

Supports Kitty keyboard protocol.

---

## Utilities

```typescript
import { visibleWidth, truncateToWidth, wrapTextWithAnsi, CURSOR_MARKER, isKeyRelease } from "@earendil-works/pi-tui";

visibleWidth(str)                          // display width, ignores ANSI
truncateToWidth(str, width, ellipsis?)    // truncate preserving ANSI, default ellipsis="..."
wrapTextWithAnsi(str, width)              // word wrap preserving ANSI
CURSOR_MARKER                             // zero-width APC sequence for IME cursor positioning
isKeyRelease(data)                        // check if key release event (Kitty protocol)
```

---

## Type Definitions

```typescript
// Core interfaces
interface Component {
  render(width: number): string[];
  handleInput?(data: string): void;
  invalidate(): void;
}

interface Focusable {
  focused: boolean;
}
```

---

## Debug

```bash
PI_TUI_WRITE_LOG=/tmp/tui-ansi.log npx tsx app.ts
```

Captures raw ANSI stream to file.
