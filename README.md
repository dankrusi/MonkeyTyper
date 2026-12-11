# Typebird

A little fullscreen typing game for kids. Pick a dictionary, find the letters on your keyboard, and watch Pip fly across the screen and clap when you finish a word.

**[Play Typebird](https://dankrusi.github.io/MonkeyTyper/)**

![Typing practice with a fox emoji, large outlined letters, and Pip the purple bird](docs/typebird.jpg)

## How to play

1. Choose **Alphabet A–Z**, **Animals**, **Tasty Food**, **Nature**, or **Everyday Things**. The game opens in fullscreen where the browser allows it.
2. Type the outlined letters in order. Correct letters fill in. A wrong key briefly marks the current letter in red so you can try again.
3. Use <kbd>Backspace</kbd> to undo a letter, <kbd>Enter</kbd> to skip to the next word, or <kbd>Esc</kbd> to go back to the picker.

Choose **FreeType** for a blank notepad with no prompts. The gear icon on the picker opens the custom dictionary editor. Enter one word per line and put an optional emoji after a comma.

```text
FOX, 🦊
RAINBOW, 🌈
PIP
```

Use **EN / DE** on the picker to switch between English and German practice words. No account or backend is needed. Your language choice, custom dictionaries, and FreeType draft stay in your browser.

## Run locally

With Node.js 24 and pnpm installed, run:

```sh
pnpm install
pnpm dev
```

Open [localhost on port 42424](http://127.0.0.1:42424/).

```sh
pnpm build  # Type-check and build into dist/
pnpm test   # Run Playwright tests using installed Google Chrome
```

Built with TypeScript, Vite, and plain CSS, with [Google Fonts](https://fonts.google.com/) and [Phosphor Icons](https://phosphoricons.com/). The GitHub Actions workflow builds the site and deploys it to GitHub Pages on every push to the default branch.
