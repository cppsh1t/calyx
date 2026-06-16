# pi-tui Common UI Patterns

## Table of Contents

- [Pattern 1: Selection Dialog (SelectList)](#pattern-1-selection-dialog-selectlist)
- [Pattern 2: Async Operation with Cancel (Loader)](#pattern-2-async-operation-with-cancel-loader)
- [Pattern 3: Settings Panel (SettingsList)](#pattern-3-settings-panel-settingslist)
- [Pattern 4: Custom Interactive Selector](#pattern-4-custom-interactive-selector)
- [Pattern 5: Theme-Aware Component with Caching]((#pattern-5-theme-aware-component-with-caching)
- [Pattern 6: Container with Embedded Input (IME)](#pattern-6-container-with-embedded-input-ime)
- [Pattern 7: Rebuild on Invalidate (Theme Safety)](#pattern-7-rebuild-on-invalidate-theme-safety)

---

## Pattern 1: Selection Dialog (SelectList)

```typescript
import { Container, type SelectItem, SelectList, Text, matchesKey, Key } from "@earendil-works/pi-tui";
import { truncateToWidth } from "@earendil-works/pi-tui";

const items: SelectItem[] = [
  { value: "opt1", label: "Option 1", description: "First option" },
  { value: "opt2", label: "Option 2", description: "Second option" },
];

const container = new Container();

// Title
container.addChild(new Text("Pick an Option", 1, 0));

// SelectList
const selectList = new SelectList(items, Math.min(items.length, 10), {
  selectedPrefix: (t) => chalk.cyan(t),
  selectedText: (t) => chalk.cyan(t),
  description: (t) => chalk.gray(t),
  scrollInfo: (t) => chalk.dim(t),
  noMatch: (t) => chalk.yellow(t),
});
selectList.onSelect = (item) => {
  console.log("Selected:", item.value);
  tui.stop();
};
selectList.onCancel = () => {
  console.log("Cancelled");
  tui.stop();
};
container.addChild(selectList);

// Help text
container.addChild(new Text("↑↓ navigate · enter select · esc cancel", 1, 0));

tui.addChild(container);
tui.setFocus(container);
```

---

## Pattern 2: Async Operation with Cancel (Loader)

```typescript
import { CancellableLoader } from "@earendil-works/pi-tui";

const loader = new CancellableLoader(
  tui,
  (s) => chalk.cyan(s),
  (s) => chalk.gray(s),
  "Working..."
);

loader.onAbort = () => {
  console.log("Cancelled by user");
  tui.stop();
};

tui.addChild(loader);

// Pass loader.signal to async operations
fetchData(loader.signal)
  .then((data) => {
    loader.stop();
    tui.addChild(new Text(`Got: ${data}`));
    tui.requestRender();
  })
  .catch(() => {
    loader.stop();
    tui.requestRender();
  });
```

---

## Pattern 3: Settings Panel (SettingsList)

```typescript
import { SettingsList, Text, Container } from "@earendil-works/pi-tui";
import type { SettingItem } from "@earendil-works/pi-tui";

const items: SettingItem[] = [
  { id: "theme", label: "Theme", currentValue: "dark", values: ["dark", "light", "auto"] },
  { id: "model", label: "Model", currentValue: "gpt-4" },
  { id: "verbose", label: "Verbose", currentValue: "off", values: ["on", "off"] },
];

const settings = new SettingsList(
  items,
  Math.min(items.length + 2, 15),
  {
    label: (text, selected) => selected ? chalk.bold(text) : text,
    value: (text, selected) => chalk.cyan(text),
    description: (text) => chalk.gray(text),
    cursor: ">",
    hint: (text) => chalk.dim(text),
  },
  (id, newValue) => {
    console.log(`${id} = ${newValue}`);
    // Apply setting change
  },
  () => console.log("Cancelled"),
  { enableSearch: true }
);

const container = new Container();
container.addChild(new Text("Settings", 1, 1));
container.addChild(settings);
tui.addChild(container);
tui.setFocus(container);
```

---

## Pattern 4: Custom Interactive Selector

```typescript
import { matchesKey, Key, truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import type { Component } from "@earendil-works/pi-tui";

class MySelector implements Component {
  private items: string[];
  private selected = 0;
  private cachedWidth?: number;
  private cachedLines?: string[];

  public onSelect?: (item: string) => void;
  public onCancel?: () => void;

  constructor(items: string[]) {
    this.items = items;
  }

  handleInput(data: string): void {
    if (matchesKey(data, Key.up) && this.selected > 0) {
      this.selected--;
      this.invalidate();
      tui.requestRender();
    } else if (matchesKey(data, Key.down) && this.selected < this.items.length - 1) {
      this.selected++;
      this.invalidate();
      tui.requestRender();
    } else if (matchesKey(data, Key.enter)) {
      this.onSelect?.(this.items[this.selected]);
    } else if (matchesKey(data, Key.escape)) {
      this.onCancel?.();
    }
  }

  render(width: number): string[] {
    if (this.cachedLines && this.cachedWidth === width) {
      return this.cachedLines;
    }

    this.cachedLines = this.items.map((item, i) => {
      const prefix = i === this.selected ? "> " : "  ";
      return truncateToWidth(prefix + item, width);
    });
    this.cachedWidth = width;
    return this.cachedLines;
  }

  invalidate(): void {
    this.cachedWidth = undefined;
    this.cachedLines = undefined;
  }
}
```

---

## Pattern 5: Theme-Aware Component with Caching

```typescript
class ThemedDisplay implements Component {
  private message: string;
  private themeFn: (text: string) => string;
  private cachedWidth?: number;
  private cachedLines?: string[];

  constructor(message: string, themeFn: (text: string) => string) {
    this.message = message;
    this.themeFn = themeFn;
  }

  render(width: number): string[] {
    if (this.cachedLines && this.cachedWidth === width) {
      return this.cachedLines;
    }
    const line = this.themeFn(this.message);
    this.cachedLines = [truncateToWidth(line, width)];
    this.cachedWidth = width;
    return this.cachedLines;
  }

  invalidate(): void {
    this.cachedWidth = undefined;
    this.cachedLines = undefined;
  }
}
```

---

## Pattern 6: Container with Embedded Input (IME)

Containers with Input/Editor children **must** propagate `Focusable` for correct IME cursor positioning.

```typescript
import { Container, type Focusable, Input, CURSOR_MARKER } from "@earendil-works/pi-tui";

class SearchDialog extends Container implements Focusable {
  private searchInput: Input;

  private _focused = false;
  get focused(): boolean { return this._focused; }
  set focused(value: boolean) {
    this._focused = value;
    this.searchInput.focused = value;  // propagate to child
  }

  constructor() {
    super();
    this.searchInput = new Input();
    this.addChild(this.searchInput);
  }
}
```

---

## Pattern 7: Rebuild on Invalidate (Theme Safety)

When pre-baking theme colors into child components, rebuild content in `invalidate()`:

```typescript
class ThemedContainer extends Container {
  private message: string;
  private content: Text;

  constructor(message: string) {
    super();
    this.message = message;
    this.content = new Text("", 1, 0);
    this.addChild(this.content);
    this.updateDisplay();
  }

  private updateDisplay(): void {
    // Rebuild with current theme (called from constructor + invalidate)
    this.content.setText(chalk.cyan.bold(this.message));
  }

  override invalidate(): void {
    super.invalidate();    // clear child caches
    this.updateDisplay();  // rebuild themed content
  }
}
```

**When needed**: Pre-baked theme colors, syntax highlighting, complex themed layouts.
**When NOT needed**: Theme callbacks (functions passed to children), simple grouping, stateless render.

---

## Rendering Checklist

When creating any custom component, verify:

- [ ] Every line from `render()` fits within `width` (use `truncateToWidth`)
- [ ] `handleInput` calls `tui.requestRender()` after state changes
- [ ] `invalidate()` clears all cached state AND rebuilds themed content
- [ ] ANSI styles reapplied per line (don't rely on cross-line style carry)
- [ ] Caching implemented: `cachedWidth` + `cachedLines` pattern
- [ ] If contains Input/Editor child: implement `Focusable` with propagation
