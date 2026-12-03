# Manual test checklist

Run these checks after loading the folder through the browser's extension developer mode.

## Core behaviour
- [ ] In a normal text input, type `:` and confirm suggestions open.
- [ ] Continue with `:sob` and confirm the list filters to crying-related emoji.
- [ ] Type `:sob:` and confirm it becomes 😭 when automatic conversion is enabled.
- [ ] Type `:cry:` and confirm it becomes 😢.
- [ ] Type `:fire:` and confirm it becomes 🔥.
- [ ] Type `:red heart:` and confirm the red heart is suggested.
- [ ] Type `:smile:` and confirm smile emojis are suggested.
- [ ] Search for `:trombone:` and confirm 🎺 is suggested.
- [ ] Search for `:skin tone 2:` and confirm skin-tone entries are available.
- [ ] Use Arrow Up / Arrow Down and Enter to choose an item.
- [ ] Click a suggestion and confirm the shortcode is replaced at the caret.
- [ ] Type text before and after the shortcode and confirm it is preserved.

## Editors and websites
- [ ] Test a textarea.
- [ ] Test a contenteditable editor (for example, a webmail composer).
- [ ] Test a chat composer in a web app.
- [ ] Test a long textarea with scrolling and a caret on a later line.
- [ ] Test a field inside an iframe, where the website permits extension injection.

## Settings and edge cases
- [ ] Disable suggestions in the popup and confirm the panel no longer appears.
- [ ] Re-enable suggestions, then disable automatic conversion and confirm shortcodes are left unchanged.
- [ ] Confirm Escape closes the panel without inserting an emoji.
- [ ] Confirm password, number, date and file inputs are ignored.
- [ ] Confirm the extension remains local and makes no network requests.

Browser-internal pages, protected store pages, native desktop applications and some custom editors are outside the extension's control.
