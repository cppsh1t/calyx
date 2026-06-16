import {
  TUI,
  Text,
  Editor,
  ProcessTerminal,
  matchesKey,
  Key,
  Box,
  Spacer,
} from "@earendil-works/pi-tui";
import chalk from "chalk";

/**
 * Minimal pi-tui demo for calyx-cli.
 * Shows:
 *   - TUI + ProcessTerminal bootstrap
 *   - Box + Text + Spacer layout
 *   - Editor with submit callback
 *   - Global input listener (Ctrl+C to exit)
 *
 * Run: pnpm --filter calyx-cli dev
 */

function main(): void {
  const terminal = new ProcessTerminal();
  const tui = new TUI(terminal);

  // --- Header ---
  const header = new Box(1, 0, (s) => chalk.bgCyan.black(s));
  header.addChild(new Text(chalk.bold("  Calyx CLI"), 0, 0));
  tui.addChild(header);

  // --- Welcome ---
  tui.addChild(new Spacer(1));
  tui.addChild(new Text("Welcome to calyx-cli. Type a message below and press Enter.", 1, 0));
  tui.addChild(new Spacer(1));

  // --- Editor ---
  const editor = new Editor(tui, {
    borderColor: (s) => chalk.cyan(s),
    selectList: {
      selectedPrefix: (s) => chalk.cyan(s),
      selectedText: (s) => chalk.bold.cyan(s),
      description: (s) => chalk.gray(s),
      scrollInfo: (s) => chalk.gray(s),
      noMatch: (s) => chalk.gray(s),
    },
  });

  editor.onSubmit = (text: string) => {
    if (text.trim() === "") return;
    tui.removeChild(editor);
    tui.addChild(new Text(chalk.green("You said: ") + text, 1, 0));
    tui.addChild(new Spacer(1));
    tui.addChild(editor);
    tui.setFocus(editor);
  };

  tui.addChild(editor);
  tui.setFocus(editor);

  // --- Footer ---
  tui.addChild(new Spacer(1));
  tui.addChild(new Text(chalk.dim("Press Ctrl+C to exit"), 1, 0));

  // --- Global key handler ---
  tui.addInputListener((data: string) => {
    if (matchesKey(data, Key.ctrl("c"))) {
      tui.stop();
      process.exit(0);
    }
    return undefined;
  });

  tui.start();
}

main();
