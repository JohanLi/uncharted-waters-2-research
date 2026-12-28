# Dialog research tools

This directory contains the reproducible extractor for the English DOS
dialog/story script data. Player-facing behavior is documented in
[`dialog-system/`](..), while maintained storyline guides live in
[`game-details/storylines/`](../../game-details/storylines/).

## Extract

```sh
pnpm run extract-dialog
```

The command recreates the ignored `output/` directory:

- `messages.json`: legacy flat João message export;
- `story-scripts.json`: complete structural disassembly of all seven SNR pairs;
- `main-exe-vm.json`: executable offsets and story-script-VM dispatch evidence;
- `general-message-call-sites.json`: direct `MAIN.EXE` references to the
  combined `MESSAGE.DAT`/`MESSAGE2.DAT` namespace, with decoded text;
- `readable/story-script-N.md`: generated structural transcripts;
- `readable/dialogue-lines.csv`: one row per recognized dialog occurrence;
- `readable/instructions.csv`: reachable sequential VM instructions;
- `readable/control-flow.csv`: branch and fallthrough edges.

Interpretations and runtime observations belong in the hand-maintained
story script guides, keeping generated artifacts structural and reproducible.

SNR strings and generated files preserve the game's `$n` and `$s` name
placeholders and its `$dNN` and `$rNN` variable placeholders.

## Canonical documentation

- [Dialog-system overview](../README.md)
- [Technical research notes](./REVERSE_ENGINEERING.md)
- [Open questions](../open-questions.md)
- [Story script guides](../../game-details/storylines/README.md)

## Verification

```sh
pnpm test
pnpm run typecheck
```

When a binary interpretation changes, update the implementation, generated
field names, relevant story script guide, and regression tests together.
