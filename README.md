# GafiEmoji

**Emojis at your fingertips.** GafiEmoji is a Chrome and Edge extension that suggests emojis as you type and includes a full, searchable emoji picker.

## Features

- Type `:` and press **Tab** to open the full emoji picker, similar to the WhatsApp emoji selector.
- Browse all 1,919 Unicode emoji entries in a scrollable grid.
- Search the full catalogue by English name, shortcode or related keyword.
- Recently used matching emojis move to the top of search results; the most recently inserted match appears first.
- Recent emoji usage is saved locally and remains available after reloading the page.
- Browse by category: Smileys, People, Animals, Food & Drink, Activities, Travel, Objects, Symbols, Flags and Skin tones.
- Automatic conversion of recognized shortcodes, for example `:sob:` → 😭.
- More than 16,500 searchable English aliases across the catalogue.
- Multi-word searches such as `:red heart:`.
- Navigate the picker with the arrow keys and press Enter to insert the selected emoji.
- Click any emoji to insert it at the original text cursor.
- Works in standard text inputs, textareas and many contenteditable editors.
- Local processing: text is never sent to an external server.

## Installation (developer mode)

1. Download this repository using **Code → Download ZIP**.
2. Extract the ZIP file.
3. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
4. Enable **Developer mode**.
5. Select **Load unpacked** and choose the extracted GafiEmoji folder.
6. Open a regular webpage and try `:sob:` or open the picker using `:` followed by **Tab**.

## Usage

- Type `:` in a text field to show quick suggestions.
- With only `:` entered, press **Space** or **Enter** to close suggestions and continue typing normally.
- Press **Tab** immediately after `:` to open the full emoji picker.
- Type into the search box to filter all emojis by name or keyword.
- Select a category to browse a specific emoji group.
- Use **↑ / ↓ / ← / →** to navigate the grid.
- Press **Enter** or click an emoji to insert it.
- Press **Esc** to close the picker.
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
