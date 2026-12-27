(() => {
  const ID = "acode.plugin.rainbowindent";

  const PRESETS = {
    Rainbow: [
      "#ff5c6c", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc",
      "#f783ac", "#a9e34b", "#38d9a9", "#3bc9db", "#748ffc", "#e599f7",
    ],
    Pastel: [
      "#ff9aa2", "#ffb7b2", "#ffdac1", "#e2f0cb", "#b5ead7", "#c7ceea",
      "#f4b6e4", "#d4f0a0", "#a0e8d8", "#a0dff0", "#b8c0ff", "#e0bbff",
    ],
    Ocean: [
      "#4dabf7", "#3bc9db", "#38d9a9", "#74c0fc", "#91a7ff", "#9775fa",
      "#66d9e8", "#63e6be", "#a5d8ff", "#bac8ff", "#d0bfff", "#99e9f2",
    ],
    Sunset: [
      "#ff6b6b", "#ff8e53", "#ffb347", "#ffd166", "#f78fb3", "#c77dff",
      "#ff7b9c", "#ff9a76", "#ffc971", "#ffe29a", "#e599f7", "#b197fc",
    ],
    Mono: [
      "#f8f9fa", "#e9ecef", "#dee2e6", "#ced4da", "#adb5bd", "#9aa1a9",
      "#868e96", "#7a828a", "#6c757d", "#5c636a", "#495057", "#3d4349",
    ],
  };
  const COLOR_COUNT = 12;
  const DEFAULTS = {
    enabled: true,
    branches: true,
    colors: PRESETS.Rainbow,
    branchColor: "#ffffff",
    opacity: 70,
    branchOpacity: 100,
    width: 1,
    cursor: "rainbow",
    cycle: 1.2,
  };
  const prefs = () => {
    const p = { ...DEFAULTS, ...acode.require("settings")?.value?.[ID] };
    const saved = Array.isArray(p.colors) ? p.colors : [];
    p.colors = saved.length >= COLOR_COUNT ? saved : [...saved, ...DEFAULTS.colors.slice(saved.length)];
    return p;
  };
  const PANEL_ID = "rainbow-indent-panel";

  let style, cursorStyle, panelStyle, slot, container;

  function createExtension() {
    const { ViewPlugin, Decoration } = acode.require("@codemirror/view");
    const { RangeSetBuilder } = acode.require("@codemirror/state");
    const { getIndentUnit } = acode.require("@codemirror/language");

    function columns(text, tabSize) {
      let col = 0;
      for (const ch of text) {
        if (ch === " ") col++;
        else if (ch === "\t") col += tabSize - (col % tabSize);
        else return col;
      }
      return -1;
    }

    function nearest(doc, from, dir, tabSize) {
      for (let n = from + dir, i = 0; n >= 1 && n <= doc.lines && i < 100; n += dir, i++) {
        const col = columns(doc.line(n).text, tabSize);
        if (col >= 0) return col;
      }
      return 0;
    }

    const CLOSER_START = /^\s*[)\]}>]/;
    const OPENS_BLOCK = /(?:[{(\[]|=>)\s*(?:\/\/.*)?$/;
    const LOOKAHEAD = 2000;

    let memo = { doc: null, tab: 0, unit: 0, level: new Map(), opener: new Map() };
    function bind(doc, tabSize, unit) {
      if (memo.doc !== doc || memo.tab !== tabSize || memo.unit !== unit) {
        memo = { doc, tab: tabSize, unit, level: new Map(), opener: new Map() };
      }
      return memo;
    }

    function levelOf(doc, n, tabSize, unit) {
      const m = bind(doc, tabSize, unit);
      let level = m.level.get(n);
      if (level === undefined) {
        let c = columns(doc.line(n).text, tabSize);
        if (c < 0) c = Math.min(nearest(doc, n, -1, tabSize), nearest(doc, n, 1, tabSize));
        level = Math.min(Math.floor(c / unit), 40);
        m.level.set(n, level);
      }
      return level;
    }

    function isOpener(doc, n, tabSize, unit) {
      const m = bind(doc, tabSize, unit);
      let result = m.opener.get(n);
      if (result === undefined) {
        const { text } = doc.line(n);
        const own = columns(text, tabSize);
        if (own < 0 || (CLOSER_START.test(text) && !OPENS_BLOCK.test(text))) {
          result = false;
        } else {
          result = Math.floor(nearest(doc, n, 1, tabSize) / unit) > Math.floor(own / unit);
        }
        m.opener.set(n, result);
      }
      return result;
    }

    function hasMore(doc, n, level, tabSize, unit) {
      for (let m = n + 1; m <= doc.lines && m <= n + LOOKAHEAD; m++) {
        if (columns(doc.line(m).text, tabSize) < 0) continue;
        const l = levelOf(doc, m, tabSize, unit);
        if (l < level) return false;
        if (l === level && isOpener(doc, m, tabSize, unit)) return true;
      }
      return false;
    }

    function build(view) {
      const builder = new RangeSetBuilder();
      const { doc, tabSize } = view.state;
      const unit = getIndentUnit(view.state) || tabSize;
      const step = view.defaultCharacterWidth * unit;
      let last = 0;
      const p = prefs();
      if (!p.enabled) return builder.finish();
      const { opacity, branchOpacity, width, colors } = p;
      const lineWidth = Number(width) || DEFAULTS.width;
      const alpha = Math.round((Number(opacity) / 100) * 255).toString(16).padStart(2, "0");
      const branchColor =
        p.branchColor + Math.round((Number(branchOpacity) / 100) * 255).toString(16).padStart(2, "0");

      for (const { from, to } of view.visibleRanges) {
        const end = doc.lineAt(to).number;
        for (let n = Math.max(doc.lineAt(from).number, last + 1); n <= end; n++) {
          last = n;
          const line = doc.line(n);
          let col = columns(line.text, tabSize);
          if (col < 0) {
            col = Math.min(nearest(doc, n, -1, tabSize), nearest(doc, n, 1, tabSize));
          }
          const levels = Math.min(Math.floor(col / unit), 40);
          if (!levels) continue;

          const images = [];
          const positions = [];
          const sizes = [];
          const period = view.defaultLineHeight / 3;
          const dashed = `repeating-linear-gradient(to bottom,${branchColor} 0 ${period * 0.6}px,transparent ${period * 0.6}px ${period}px)`;
          const solid = (color) => `linear-gradient(${color},${color})`;
          const add = (image, x, y, size) => {
            images.push(image);
            positions.push(`calc(${x}px - var(--cm-wrap-indent, 0px)) ${y}`);
            sizes.push(size);
          };

          const opener = p.branches && isOpener(doc, n, tabSize, unit);
          const middle = view.defaultLineHeight / 2;
          const covered = [];
          for (let i = 0; i < levels; i++) {
            const x = i * step;
            const branch = opener && i === levels - 1;
            const more = p.branches && hasMore(doc, n, i + 1, tabSize, unit);
            if (branch) {
              covered[i] = more ? "all" : "top";
              add(dashed, x, "0", `${lineWidth}px ${more ? "100%" : `${middle + lineWidth}px`}`);
              const length = columns(line.text, tabSize) * view.defaultCharacterWidth - x - 1;
              add(solid(branchColor), x, `${middle}px`, `${length}px ${lineWidth}px`);
            } else if (more) {
              covered[i] = "all";
              add(dashed, x, "0", `${lineWidth}px 100%`);
            }
          }

          for (let i = 0; i < levels; i++) {
            const image = solid(colors[i % colors.length] + alpha);
            if (!covered[i]) {
              add(image, i * step, "0", `${lineWidth}px 100%`);
            } else if (covered[i] === "top") {
              add(image, i * step, "100%", `${lineWidth}px calc(100% - ${middle + lineWidth}px)`);
            }
          }
          builder.add(line.from, line.from, Decoration.line({
            attributes: {
              class: "rainbow-indent",
              style: `--ri-image:${images.join(",")};--ri-pos:${positions.join(",")};--ri-size:${sizes.join(",")}`,
            },
          }));
        }
      }
      return builder.finish();
    }

    const blinkRestart = ViewPlugin.fromClass(
      class {
        constructor(view) {
          this.n = 0;
        }
        update(u) {
          if (u.selectionSet || u.docChanged) {
            u.view.dom.dataset.riBlink = String(++this.n % 2);
          }
        }
      },
    );

    const indentGuides = ViewPlugin.fromClass(
      class {
        constructor(view) {
          this.width = view.defaultCharacterWidth;
          this.decorations = build(view);
        }
        update(u) {
          const width = u.view.defaultCharacterWidth;
          if (
            u.docChanged || u.viewportChanged || width !== this.width ||
            u.startState.tabSize !== u.state.tabSize ||
            getIndentUnit(u.startState) !== getIndentUnit(u.state)
          ) {
            this.width = width;
            this.decorations = build(u.view);
          }
        }
      },
      { decorations: (v) => v.decorations },
    );

    return [indentGuides, blinkRestart];
  }

  function cursorCss(mode) {
    const { colors: COLORS, cycle: CYCLE } = prefs();
    const frames = `
      0%, 40% { transform: scaleY(1); opacity: 1; animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
      60%, 70% { transform: scaleY(0); opacity: 0; animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
      90%, 100% { transform: scaleY(1); opacity: 1; }`;
    const n = COLORS.length;
    const colorFrames = COLORS.concat(COLORS[0])
      .map((c, i) => `${((i / n) * 100).toFixed(3)}% { border-left-color: ${c}; }`)
      .join("\n");

    const shift = (CYCLE * (1 - 0.65)).toFixed(3);
    const rainbow = mode === "rainbow";
    const anim = (k) =>
      `${CYCLE}s infinite ri-expand-${k}` +
      (rainbow ? `, ${(CYCLE * n).toFixed(2)}s step-end -${shift}s infinite ri-color-${k}` : "");
    return `
      .cm-focused .cm-cursorLayer { animation: none !important; }
      .cm-focused .cm-cursorLayer .cm-cursor {
        transform-origin: 50% 50%;
        will-change: transform, opacity;
        animation: ${anim("a")};
      }
      .cm-focused[data-ri-blink="1"] .cm-cursorLayer .cm-cursor { animation: ${anim("b")}; }
      @keyframes ri-expand-a { ${frames} }
      @keyframes ri-expand-b { ${frames} }
      @keyframes ri-color-a { ${colorFrames} }
      @keyframes ri-color-b { ${colorFrames} }`;
  }

  function applyCursorStyle() {
    const mode = prefs().cursor;
    cursorStyle?.remove();
    cursorStyle = null;
    if (mode === "off") return;
    cursorStyle = document.createElement("style");
    cursorStyle.textContent = cursorCss(mode);
    document.head.appendChild(cursorStyle);
  }

  function attach() {
    setTimeout(() => {
      const view = window.editorManager?.editor;
      if (!slot || !view || slot.compartment.get(view.state) !== undefined) return;
      const { StateEffect } = acode.require("@codemirror/state");
      view.dispatch({
        effects: StateEffect.appendConfig.of(slot.compartment.of(prefs().enabled ? slot.extension : [])),
      });
    }, 0);
  }

  const EVENTS = ["switch-file", "file-loaded"];

  function init() {
    if (!window.editorManager?.isCodeMirror) {
      window.toast?.("Rainbow Indent requires a recent Acode version with CodeMirror 6", 4000);
      return;
    }
    if (acode.require("settings")?.value?.editorRenderer === "canvas") {
      window.toast?.("Rainbow Indent: switch the editor renderer to DOM", 4000);
    }

    const { Compartment } = acode.require("@codemirror/state");
    slot = { compartment: new Compartment(), extension: createExtension() };

    style = document.createElement("style");
    style.textContent = `
      .cm-indent-guides, .cm-indent-guides-line { background-image: none !important; }
      .cm-line.rainbow-indent {
        background-image: var(--ri-image) !important;
        background-position: var(--ri-pos) !important;
        background-size: var(--ri-size) !important;
        background-repeat: no-repeat !important;
        background-origin: content-box !important;
      }`;
    document.head.appendChild(style);
    applyCursorStyle();
    style.disabled = !prefs().enabled;
    addPanel();

    EVENTS.forEach((e) => editorManager.on(e, attach));
    attach();
  }

  function destroy() {
    EVENTS.forEach((e) => window.editorManager?.off(e, attach));
    const view = window.editorManager?.editor;
    if (view && slot && slot.compartment.get(view.state) !== undefined) {
      view.dispatch({ effects: slot.compartment.reconfigure([]) });
    }
    style?.remove();
    cursorStyle?.remove();
    cursorStyle = null;
    panelStyle?.remove();
    acode.require("sidebarApps")?.remove(PANEL_ID);
    slot = null;
  }

  function apply() {
    const view = window.editorManager?.editor;
    const { enabled } = prefs();
    if (style) style.disabled = !enabled;
    applyCursorStyle();
    if (slot && view && slot.compartment.get(view.state) !== undefined) {
      slot.extension = createExtension();
      view.dispatch({ effects: slot.compartment.reconfigure(enabled ? slot.extension : []) });
    }
  }

  let timer;
  let refreshPreview = () => {};
  function update(patch) {
    const settings = acode.require("settings");
    settings.value[ID] = { ...prefs(), ...patch };
    refreshPreview();
    clearTimeout(timer);
    timer = setTimeout(() => {
      settings.update(false);
      apply();
    }, 60);
  }

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    el.append(...children.flat().filter((c) => c != null));
    return el;
  }

  const section = (title, ...body) => h("div", { class: "ri-section" }, h("div", { class: "ri-title" }, title), ...body);

  function toggle(label, key) {
    const input = h("input", { type: "checkbox", onchange: (e) => update({ [key]: e.target.checked }) });
    input.checked = !!prefs()[key];
    return h("label", { class: "ri-row" }, h("span", {}, label), h("span", { class: "ri-switch" }, input, h("i")));
  }

  function slider(label, key, min, max, step, unit) {
    const value = h("span", { class: "ri-value" }, `${prefs()[key]}${unit}`);
    const input = h("input", {
      type: "range", min, max, step, value: prefs()[key],
      oninput: (e) => {
        value.textContent = `${e.target.value}${unit}`;
        update({ [key]: Number(e.target.value) });
      },
    });
    return h("div", { class: "ri-slider" }, h("div", { class: "ri-row" }, h("span", {}, label), value), input);
  }

  function colorInput(value, onchange, extra = "") {
    const label = h("label", { class: `ri-color ${extra}`, style: `background:${value}` });
    label.append(h("input", {
      type: "color", value,
      oninput: (e) => { label.style.background = e.target.value; onchange(e.target.value); },
    }));
    return label;
  }

  const PREVIEW_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 10, 7, 4, 2, 1];
  const PREVIEW_STEP = 12;
  const PREVIEW_ROW = 22;

  function previewRow(n, p) {
    const lv = PREVIEW_LEVELS;
    const L = lv[n];
    if (!L) return "";
    const isOpener = (m) => lv[m + 1] > lv[m];
    const more = (level) => {
      for (let m = n + 1; m < lv.length; m++) {
        if (lv[m] < level) return false;
        if (lv[m] === level && isOpener(m)) return true;
      }
      return false;
    };
    const alpha = (v) => Math.round((v / 100) * 255).toString(16).padStart(2, "0");
    const w = Number(p.width) || 1;
    const bc = p.branchColor + alpha(p.branchOpacity);
    const mid = PREVIEW_ROW / 2;
    const solid = (c) => `linear-gradient(${c},${c})`;
    const dashed = `repeating-linear-gradient(to bottom,${bc} 0 3px,transparent 3px 5px)`;
    const img = [], pos = [], size = [];
    const add = (i, x, y, sz) => { img.push(i); pos.push(`${x}px ${y}`); size.push(sz); };
    const covered = [];
    const opener = p.branches && isOpener(n);
    for (let i = 0; i < L; i++) {
      const x = i * PREVIEW_STEP;
      const m = p.branches && more(i + 1);
      if (opener && i === L - 1) {
        covered[i] = m ? "all" : "top";
        add(dashed, x, "0", `${w}px ${m ? "100%" : `${mid + w}px`}`);
        add(solid(bc), x, `${mid}px`, `${PREVIEW_STEP - 2}px ${w}px`);
      } else if (m) {
        covered[i] = "all";
        add(dashed, x, "0", `${w}px 100%`);
      }
    }
    for (let i = 0; i < L; i++) {
      const c = solid(p.colors[i % p.colors.length] + alpha(p.opacity));
      if (!covered[i]) add(c, i * PREVIEW_STEP, "0", `${w}px 100%`);
      else if (covered[i] === "top") add(c, i * PREVIEW_STEP, "100%", `${w}px calc(100% - ${mid + w}px)`);
    }
    return `background-image:${img.join(",")};background-position:${pos.join(",")};background-size:${size.join(",")}`;
  }

  function buildPreview() {
    const box = h("div", { class: "ri-preview" });
    refreshPreview = () => {
      const p = prefs();
      box.replaceChildren(...PREVIEW_LEVELS.map((L, n) =>
        h("div", { class: "ri-prow", style: previewRow(n, p) },
          h("span", { class: "ri-token", style: `margin-left:${L * PREVIEW_STEP + 8}px;width:${30 + ((n * 23) % 50)}px` }))));
    };
    setTimeout(refreshPreview, 0);
    return box;
  }

  function render() {
    const p = prefs();
    container.replaceChildren(
      h("div", { class: "ri-panel scroll" },
        h("div", { class: "ri-head" }, "Rainbow Indent"),
        toggle("Enabled", "enabled"),

        section("Indent colors",
          buildPreview(),
          h("div", { class: "ri-swatches" },
            p.colors.map((c, i) => colorInput(c, (v) => {
              const colors = [...prefs().colors];
              colors[i] = v;
              update({ colors });
            })),
          ),
          h("div", { class: "ri-presets" },
            Object.entries(PRESETS).map(([name, colors]) =>
              h("button", {
                type: "button",
                class: "ri-preset",
                title: name,
                style: `background:linear-gradient(90deg,${colors.join(",")})`,
                onclick: () => { update({ colors: [...colors] }); setTimeout(render, 80); },
              }, name)),
          ),
          slider("Intensity", "opacity", 10, 100, 5, "%"),
          slider("Line width", "width", 1, 3, 0.1, "px"),
        ),

        section("Branch lines",
          toggle("Show branches", "branches"),
          h("div", { class: "ri-row" }, h("span", {}, "Color"),
            colorInput(p.branchColor, (v) => update({ branchColor: v }), "small")),
          slider("Intensity", "branchOpacity", 10, 100, 5, "%"),
        ),

        section("Cursor animation",
          h("div", { class: "ri-segment" },
            [["rainbow", "Rainbow"], ["expand", "Expand"], ["off", "Default"]].map(([v, t]) =>
              h("button", {
                type: "button",
                class: p.cursor === v ? "active" : "",
                onclick: () => { update({ cursor: v }); setTimeout(render, 80); },
              }, t)),
          ),
          slider("Blink duration", "cycle", 0.6, 2, 0.1, "s"),
        ),

        h("button", {
          type: "button",
          class: "ri-reset",
          onclick: () => { update({ ...DEFAULTS, colors: [...DEFAULTS.colors] }); setTimeout(render, 80); },
        }, "Reset to defaults"),
      ),
    );
  }

  function addPanel() {
    panelStyle = document.createElement("style");
    const icon = encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M5 4v16M5 11h5M10 11v7M10 18h6' stroke='black' stroke-width='2.2' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>",
    );
    panelStyle.textContent = `
      .icon.ri-sidebar-icon { position: relative; }
      .icon.ri-sidebar-icon::before {
        content: ""; position: absolute; left: 50%; top: 50%; width: 26px; height: 26px; transform: translate(-50%, -50%);
        background-color: currentColor;
        -webkit-mask: url("data:image/svg+xml,${icon}") center / contain no-repeat;
        mask: url("data:image/svg+xml,${icon}") center / contain no-repeat;
      }
      .ri-panel { flex: 1 1 auto; min-height: 0; padding: 4px 14px 96px; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; box-sizing: border-box; color: var(--primary-text-color, #fff); font-size: 15px; }
      .ri-head { font-size: 19px; font-weight: 600; padding: 12px 0 2px; }
      .ri-section { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--border-color, rgba(255,255,255,.12)); }
      .ri-title { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; opacity: .6; margin-bottom: 8px; }
      .ri-row { display: flex; align-items: center; justify-content: space-between; min-height: 36px; }
      .ri-value { opacity: .7; font-variant-numeric: tabular-nums; }
      .ri-slider { margin-bottom: 4px; }
      .ri-slider input { -webkit-appearance: none; appearance: none; width: 100%; height: 28px; margin: 0; padding: 0; border: 0 !important; outline: 0; box-shadow: none; background: transparent; touch-action: pan-y; }
      .ri-slider input::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: rgba(255,255,255,.22); }
      .ri-slider input::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -7px; border-radius: 50%; background: var(--active-color, #4dabf7); }
      .ri-color { touch-action: manipulation; position: relative; display: block; box-sizing: border-box; height: 44px; border-radius: 8px; border: 1px solid rgba(255,255,255,.25); overflow: hidden; }
      .ri-color.small { width: 56px; height: 30px; }
      .ri-color input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; border: 0; padding: 0; }
      .ri-swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin: 10px 0; }
      .ri-swatches .ri-color { height: 36px; }
      .ri-presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
      .ri-preset { border: 0; border-radius: 7px; padding: 5px 10px; font-size: 12px; font-weight: 600; color: #111; text-shadow: 0 0 3px rgba(255,255,255,.7); }
      .ri-preview { border-radius: 8px; background: rgba(0,0,0,.25); padding: 8px 6px; overflow: hidden; }
      .ri-prow { height: 22px; display: flex; align-items: center; background-repeat: no-repeat; margin-left: 4px; }
      .ri-token { height: 8px; border-radius: 4px; background: rgba(255,255,255,.35); display: block; }
      .ri-segment { display: flex; border-radius: 8px; overflow: hidden; border: 1px solid var(--border-color, rgba(255,255,255,.2)); margin-bottom: 8px; }
      .ri-segment button { flex: 1; padding: 8px 0; border: 0; background: transparent; color: inherit; font-size: 14px; }
      .ri-segment button.active { background: var(--active-color, #4dabf7); color: #fff; font-weight: 600; }
      .ri-switch { position: relative; width: 44px; height: 26px; }
      .ri-switch input { opacity: 0; position: absolute; inset: 0; margin: 0; width: 100%; height: 100%; z-index: 1; }
      .ri-switch i { position: absolute; inset: 0; border-radius: 13px; background: rgba(255,255,255,.2); transition: background .15s; }
      .ri-switch i::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform .15s; }
      .ri-switch input:checked + i { background: var(--active-color, #4dabf7); }
      .ri-switch input:checked + i::after { transform: translateX(18px); }
      .ri-reset { margin-top: 20px; width: 100%; padding: 10px; border: 1px solid var(--border-color, rgba(255,255,255,.2)); border-radius: 10px; background: transparent; color: inherit; }`;
    document.head.appendChild(panelStyle);

    acode.require("sidebarApps").add(
      "ri-sidebar-icon",
      PANEL_ID,
      "Rainbow Indent",
      (el) => { container = el; render(); },
    );
  }

  if (window.acode) {
    acode.setPluginInit(ID, init);
    acode.setPluginUnmount(ID, destroy);
  }
})();
