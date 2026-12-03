# GafiEmoji

**Emojis at your fingertips.** GafiEmoji is a Chrome and Edge extension that suggests emojis as you type shortcodes such as `:sob:` and inserts them directly into text fields.

## Features

- Instant emoji suggestions when you type `: ` followed by a search term.
- Automatic conversion of recognized shortcodes, for example `:sob:` → 😭.
- 1,919 Unicode emoji entries, including sequences and skin-tone modifiers.
- English-only names, shortcodes and search keywords.
- More than 16,523 searchable aliases across the catalogue.
- Search by emoji name, shortcode or related keyword.
- Multi-word searches such as `:red heart:`.
- Accent-free English search normalization.
- Navigate suggestions with the arrow keys and select with Enter or a click.
- Works in standard text inputs, textareas and many contenteditable editors.
- Local processing: text is never sent to an external server.

## Installation (developer mode)

1. Download this repository using **Code → Download ZIP**.
2. Extract the ZIP file.
3. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
4. Enable **Developer mode**.
5. Select **Load unpacked** and choose the extracted GafiEmoji folder.
6. Open a regular webpage and try `:sob:`, `:heart:` or `:red heart:`.

## Usage

- Type `:` followed by a search term in a text field.
- Continue typing to filter the suggestions, for example `:smil`.
- Use **↑ / ↓** to navigate the results.
- Press **Enter** or click a suggestion to insert it.
- Press **Esc** to close the suggestions.
- With automatic conversion enabled, a recognized shortcode is replaced as soon as you type its closing colon, for example `:sob:`.

The extension popup lets you enable or disable suggestions and automatic conversion.

## Compatibility and limitations

GafiEmoji is injected into HTTP and HTTPS pages and supports common HTML text fields, textareas and many rich-text editors. Compatibility depends on each website: highly customized editors, closed Shadow DOM components and custom input systems may limit detection or insertion.

Like other browser extensions, GafiEmoji cannot run on protected browser pages such as `chrome://` pages, the Chrome Web Store, or native desktop applications.

## Emoji catalogue and attribution

The bundled English keyword catalogue combines data from [emojilib](https://github.com/muan/emojilib) and [iamcal/emoji-data](https://github.com/iamcal/emoji-data). Both projects are distributed under the MIT License. Their license texts and notices are included in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Privacy

The extension does not make network requests, use analytics or collect typed content. The emoji catalogue is bundled with the extension and preferences are stored locally using `chrome.storage.local`.

## Development

No Node.js, npm or build process is required. The project uses Manifest V3 and plain JavaScript.

## License

MIT. See [LICENSE](LICENSE).
