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
      .replace(/[\\s-]+/g, "_")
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
      const match = DATA.find((entry) => entry.aliases.includes(alias));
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

  function rankResults(query) {
    const normal = normalizeAlias(query);
    if (!normal) {
      const popular = [
        "sob", "joy", "skull", "fire", "heart", "heart_eyes",
        "thumbsup", "laugh", "thinking", "cry", "rocket", "eyes"
      ];
      return popular
        .map((alias) => DATA.find((entry) => entry.aliases.includes(alias)))
        .filter(Boolean)
        .filter((entry, index, list) => list.indexOf(entry) === index)
        .slice(0, settings.maxSuggestions);
    }

    return DATA.map((entry) => {
      const primaryExact = entry.aliases[0] === normal;
      const exact = entry.aliases.includes(normal);
      const starts = entry.aliases.some((alias) => alias.startsWith(normal));
      const contains = entry.aliases.some((alias) => alias.includes(normal));
      const label = normalizeAlias(entry.label).includes(normal);
      return { entry, score: primaryExact ? 0 : exact ? 1 : starts ? 2 : contains ? 3 : label ? 4 : 99 };
    })
      .filter((item) => item.score < 99)
      .sort((a, b) => a.score - b.score)
      .slice(0, settings.maxSuggestions)
      .map((item) => item.entry);
  }

  const host = document.createElement("div");
  host.id = "gafi-emoji-host";
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483647; inset: 0 auto auto 0; pointer-events: none;";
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
    '@media (prefers-reduced-motion: no-preference) { .panel { animation: pop .09s ease-out; } @keyframes pop { from { opacity: .75; transform: translateY(-3px); } to { opacity: 1; transform: translateY(0); } } }',
    '</style>',
    '<div class="panel" role="listbox" aria-label="Sugestões de emojis">',
    '<div class="top"><div class="brand"><span class="mark">G</span><span>GafiEmoji</span></div><span class="hint">↑ ↓ navegar · ↵ inserir</span></div>',
    '<div class="list"></div><div class="bottom">Escreve para pesquisar · Esc para fechar</div></div>'
  ].join("");

  const panel = shadow.querySelector(".panel");
  const list = shadow.querySelector(".list");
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
    const width = Math.min(292, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const estimatedHeight = Math.min(340, 92 + results.length * 48);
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
      empty.textContent = "Não foram encontrados emojis.";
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
    results = rankResults(context.query);
    selectedIndex = 0;
    render();
    panel.classList.add("visible");
    panelOpen = true;
    placePanel(context);
  }

  function hidePanel() {
    panel.classList.remove("visible");
    panelOpen = false;
    currentContext = null;
    results = [];
  }

  function choose(index) {
    if (!currentContext || !results[index]) return;
    const context = currentContext;
    const chosen = results[index].emoji;
    hidePanel();
    replaceContext(context, chosen);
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
      replaceContext(context, context.completedEmoji);
      hidePanel();
      return;
    }
    openPanel(context);
  }

  function handleKeydown(event) {
    if (!panelOpen || !currentContext) return;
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

  document.addEventListener("input", handleInput, true);
  document.addEventListener("keydown", handleKeydown, true);
  document.addEventListener("pointerdown", (event) => {
    const path = event.composedPath();
    if (!path.includes(host) && !(currentContext && path.includes(currentContext.editor))) hidePanel();
  }, true);

  window.addEventListener("scroll", () => {
    if (panelOpen && currentContext) placePanel(currentContext);
  }, true);
  window.addEventListener("resize", () => {
    if (panelOpen && currentContext) placePanel(currentContext);
  });

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(DEFAULTS).then((stored) => {
      settings = { ...DEFAULTS, ...stored };
      if (!settings.enabled) hidePanel();
    }).catch(() => {});
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const [key, change] of Object.entries(changes)) {
        if (key in settings) settings[key] = change.newValue;
      }
      if (!settings.enabled) hidePanel();
    });
  }
})();