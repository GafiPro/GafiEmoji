# Manual test checklist

Run these checks after loading the folder through the browser's extension developer mode.

## Quick suggestions and full picker
- [ ] In a normal text input, type `:` and confirm quick suggestions open.
- [ ] After typing only `:`, press **Space** and confirm suggestions close while the space is inserted normally.
- [ ] After typing only `:`, press **Enter** and confirm suggestions close without inserting an emoji.
- [ ] Type `:fire` and press **Enter**; confirm the selected emoji is still inserted.
- [ ] Press **Tab** immediately after `:` and confirm the full emoji picker opens.
- [ ] Confirm the picker shows the complete emoji catalogue, not only the quick suggestions.
- [ ] Search for `trombone` and confirm 🎺 is suggested.
- [ ] Select an emoji, search for a keyword that matches it and confirm it moves to the top.
- [ ] Use a different matching emoji and confirm the most recently used one appears first.
- [ ] Reload the page and confirm the recent-use order is preserved.
- [ ] Confirm results with no recent matches keep their normal relevance order.
- [ ] Search for `red heart` and confirm ❤️ is suggested.
- [ ] Click the picker search field and type; confirm text stays in the picker instead of the host webpage.
- [ ] After opening the picker with `:` then Tab, type immediately and confirm the search field receives the keys.
- [ ] Press Tab while the picker is open and confirm focus stays in the search field.
- [ ] Switch between categories and confirm the grid updates.
- [ ] Use Arrow Up, Arrow Down, Arrow Left and Arrow Right to move through the grid.
- [ ] Press Enter or click an emoji and confirm it is inserted at the original caret.
- [ ] Press Escape and confirm the picker closes without inserting anything.

## Shortcode conversion
- [ ] Type `:sob:` and confirm it becomes 😭 when automatic conversion is enabled.
- [ ] Type `:cry:` and confirm it becomes 😢.
- [ ] Type `:fire:` and confirm it becomes 🔥.
- [ ] Type text before and after the shortcode and confirm it is preserved.

## Editors and websites
- [ ] Test a textarea.
- [ ] Test a contenteditable editor (for example, a webmail composer).
- [ ] Test a chat composer in a web app.
- [ ] Test a long textarea with scrolling and a caret on a later line.
- [ ] Test a field inside an iframe, where the website permits extension injection.

## Settings and edge cases
- [ ] Disable suggestions in the popup and confirm the picker no longer opens.
- [ ] Re-enable suggestions, then disable automatic conversion and confirm shortcodes are left unchanged.
- [ ] Confirm password, number, date and file inputs are ignored.
- [ ] Confirm the extension remains local and makes no network requests.

Browser-internal pages, protected store pages, native desktop applications and some custom editors are outside the extension's control.
