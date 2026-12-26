# Social Text Styler

Turn plain text into Unicode-styled text for social media: bold, italic, script, upside down, Zalgo, Morse code and more. Type once, see 33 styles, copy the one you want.

## Web version

Open `index.html` in any modern browser. It is one file with nothing to install, and it works offline.

- Live preview of all 33 styles
- Copy button on every style, usable by mouse or keyboard
- Underline, strikethrough and overline on top of any style
- Favorites, pinned to the top

### Privacy and security

- Your text never leaves your browser. The page makes no network requests, and its Content Security Policy blocks them.
- Favorites are saved in your browser. Typed text is kept only for the open tab and is gone when you close it.
- There are no third-party scripts, fonts or trackers.

## Desktop version

`social_text_styler.py` is a small window with serif and sans-serif letters in bold, italic and underline. It needs Python 3.10 or newer with Tkinter, and no other packages.

```bash
python social_text_styler.py
```

## Good to know

Styled letters are special Unicode characters, not real formatting:

- **Screen readers often misread or skip them.** Use them for a word or two, and keep anything important in plain text.
- Search may not find styled words.
- Some apps and older devices show boxes instead. Zalgo and the modifiers look different from app to app.
- Some styles have no version of certain characters, so those stay plain.

## Tests

```bash
node --test tests/test_page.mjs
python -m unittest discover tests
```

After editing a script or style in `index.html`, refresh its security policy, or the browser will block the change:

```bash
node tests/test_page.mjs --update-policy
```

## Reporting a security problem

Use **Report a vulnerability** on this repository's Security tab. Please do not open a public issue for it.

## License

Public domain under the [Unlicense](LICENSE). Do whatever you want with it. It comes with no warranty.
