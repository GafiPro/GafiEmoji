(() => {
  "use strict";

  if (window.__GAFI_EMOJI_LOADED__) return;
  window.__GAFI_EMOJI_LOADED__ = true;

  const DATA = Array.isArray(window.GAFI_EMOJI_DATA) ? window.GAFI_EMOJI_DATA : [];
  const DEFAULTS = { enabled: true, autoConvert: true, maxSuggestions: 8 };
  let settings = { ...DEFAULTS };
  let currentContext = null;
  let results = [];
  let selectedIndex = 0;
  let panelOpen = false;
  let pickerMode = false;
  let pickerQuery = "";
  let pickerCategory = "All";
  let pickerColumns = 8;
  let recentEmojis = [];

  const inputTypes = new Set(["text", "search", "url", "tel"]);
  const isInput = (node) => node instanceof HTMLInputElement;
  const isTextarea = (node) => node instanceof HTMLTextAreaElement;

  function findEditor(target) {
    if (!(target instanceof Element)) return null;
    const candidate = target.closest(
      'textarea, input, [contenteditable="true"], [contenteditable=""], [role="textbox"]'
    );
    if (!candidate || !candidate.isConnected) return null;
    if (isInput(candidate)) {
      if (!inputTypes.has((candidate.type || "text").toLowerCase())) return null;
      if (candidate.disabled || candidate.readOnly) return null;
      return candidate;
    }
    if (isTextarea(candidate)) {
      if (candidate.disabled || candidate.readOnly) return null;
      return candidate;
    }
    if (candidate.isContentEditable || candidate.getAttribute("role") === "textbox") {
      if (candidate.getAttribute("aria-disabled") === "true") return null;
      return candidate;
    }
    return null;
  }

  function isPlainField(editor) {
    return isInput(editor) || isTextarea(editor);
  }

  function normalizeAlias(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .trim()
      .replace(/[\s-]+/g, "_")
      .replace(/[^a-z0-9_+]/g, "")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function findTextCaret(editor) {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return null;
    const node = selection.anchorNode;
    const offset = selection.anchorOffset;
    if (!node || (!editor.contains(node) && node !== editor)) return null;

    if (node.nodeType === Node.TEXT_NODE) {
      return { node, offset: Math.min(offset, node.textContent.length) };
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node.childNodes[Math.max(0, offset - 1)];
      if (child) {
        if (child.nodeType === Node.TEXT_NODE) {
          return { node: child, offset: child.textContent.length };
        }
        const walker = document.createTreeWalker(child, NodeFilter.SHOW_TEXT);
        let last = null;
        let next;
        while ((next = walker.nextNode())) last = next;
        if (last) return { node: last, offset: last.textContent.length };
      }
    }
    return null;
  }

  function findEmojiForAlias(value) {
    const alias = normalizeAlias(value);
    return DATA.find((entry) => entry.aliases[0] === alias) ||
      DATA.find((entry) => entry.aliases.includes(alias)) || null;
  }

  function rememberEmoji(emoji) {
    if (!emoji) return;
    recentEmojis = [emoji, ...recentEmojis.filter((item) => item !== emoji)].slice(0, 100);
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ recentEmojis }).catch(() => {});
    }
  }

  function prioritizeRecentlyUsed(entries) {
    if (!recentEmojis.length || entries.length < 2) return entries;
    const recentOrder = new Map(recentEmojis.map((emoji, index) => [emoji, index]));
    return entries
      .map((entry, originalIndex) => ({
        entry,
        originalIndex,
        recentIndex: recentOrder.has(entry.emoji) ? recentOrder.get(entry.emoji) : Infinity
      }))
      .sort((a, b) => a.recentIndex - b.recentIndex || a.originalIndex - b.originalIndex)
      .map((item) => item.entry);
  }

  function getContext(editor) {
    if (isPlainField(editor)) {
      let caret;
      try {
        caret = editor.selectionStart;
      } catch {
        return null;
      }
      if (caret == null) return null;
      const before = editor.value.slice(0, caret);
      const complete = /:([\p{L}\p{N}_+ -]{1,48}):$/u.exec(before);

      if (complete) {
        const alias = normalizeAlias(complete[1]);
        const match = findEmojiForAlias(alias);
        if (settings.autoConvert && match) {
          return {
            editor,
            kind: "field",
            start: caret - complete[0].length,
            end: caret,
            query: "",
            completedEmoji: match.emoji
          };
        }
      }

      const token = /:([\p{L}\p{N}_+ -]{0,48})$/u.exec(before);
      if (!token) return null;
      // Ignore a whitespace-only alias after a bare colon.
      if (token[1] && !token[1].trim()) return null;
      return {
        editor,
        kind: "field",
        start: caret - token[0].length,
        end: caret,
        query: normalizeAlias(token[1])
      };
    }

    const caret = findTextCaret(editor);
    if (!caret) return null;
    const before = caret.node.textContent.slice(0, caret.offset);
    const complete = /:([\p{L}\p{N}_+ -]{1,48}):$/u.exec(before);
    if (complete) {
      const alias = normalizeAlias(complete[1]);
      const match = findEmojiForAlias(alias);
      if (settings.autoConvert && match) {
        return {
          editor,
          kind: "editable",
          node: caret.node,
          start: caret.offset - complete[0].length,
          end: caret.offset,
          completedEmoji: match.emoji
        };
      }
    }

    const token = /:([\p{L}\p{N}_+ -]{0,48})$/u.exec(before);
    if (!token) return null;
    // Ignore a whitespace-only alias after a bare colon.
    if (token[1] && !token[1].trim()) return null;
    return {
      editor,
      kind: "editable",
      node: caret.node,
      start: caret.offset - token[0].length,
      end: caret.offset,
      query: normalizeAlias(token[1])
    };
  }

  function dispatchInput(editor, data) {
    let event;
    try {
      event = new InputEvent("input", {
        bubbles: true,
        composed: true,
        inputType: "insertText",
        data
      });
    } catch {
      event = new Event("input", { bubbles: true });
    }
    editor.dispatchEvent(event);
  }

  function replaceContext(context, value) {
    if (!context || !context.editor || !context.editor.isConnected) return false;
    const editor = context.editor;

    if (context.kind === "field") {
      editor.focus();
      try {
        editor.setRangeText(value, context.start, context.end, "end");
      } catch {
        const current = editor.value;
        editor.value = current.slice(0, context.start) + value + current.slice(context.end);
        const caret = context.start + value.length;
        editor.setSelectionRange(caret, caret);
      }
      dispatchInput(editor, value);
      return true;
    }

    if (context.kind === "editable" && context.node && context.node.isConnected) {
      editor.focus();
      const range = document.createRange();
      range.setStart(context.node, context.start);
      range.setEnd(context.node, context.end);
      range.deleteContents();

      const inserted = document.createTextNode(value);
      range.insertNode(inserted);
      range.setStartAfter(inserted);
      range.collapse(true);

      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      dispatchInput(editor, value);
      return true;
    }
    return false;
  }

  function rankResults(query, options = {}) {
    const normal = normalizeAlias(query);
    const all = options.all === true;
    const category = options.category || "All";
    const source = category === "All"
      ? DATA
      : DATA.filter((entry) => entry.category === category);

    if (!normal) {
      if (all) return source;
      const popular = [
        "sob", "joy", "skull", "fire", "heart", "heart_eyes",
        "thumbsup", "laugh", "thinking", "cry", "rocket", "eyes"
      ];
      return popular
        .map((alias) => findEmojiForAlias(alias))
        .filter(Boolean)
        .filter((entry, index, list) => list.indexOf(entry) === index)
        .slice(0, settings.maxSuggestions);
    }

    const terms = normal.split("_").filter(Boolean);
    const ranked = source.map((entry) => {
      const searchable = [entry.label, ...entry.aliases].map(normalizeAlias).join("_");
      const primaryExact = entry.aliases[0] === normal;
      const exact = entry.aliases.includes(normal);
      const starts = entry.aliases.some((alias) => alias.startsWith(normal));
      const contains = entry.aliases.some((alias) => alias.includes(normal));
      const allTermsMatch = terms.every((term) => searchable.includes(term));
      const label = normalizeAlias(entry.label).includes(normal);
      const score = primaryExact ? 0 : exact ? 1 : starts ? 2 : contains ? 3 : label ? 4 : allTermsMatch ? 5 : 99;
      return { entry, score };
    }).filter((item) => item.score < 99)
      .sort((a, b) => a.score - b.score);

    const matches = prioritizeRecentlyUsed(ranked.map((item) => item.entry));
    return all ? matches : matches.slice(0, settings.maxSuggestions);
  }

  const host = document.createElement("div");
  host.id = "gafi-emoji-host";
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483647; inset: 0 auto auto 0; pointer-events: auto;";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = [
    '<style>',
    ':host { all: initial; } * { box-sizing: border-box; }',
    '.panel { position: fixed; display: none; width: 292px; max-width: min(292px, calc(100vw - 16px)); max-height: 340px; overflow: hidden; pointer-events: auto; color: #f5f6fa; background: #17191f; border: 1px solid rgba(255,255,255,.13); border-radius: 13px; box-shadow: 0 14px 42px rgba(0,0,0,.32), 0 2px 8px rgba(0,0,0,.18); font: 13px/1.35 Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; contain: content; }',
    '.panel.visible { display: block; }',
    '.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 11px 8px; border-bottom: 1px solid rgba(255,255,255,.08); }',
    '.brand { display: flex; align-items: center; gap: 7px; font-weight: 700; letter-spacing: .1px; }',
    '.mark { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 7px; background: linear-gradient(140deg,#7c6cff,#4b9bff); font-size: 13px; }',
    '.hint { color: #9da3b2; font-size: 10px; white-space: nowrap; }',
    '.list { padding: 5px; max-height: 282px; overflow: auto; overscroll-behavior: contain; }',
    '.item { display: grid; grid-template-columns: 31px minmax(0,1fr) auto; gap: 9px; align-items: center; width: 100%; padding: 7px 8px; color: inherit; background: transparent; border: 0; border-radius: 8px; text-align: left; cursor: pointer; font: inherit; }',
    '.item:hover, .item.selected { background: rgba(130,123,255,.19); }',
    '.emoji { font-size: 22px; text-align: center; line-height: 1.15; }',
    '.details { min-width: 0; }',
    '.name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }',
    '.code { display: block; color: #9da3b2; font-size: 11px; margin-top: 1px; }',
    '.enter { color: #81899a; font-size: 10px; }',
    '.empty { color: #a4a9b5; padding: 16px 10px; text-align: center; }',
    '.bottom { padding: 7px 11px; border-top: 1px solid rgba(255,255,255,.08); color: #8d94a4; font-size: 10px; }',
    '.panel.picker { width: 380px; max-width: min(380px, calc(100vw - 16px)); max-height: min(490px, calc(100vh - 16px)); }',
    '.picker-view { display: none; }',
    '.panel.picker .suggestions-view { display: none; }',
    '.panel.picker .picker-view { display: block; }',
    '.picker-heading { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px 7px; color: #f5f6fa; font-size: 13px; }',
    '.picker-count { color: #969dad; font-size: 10px; font-weight: 500; }',
    '.picker-search { display: block; width: calc(100% - 20px); margin: 0 10px 9px; padding: 9px 11px; border: 1px solid rgba(255,255,255,.12); border-radius: 9px; outline: none; color: #f5f6fa; background: #22252e; font: 12px Inter, ui-sans-serif, system-ui, sans-serif; pointer-events: auto; user-select: text; -webkit-user-select: text; cursor: text; }',
    '.picker-search:focus { border-color: #8174ff; box-shadow: 0 0 0 2px rgba(129,116,255,.14); }',
    '.category-bar { display: flex; gap: 5px; padding: 0 10px 9px; overflow-x: auto; scrollbar-width: thin; }',
    '.category-button { flex: 0 0 auto; padding: 5px 8px; border: 1px solid rgba(255,255,255,.08); border-radius: 7px; color: #aeb3c0; background: #20232b; font: 10px Inter, ui-sans-serif, system-ui, sans-serif; cursor: pointer; }',
    '.category-button.active { color: #fff; border-color: rgba(139,124,255,.42); background: rgba(127,111,255,.22); }',
    '.picker-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 3px; max-height: 310px; padding: 4px 9px 10px; overflow: auto; overscroll-behavior: contain; }',
    '.emoji-tile { display: grid; place-items: center; min-width: 0; aspect-ratio: 1; border: 1px solid transparent; border-radius: 8px; color: #fff; background: transparent; font: 23px/1 Inter, sans-serif; cursor: pointer; }',
    '.emoji-tile:hover, .emoji-tile.selected { border-color: rgba(139,124,255,.34); background: rgba(130,123,255,.2); }',
    '.emoji-tile:focus-visible { outline: 2px solid #a69cff; outline-offset: -2px; }',
    '.picker-view .empty { grid-column: 1 / -1; }',
    '@media (max-width: 420px) { .panel.picker { width: calc(100vw - 16px); } .picker-grid { grid-template-columns: repeat(7, minmax(0, 1fr)); } }',
    '@media (prefers-reduced-motion: no-preference) { .panel { animation: pop .09s ease-out; } @keyframes pop { from { opacity: .75; transform: translateY(-3px); } to { opacity: 1; transform: translateY(0); } } }',
    '</style>',
    '<div class="panel" aria-label="GafiEmoji">',
    '<div class="top"><div class="brand"><span class="mark">G</span><span>GafiEmoji</span></div><span class="hint">↑ ↓ navigate · ↵ select · Tab for all</span></div>',
    '<div class="suggestions-view"><div class="list" role="listbox" aria-label="Emoji suggestions"></div></div>',
    '<div class="picker-view">',
    '<div class="picker-heading"><strong>Choose an emoji</strong><span class="picker-count"></span></div>',
    '<input class="picker-search" type="search" placeholder="Search all emojis..." aria-label="Search all emojis" autocomplete="off" spellcheck="false">',
    '<div class="category-bar" aria-label="Emoji categories"></div>',
    '<div class="picker-grid" role="listbox" aria-label="All emojis"></div>',
    '</div>',
    '<div class="bottom">Type : then press Tab to browse · Esc to close</div></div>'
  ].join("");

  const panel = shadow.querySelector(".panel");
  const list = shadow.querySelector(".list");
  const pickerView = shadow.querySelector(".picker-view");
  const pickerSearch = shadow.querySelector(".picker-search");
  const pickerGrid = shadow.querySelector(".picker-grid");
  const pickerCount = shadow.querySelector(".picker-count");
  const categoryBar = shadow.querySelector(".category-bar");
  const CATEGORY_ORDER = [
    "All", "Smileys", "People", "Animals", "Food & Drink",
    "Activities", "Travel", "Objects", "Symbols", "Flags", "Skin tones"
  ];
  const AVAILABLE_CATEGORIES = CATEGORY_ORDER.filter((category) =>
    category === "All" || DATA.some((entry) => entry.category === category)
  );
  document.documentElement.appendChild(host);

  function caretRectangle(context) {
    const editor = context.editor;
    if (context.kind === "editable" && context.node && context.node.isConnected) {
      const range = document.createRange();
      range.setStart(context.node, context.end);
      range.collapse(true);
      const rect = range.getBoundingClientRect();
      if (rect.width || rect.height) return rect;
    }

    if (context.kind === "field") {
      const style = window.getComputedStyle(editor);
      const mirror = document.createElement("div");
      const marker = document.createElement("span");
      const properties = [
        "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing",
        "textTransform", "textIndent", "textAlign", "lineHeight", "paddingTop",
        "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth",
        "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "boxSizing",
        "whiteSpace", "wordBreak", "overflowWrap"
      ];
      mirror.style.position = "fixed";
      mirror.style.visibility = "hidden";
      mirror.style.pointerEvents = "none";
      mirror.style.left = "-10000px";
      mirror.style.top = "0";
      mirror.style.width = editor.clientWidth + "px";
      mirror.style.minHeight = editor.clientHeight + "px";
      mirror.style.whiteSpace = isTextarea(editor) ? "pre-wrap" : "pre";
      mirror.style.overflowWrap = isTextarea(editor) ? "break-word" : "normal";
      for (const property of properties) mirror.style[property] = style[property];
      mirror.textContent = editor.value.slice(0, context.end);
      marker.textContent = "\u200b";
      mirror.appendChild(marker);
      document.body.appendChild(mirror);
      mirror.scrollTop = editor.scrollTop;
      mirror.scrollLeft = editor.scrollLeft;
      const rect = marker.getBoundingClientRect();
      mirror.remove();
      if (rect.width || rect.height) return rect;
    }
    return editor.getBoundingClientRect();
  }

  function placePanel(context) {
    const rect = caretRectangle(context);
    const width = Math.min(pickerMode ? 380 : 292, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const estimatedHeight = pickerMode ? Math.min(490, window.innerHeight - 16) : Math.min(340, 92 + results.length * 48);
    let top = rect.bottom + 7;
    if (top + estimatedHeight > window.innerHeight - 8 && rect.top - estimatedHeight - 7 > 8) {
      top = rect.top - estimatedHeight - 7;
    }
    panel.style.left = left + "px";
    panel.style.top = Math.max(8, top) + "px";
    panel.style.width = width + "px";
  }

  function preferredAlias(entry, query) {
    const normal = normalizeAlias(query);
    if (!normal) return entry.aliases[0];
    return entry.aliases.find((alias) => alias.startsWith(normal)) ||
      entry.aliases.find((alias) => alias.includes(normal)) || entry.aliases[0];
  }

  function render() {
    list.replaceChildren();
    if (!results.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No emojis found.";
      list.appendChild(empty);
      return;
    }

    results.forEach((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "item" + (index === selectedIndex ? " selected" : "");
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", index === selectedIndex ? "true" : "false");
      button.dataset.index = String(index);

      const emoji = document.createElement("span");
      emoji.className = "emoji";
      emoji.textContent = entry.emoji;

      const details = document.createElement("span");
      details.className = "details";
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = entry.label;
      const code = document.createElement("span");
      code.className = "code";
      code.textContent = ":" + preferredAlias(entry, currentContext?.query || "") + ":";
      details.append(name, code);

      const enter = document.createElement("span");
      enter.className = "enter";
      enter.textContent = index === selectedIndex ? "Enter ↵" : "";

      button.append(emoji, details, enter);
      button.addEventListener("pointerdown", (event) => event.preventDefault());
      button.addEventListener("click", () => choose(index));
      list.appendChild(button);
    });
  }

  function openPanel(context) {
    currentContext = context;
    pickerMode = false;
    pickerQuery = "";
    panel.classList.remove("picker");
    results = rankResults(context.query);
    selectedIndex = 0;
    render();
    panel.classList.add("visible");
    panelOpen = true;
    placePanel(context);
  }

  function renderCategories() {
    categoryBar.replaceChildren();
    for (const category of AVAILABLE_CATEGORIES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-button" + (category === pickerCategory ? " active" : "");
      button.textContent = category;
      button.addEventListener("pointerdown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        pickerCategory = category;
        selectedIndex = 0;
        results = rankResults(pickerQuery, { all: true, category: pickerCategory });
        renderCategories();
        renderPicker();
        pickerSearch.focus();
      });
      categoryBar.appendChild(button);
    }
  }

  function renderPicker() {
    pickerGrid.replaceChildren();
    pickerCount.textContent = results.length.toLocaleString() + " emojis";
    if (!results.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No emojis found.";
      pickerGrid.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    results.forEach((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "emoji-tile" + (index === selectedIndex ? " selected" : "");
      button.textContent = entry.emoji;
      button.title = entry.label + " · :" + entry.aliases[0] + ":";
      button.setAttribute("role", "option");
      button.setAttribute("aria-label", entry.label + ", :" + entry.aliases[0] + ":");
      button.setAttribute("aria-selected", index === selectedIndex ? "true" : "false");
      button.addEventListener("pointerdown", (event) => event.preventDefault());
      button.addEventListener("click", () => choose(index));
      fragment.appendChild(button);
    });
    pickerGrid.appendChild(fragment);

    const selected = pickerGrid.children[selectedIndex];
    if (selected) selected.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function openPicker(context) {
    currentContext = context;
    pickerMode = true;
    pickerQuery = "";
    pickerCategory = "All";
    selectedIndex = 0;
    panel.classList.add("picker", "visible");
    panelOpen = true;
    pickerColumns = window.innerWidth <= 420 ? 7 : 8;
    pickerSearch.value = "";
    results = rankResults("", { all: true, category: pickerCategory });
    renderCategories();
    renderPicker();
    placePanel(context);
    pickerSearch.focus({ preventScroll: true });
    pickerSearch.select();
  }

  function updatePickerSearch(value, caretAtEnd = true) {
    pickerSearch.value = value;
    pickerQuery = value;
    selectedIndex = 0;
    results = rankResults(pickerQuery, { all: true, category: pickerCategory });
    renderPicker();
    if (caretAtEnd) {
      const end = pickerSearch.value.length;
      pickerSearch.setSelectionRange(end, end);
    }
  }

  function hidePanel() {
    panel.classList.remove("visible", "picker");
    panelOpen = false;
    pickerMode = false;
    currentContext = null;
    results = [];
  }

  function choose(index) {
    if (!currentContext || !results[index]) return;
    const context = currentContext;
    const chosen = results[index].emoji;
    hidePanel();
    if (replaceContext(context, chosen)) rememberEmoji(chosen);
  }

  function handleInput(event) {
    if (!settings.enabled) return;
    const editor = findEditor(event.target);
    if (!editor) return;
    const context = getContext(editor);
    if (!context) {
      if (currentContext && currentContext.editor === editor) hidePanel();
      return;
    }

    if (context.completedEmoji) {
      if (replaceContext(context, context.completedEmoji)) rememberEmoji(context.completedEmoji);
      hidePanel();
      return;
    }
    openPanel(context);
  }

  function handleKeydown(event) {
    if (event.key === "Tab" && !pickerMode && settings.enabled) {
      const editor = findEditor(event.target);
      const context = editor ? getContext(editor) : null;
      if (context && !context.completedEmoji && context.query === "") {
        event.preventDefault();
        event.stopPropagation();
        openPicker(context);
        return;
      }
    }

    if (!panelOpen || !currentContext) return;

    if (pickerMode) {
      // Keep keystrokes inside the picker instead of letting the host page's
      // chat composer (or other global keyboard handlers) process them.
      event.stopPropagation();

      if (event.key === "Tab") {
        event.preventDefault();
        pickerSearch.focus({ preventScroll: true });
        return;
      }

      const focusIsInPicker = shadow.activeElement === pickerSearch;
      if (!focusIsInPicker && !event.composedPath().includes(host)) {
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          pickerSearch.focus({ preventScroll: true });
          updatePickerSearch(pickerSearch.value + event.key);
          return;
        }
        if (event.key === "Backspace") {
          event.preventDefault();
          pickerSearch.focus({ preventScroll: true });
          updatePickerSearch(pickerSearch.value.slice(0, -1));
          return;
        }
        if (event.key === " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          pickerSearch.focus({ preventScroll: true });
          updatePickerSearch(pickerSearch.value + " ");
          return;
        }
      }

      if (event.key === "Escape") {
        event.preventDefault();
        hidePanel();
      } else if (event.key === "ArrowDown" && results.length) {
        event.preventDefault();
        selectedIndex = Math.min(results.length - 1, selectedIndex + pickerColumns);
        renderPicker();
      } else if (event.key === "ArrowUp" && results.length) {
        event.preventDefault();
        selectedIndex = Math.max(0, selectedIndex - pickerColumns);
        renderPicker();
      } else if (event.key === "ArrowRight" && results.length) {
        event.preventDefault();
        selectedIndex = Math.min(results.length - 1, selectedIndex + 1);
        renderPicker();
      } else if (event.key === "ArrowLeft" && results.length) {
        event.preventDefault();
        selectedIndex = Math.max(0, selectedIndex - 1);
        renderPicker();
      } else if (event.key === "Enter" && results.length) {
        event.preventDefault();
        choose(selectedIndex);
      }
      return;
    }

    // With only ":", Space and Enter dismiss suggestions without consuming the key.
    if (currentContext.query === "" && (event.key === " " || event.key === "Enter")) {
      hidePanel();
      return;
    }

    if (event.key === "ArrowDown" && results.length) {
      event.preventDefault();
      selectedIndex = (selectedIndex + 1) % results.length;
      render();
    } else if (event.key === "ArrowUp" && results.length) {
      event.preventDefault();
      selectedIndex = (selectedIndex - 1 + results.length) % results.length;
      render();
    } else if ((event.key === "Enter" || event.key === "Tab") && results.length) {
      event.preventDefault();
      choose(selectedIndex);
    } else if (event.key === "Escape") {
      event.preventDefault();
      hidePanel();
    } else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      hidePanel();
    }
  }

  pickerSearch.addEventListener("input", () => {
    if (!pickerMode) return;
    updatePickerSearch(pickerSearch.value, false);
  });
  pickerSearch.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    pickerSearch.focus({ preventScroll: true });
  });
  pickerSearch.addEventListener("keydown", (event) => {
    event.stopPropagation();
  });

  document.addEventListener("input", handleInput, true);
  // Window capture runs before the host page's document-level keyboard handlers.
  window.addEventListener("keydown", handleKeydown, true);
  document.addEventListener("pointerdown", (event) => {
    const path = event.composedPath();
    const clickedPicker = event.target === host || path.includes(host);
    const clickedEditor = currentContext && (path.includes(currentContext.editor) || event.target === currentContext.editor);
    if (!clickedPicker && !clickedEditor) hidePanel();
  }, true);

  window.addEventListener("scroll", () => {
    if (panelOpen && currentContext) placePanel(currentContext);
  }, true);
  window.addEventListener("resize", () => {
    const columns = window.innerWidth <= 420 ? 7 : 8;
    if (pickerColumns !== columns) {
      pickerColumns = columns;
      if (pickerMode) renderPicker();
    }
    if (panelOpen && currentContext) placePanel(currentContext);
  });

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get({ ...DEFAULTS, recentEmojis: [] }).then((stored) => {
      settings = { ...DEFAULTS, ...stored };
      recentEmojis = Array.isArray(stored.recentEmojis)
        ? stored.recentEmojis.filter((emoji) => typeof emoji === "string")
        : [];
      if (!settings.enabled) hidePanel();
    }).catch(() => {});
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const [key, change] of Object.entries(changes)) {
        if (key === "recentEmojis") {
          recentEmojis = Array.isArray(change.newValue) ? change.newValue : [];
        } else if (key in settings) {
          settings[key] = change.newValue;
        }
      }
      if (!settings.enabled) hidePanel();
    });
  }
})();