(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[/,.-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stemText(str) {
    return normalizeText(str)
      .split(" ")
      .map((w) => (w.length >= 5 && w.endsWith("s") ? w.slice(0, -1) : w))
      .join(" ");
  }

  function isVisibleAndSafe(el) {
    if (!el || el.disabled || el.readOnly) return false;
    const id = (el.getAttribute("data-automation-id") || el.id || "").toLowerCase();
    if (id.includes("beecatcher") || id.includes("honeypot")) return false;
    if (el.type === "hidden") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function highlight(el, color) {
    if (!el) return;
    el.style.outline = `2px solid ${color}`;
    el.style.outlineOffset = "1px";
  }

  function setReactValue(el, value, { triggerBlur = true, triggerChange = true } = {}) {
    if (!el || value === undefined || value === null) return false;
    const strVal = String(value);
    const prevVal = el.value;

    const proto =
      el.tagName === "TEXTAREA"
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;

    const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    el.focus();

    if (nativeSetter) {
      nativeSetter.call(el, strVal);
    } else {
      el.value = strVal;
    }

    // Reset React's internal value tracker so controlled inputs always register the update
    const tracker = el._valueTracker;
    if (tracker) {
      tracker.setValue(prevVal === strVal ? `${strVal} ` : prevVal);
    }

    try {
      el.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          cancelable: true,
          inputType: strVal ? "insertText" : "deleteContentBackward",
          data: strVal || null
        })
      );
    } catch (_) {
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }

    if (triggerChange) {
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (triggerBlur) {
      el.dispatchEvent(new Event("blur", { bubbles: true }));
    }
    return true;
  }

  function dispatchKey(el, key, keyCode) {
    const opts = { key, code: key, keyCode, which: keyCode, bubbles: true, cancelable: true };
    el.dispatchEvent(new KeyboardEvent("keydown", opts));
    el.dispatchEvent(new KeyboardEvent("keypress", opts));
    el.dispatchEvent(new KeyboardEvent("keyup", opts));
  }

  function realClick(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const coords = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2
    };
    el.dispatchEvent(new PointerEvent("pointerdown", coords));
    el.dispatchEvent(new MouseEvent("mousedown", coords));
    el.dispatchEvent(new PointerEvent("pointerup", coords));
    el.dispatchEvent(new MouseEvent("mouseup", coords));
    el.dispatchEvent(new MouseEvent("click", coords));
  }

  function waitForCondition(predicate, timeoutMs = 4000) {
    return new Promise((resolve) => {
      try {
        if (predicate()) return resolve(true);
      } catch (_) {}

      const observer = new MutationObserver(() => {
        try {
          if (predicate()) {
            observer.disconnect();
            resolve(true);
          }
        } catch (_) {}
      });
      observer.observe(document.body, { childList: true, subtree: true, attributes: true });

      setTimeout(() => {
        observer.disconnect();
        resolve(false);
      }, timeoutMs);
    });
  }

  function findInputByAutomationIds(ids, root = document) {
    for (const id of ids) {
      const exact = root.querySelectorAll(
        `input[data-automation-id="${id}"], textarea[data-automation-id="${id}"], [data-automation-id="${id}"] input, [data-automation-id="${id}"] textarea`
      );
      for (const el of exact) {
        if (isVisibleAndSafe(el)) return el;
      }

      const partial = root.querySelectorAll(
        `input[data-automation-id*="${id}"], textarea[data-automation-id*="${id}"], [data-automation-id*="${id}"] input, [data-automation-id*="${id}"] textarea`
      );
      for (const el of partial) {
        if (isVisibleAndSafe(el)) return el;
      }
    }
    return null;
  }

  function resolveControlForLabel(label, selector, root = document) {
    const forId = label.getAttribute("for");
    if (forId) {
      const target = document.getElementById(forId);
      if (
        target &&
        target.matches(selector) &&
        (root === document || root.contains(target)) &&
        isVisibleAndSafe(target)
      ) {
        return target;
      }
    }

    const fieldGroup =
      label.closest('[data-automation-id*="formField"], [role="group"]') ||
      label.parentElement?.parentElement ||
      label.parentElement;

    const nested = fieldGroup?.querySelector(selector);
    if (nested && isVisibleAndSafe(nested)) return nested;
    return null;
  }

  function findAllControlsByLabel(labelRegex, selector = "input, textarea", root = document) {
    const results = [];

    for (const label of root.querySelectorAll("label")) {
      const cleanText = label.textContent.replace(/\*/g, "").trim();
      if (!labelRegex.test(cleanText)) continue;
      const ctrl = resolveControlForLabel(label, selector, root);
      if (ctrl && !results.includes(ctrl)) results.push(ctrl);
    }

    for (const el of root.querySelectorAll(selector)) {
      if (!isVisibleAndSafe(el) || results.includes(el)) continue;

      const ariaLabel = (el.getAttribute("aria-label") || "").replace(/\*/g, "").trim();
      const labelledByIds = (el.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
      const labelledByText = labelledByIds
        .map((id) => document.getElementById(id)?.textContent || "")
        .join(" ")
        .replace(/\*/g, "")
        .trim();

      if (labelRegex.test(ariaLabel) || labelRegex.test(labelledByText)) {
        results.push(el);
      }
    }

    return results;
  }

  function findAllInputsByLabel(labelRegex, root = document) {
    return findAllControlsByLabel(labelRegex, "input, textarea", root);
  }

  function findInputByLabel(labelRegex, root = document) {
    return findAllInputsByLabel(labelRegex, root)[0] || null;
  }

  function findDropdownButton({ automationIds = [], labelRegex = null, root = document }) {
    for (const id of automationIds) {
      const btn = root.querySelector(
        `button[data-automation-id="${id}"], [data-automation-id="${id}"] button[aria-haspopup="listbox"], button[data-automation-id*="${id}"]`
      );
      if (btn && isVisibleAndSafe(btn)) return btn;
    }
    if (labelRegex) {
      const btns = findAllControlsByLabel(labelRegex, 'button[aria-haspopup="listbox"], button', root);
      const match = btns.find((b) => b.getAttribute("aria-haspopup") === "listbox") || btns[0];
      if (match) return match;
    }
    return null;
  }

  function fillField({ automationIds = [], labelRegex = null, value, root = document }) {
    if (value === undefined || value === null || value === "") return { status: "skipped" };
    let el = findInputByAutomationIds(automationIds, root);
    if (!el && labelRegex) el = findInputByLabel(labelRegex, root);
    if (!el) return { status: "not_found" };

    setReactValue(el, value, { triggerBlur: true, triggerChange: true });
    highlight(el, "#22c55e");
    return { status: "filled", el };
  }

  function getAriaLabelledText(el) {
    if (!el) return "";
    const direct = el.getAttribute("aria-label") || "";
    const ids = (el.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
    const linked = ids.map((id) => document.getElementById(id)?.textContent || "").join(" ");
    return `${direct} ${linked}`.trim();
  }

  async function selectRadioOption({ automationIds = [], labelRegex = null, targetText = "No", root = document }) {
    let group = null;

    for (const id of automationIds) {
      const el = root.querySelector(`[data-automation-id="${id}"], [data-automation-id*="${id}"]`);
      if (el && el.querySelector('input[type="radio"]')) {
        group = el;
        break;
      }
    }

    if (!group && labelRegex) {
      const checkedContainers = new Set();
      const radios = [...root.querySelectorAll('input[type="radio"]')];

      for (const radio of radios) {
        let node = radio.parentElement;
        for (let depth = 0; depth < 7 && node && node !== document.body; depth++) {
          if (checkedContainers.has(node)) {
            node = node.parentElement;
            continue;
          }
          const radioCount = node.querySelectorAll('input[type="radio"]').length;
          if (radioCount > 6) break;

          checkedContainers.add(node);
          const candidateText = `${getAriaLabelledText(node)} ${node.textContent || ""}`
            .replace(/\*/g, "")
            .replace(/\s+/g, " ")
            .trim();

          if (labelRegex.test(candidateText)) {
            group = node;
            break;
          }
          node = node.parentElement;
        }
        if (group) break;
      }
    }

    if (!group) {
      const dropBtn = findDropdownButton({ automationIds, labelRegex, root });
      if (dropBtn) {
        return await selectDropdownOption(dropBtn, [targetText]);
      }
      return { status: "not_found" };
    }

    const normTarget = normalizeText(targetText);
    const radios = [...group.querySelectorAll('input[type="radio"]')];

    for (const radio of radios) {
      const forLabel = radio.id ? document.querySelector(`label[for="${CSS.escape(radio.id)}"]`) : null;
      const wrapLabel = radio.closest("label");
      const labelEl = forLabel || wrapLabel;
      const text = normalizeText(
        labelEl?.textContent ||
          radio.getAttribute("aria-label") ||
          radio.nextElementSibling?.textContent ||
          radio.parentElement?.textContent ||
          ""
      );

      if (text === normTarget || text.startsWith(`${normTarget} `)) {
        if (!radio.checked) {
          radio.scrollIntoView({ block: "center", behavior: "instant" });
          realClick(labelEl || radio);
          await sleep(120);
          if (!radio.checked) {
            (labelEl || radio).click();
            await sleep(100);
          }
          if (!radio.checked) {
            radio.click();
            await sleep(100);
          }
        }
        highlight(group, "#22c55e");
        return { status: "filled", matched: targetText };
      }
    }

    highlight(group, "#f59e0b");
    return { status: "no_match" };
  }

  function getOptionText(el) {
    return (
      el.getAttribute("data-automation-label") ||
      el.querySelector("[data-automation-label]")?.getAttribute("data-automation-label") ||
      el.textContent ||
      ""
    ).trim();
  }

  function getActivePopupRoot() {
    return (
      [
        ...document.querySelectorAll(
          '[data-automation-id="activeListContainer"], [data-automation-id="promptPopup"], [role="listbox"]'
        )
      ]
        .reverse()
        .find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        }) || null
    );
  }

  function getVisiblePopupOptions() {
    const popupRoot = getActivePopupRoot() || document;

    const raw = [
      ...popupRoot.querySelectorAll(
        '[data-automation-id="menuItem"], [data-automation-id="promptLeafNode"], [data-automation-id="promptOption"], [role="option"]'
      )
    ];

    const seen = new Set();
    const filtered = [];
    for (const el of raw) {
      const row =
        el.closest('[data-automation-id="menuItem"]') ||
        el.closest('[role="option"]') ||
        el.closest('[data-automation-id="promptLeafNode"]') ||
        el;

      if (seen.has(row)) continue;
      const rect = row.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const txt = getOptionText(row);
      if (!txt || /^(no items\.?|select one|loading\.{0,3})$/i.test(txt)) continue;

      seen.add(row);
      filtered.push(row);
    }

    return filtered;
  }

  function findPromptBackButton() {
    const popupRoot = getActivePopupRoot();
    if (!popupRoot) return null;
    const scope = popupRoot.parentElement || popupRoot;
    return (
      scope.querySelector(
        '[data-automation-id="backButton"], [data-automation-id="promptHeader"] button, button[aria-label*="Back" i], [role="button"][aria-label*="Back" i]'
      ) ||
      scope.querySelector('[data-automation-id="promptHeader"]') ||
      null
    );
  }

  function isFolderOption(optionEl) {
    if (!optionEl) return false;
    if (optionEl.querySelector('[data-automation-id="checkboxPanel"], [data-automation-id="radioBtn"], input[type="radio"], input[type="checkbox"]')) {
      return false;
    }
    return Boolean(
      optionEl.querySelector('[data-automation-id="promptNavigationIcon"], svg') ||
        optionEl.getAttribute("aria-haspopup") === "true"
    );
  }

  function findBestOption(options, candidates) {
    const normalizedOpts = options.map((el) => {
      const raw = getOptionText(el);
      return { el, raw, norm: normalizeText(raw), stem: stemText(raw) };
    });

    for (const cand of candidates) {
      const normCand = normalizeText(cand);
      const stemCand = stemText(cand);
      if (!normCand) continue;

      let hit = normalizedOpts.find((o) => o.norm === normCand);
      if (hit) return hit;

      hit = normalizedOpts.find((o) => o.stem === stemCand);
      if (hit) return hit;

      hit = normalizedOpts.find(
        (o) =>
          o.norm.startsWith(normCand) ||
          o.norm.endsWith(normCand) ||
          o.norm.includes(normCand) ||
          o.stem.includes(stemCand)
      );
      if (hit) return hit;

      hit = normalizedOpts.find(
        (o) => o.norm.length >= 4 && (normCand.includes(o.norm) || stemCand.includes(o.stem))
      );
      if (hit) return hit;
    }

    return null;
  }

  function pickByScale(options, scaleTarget) {
    if (!options.length || !scaleTarget) return null;
    const items = options.map((el) => {
      const raw = getOptionText(el);
      const m = raw.match(/^\s*(\d+)\b/);
      return { el, raw, num: m ? parseInt(m[1], 10) : null };
    });

    const count = items.length;
    const hasNumbers = items.every((i) => i.num !== null);

    if (scaleTarget === "intermediate") {
      if (hasNumbers) {
        const targetNum = count === 5 ? 3 : count === 3 ? 2 : Math.ceil(count / 2);
        const byNum = items.find((i) => i.num === targetNum);
        if (byNum) return byNum;
      }
      if (count === 5) return items[2];
      if (count === 3) return items[1];
      return items[Math.floor(count / 2)];
    }

    if (scaleTarget === "fluent") {
      if (hasNumbers) {
        return items.reduce((best, cur) => (cur.num > best.num ? cur : best), items[0]);
      }
      return items[items.length - 1];
    }

    return null;
  }

  async function selectDropdownOption(buttonEl, candidates, { scaleTarget = null } = {}) {
    if (!buttonEl || (!candidates?.length && !scaleTarget)) return { status: "skipped" };

    const currentNorm = normalizeText(buttonEl.textContent);
    if (
      currentNorm &&
      currentNorm !== "select one" &&
      candidates?.some((c) => normalizeText(c) === currentNorm)
    ) {
      highlight(buttonEl, "#22c55e");
      return { status: "already_filled", matched: buttonEl.textContent.trim() };
    }

    buttonEl.scrollIntoView({ block: "center", behavior: "instant" });
    realClick(buttonEl);

    const opened = await waitForCondition(() => getVisiblePopupOptions().length > 0, 2200);
    if (!opened) {
      dispatchKey(buttonEl, "Escape", 27);
      highlight(buttonEl, "#f59e0b");
      return { status: "no_options" };
    }

    await sleep(120);
    const options = getVisiblePopupOptions();
    let hit = candidates?.length ? findBestOption(options, candidates) : null;
    if (!hit && scaleTarget) {
      hit = pickByScale(options, scaleTarget);
    }

    if (hit) {
      hit.el.scrollIntoView({ block: "nearest", behavior: "instant" });
      realClick(hit.el);
      await sleep(200);
      highlight(buttonEl, "#22c55e");
      return { status: "filled", matched: hit.raw };
    }

    dispatchKey(document.activeElement || buttonEl, "Escape", 27);
    await sleep(120);
    highlight(buttonEl, "#f59e0b");
    return { status: "no_match" };
  }

  function getFieldRoot(inputEl) {
    const formField = inputEl.closest('[data-automation-id^="formField-"]');
    if (formField) return formField;
    const multiWrap = inputEl.closest('[data-automation-id="multiSelectContainer"]');
    if (multiWrap) return multiWrap;
    const innerInputWrap = inputEl.closest('[data-automation-id="multiselectInputContainer"]');
    if (innerInputWrap?.parentElement) return innerInputWrap.parentElement;
    return (
      inputEl.closest('[data-automation-id="skillsSection"], [role="group"]') ||
      inputEl.parentElement?.parentElement ||
      inputEl.parentElement
    );
  }

  function getSelectedChips(container) {
    if (!container) return [];
    const nodes = container.querySelectorAll(
      '[data-automation-id^="selectedItem"]:not([data-automation-id="selectedItemList"]), ' +
        '[data-automation-id="selectedItemList"] > li, ' +
        '[data-automation-id="DELETE_charm"], ' +
        '[data-automation-id="promptSelection"], ' +
        'button[aria-label^="Remove "]'
    );
    const unique = new Set();
    for (const el of nodes) {
      const chip =
        el.closest(
          '[data-automation-id^="selectedItem"]:not([data-automation-id="selectedItemList"]), [data-automation-id="selectedItemList"] > li'
        ) || el;
      const rect = chip.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) unique.add(chip);
    }
    return [...unique];
  }

  function isOptionSelected(optionEl) {
    if (!optionEl || !document.body.contains(optionEl)) return false;
    if (optionEl.getAttribute("aria-selected") === "true") return true;
    if (optionEl.getAttribute("aria-checked") === "true") return true;
    if ((optionEl.getAttribute("data-automation-checked") || "").toLowerCase() === "checked") return true;
    const cb = optionEl.querySelector('input[type="checkbox"], input[type="radio"]');
    if (cb?.checked) return true;
    return Boolean(
      optionEl.querySelector('[data-automation-checked="Checked"], [aria-checked="true"]')
    );
  }

  function isSearchablePrompt(inputEl) {
    if (!inputEl) return false;
    if (inputEl.getAttribute("data-automation-id") === "searchBox") return true;
    if (
      inputEl.closest(
        '[data-automation-id="multiselectInputContainer"], [data-automation-id="multiSelectContainer"], [data-automation-id*="prompt"]'
      )
    ) {
      return true;
    }
    const fieldRoot = getFieldRoot(inputEl);
    return Boolean(fieldRoot?.querySelector('[data-automation-id="promptIcon"]'));
  }

  function getActiveSearchInput(fallbackInput) {
    const popup = getActivePopupRoot();
    const popupInput = popup?.querySelector('input[data-automation-id="searchBox"], input[type="text"], input:not([type])');
    if (popupInput && isVisibleAndSafe(popupInput)) return popupInput;
    return fallbackInput;
  }

  async function dismissPopupCleanly(fieldRoot, inputEl) {
    if (getVisiblePopupOptions().length === 0) return;
    const label = fieldRoot?.querySelector("label");
    if (label) {
      realClick(label);
      await waitForCondition(() => getVisiblePopupOptions().length === 0, 500);
    }
    if (getVisiblePopupOptions().length > 0 && inputEl) {
      inputEl.blur();
      dispatchKey(inputEl, "Escape", 27);
      await waitForCondition(() => getVisiblePopupOptions().length === 0, 500);
    }
    await sleep(100);
  }

  // Handles Workday async searchable prompts (How Did You Hear, School, Field of Study, Skills)
  async function fillSearchablePrompt(
    inputEl,
    candidates,
    {
      allowPlainFallback = true,
      multiSelect = false,
      cascadeCategories = []
    } = {}
  ) {
    if (!inputEl || !candidates?.length) return { status: "skipped" };

    if (!isSearchablePrompt(inputEl) && allowPlainFallback) {
      setReactValue(inputEl, candidates[0], { triggerBlur: true, triggerChange: true });
      highlight(inputEl, "#22c55e");
      return { status: "filled_plain", matched: candidates[0] };
    }

    const fieldRoot = getFieldRoot(inputEl);
    const highlightBox =
      inputEl.closest('[data-automation-id="multiselectInputContainer"]') || fieldRoot || inputEl;

    if (!multiSelect && getSelectedChips(fieldRoot).length > 0) {
      highlight(highlightBox, "#22c55e");
      return { status: "already_filled" };
    }

    await dismissPopupCleanly(fieldRoot, inputEl);
    inputEl.scrollIntoView({ block: "center", behavior: "instant" });

    const beforeChips = getSelectedChips(fieldRoot).length;

    const didLockIn = (optionEl, matchedText) => {
      if (getSelectedChips(fieldRoot).length > beforeChips) return true;
      if (isOptionSelected(optionEl)) return true;
      if (!multiSelect && getVisiblePopupOptions().length === 0 && matchedText) {
        const rootText = normalizeText(fieldRoot?.textContent || "");
        const targetNorm = normalizeText(matchedText);
        if (targetNorm && rootText.includes(targetNorm)) return true;
      }
      return false;
    };

    const clickLeafAndConfirm = async (optionEl, matchedText) => {
      if (isOptionSelected(optionEl)) return true;
      optionEl.scrollIntoView({ block: "nearest", behavior: "instant" });

      const checkboxPanel = optionEl.querySelector(
        '[data-automation-id="checkboxPanel"], [data-automation-id="radioBtn"]'
      );
      const promptOpt = optionEl.querySelector('[data-automation-id="promptOption"]');
      const checkboxInput = optionEl.querySelector('input[type="checkbox"], input[type="radio"]');

      const targets = [checkboxPanel, promptOpt, optionEl, checkboxInput].filter(
        (el, idx, arr) => el && arr.indexOf(el) === idx
      );

      for (const target of targets) {
        if (!document.body.contains(target)) break;
        realClick(target);
        const locked = await waitForCondition(() => didLockIn(optionEl, matchedText), 750);
        if (locked) return true;
      }

      console.log("[WD Prompt Click Failed]", {
        matchedText,
        chipsNow: getSelectedChips(fieldRoot).length,
        optionHTML: optionEl.outerHTML?.slice(0, 220)
      });
      return false;
    };

    const isOtherTerm = (s) => /^others?$/i.test(String(s || "").trim());
    const primaryCandidates = candidates.filter((c) => !isOtherTerm(c));
    const otherCandidates = candidates.filter((c) => isOtherTerm(c));

    // ---- PASS 1: Click input to arm prompt, search directly in strict priority order ----
    const searchList = cascadeCategories.length > 0 ? primaryCandidates : candidates;

    for (const cand of searchList) {
      if (!cand) continue;

      // Click input to open/arm Workday's prompt controller
      realClick(inputEl);
      await sleep(220);

      const activeInput = getActiveSearchInput(inputEl);
      const prevSig = getVisiblePopupOptions().slice(0, 6).map(getOptionText).join("|");

      setReactValue(activeInput, cand, { triggerBlur: false, triggerChange: false });
      await sleep(260);

      activeInput.focus();
      dispatchKey(activeInput, "Enter", 13);

      // Wait for spinner to finish AND either a matching option or updated list
      await sleep(300);
      await waitForCondition(() => {
        const spinner = document.querySelector('[data-automation-id="loadingSpinner"]');
        if (spinner && spinner.getBoundingClientRect().height > 0) return false;
        const empty = document.querySelector('[data-automation-id="emptyMessage"]');
        if (empty && empty.getBoundingClientRect().height > 0) return true;

        const opts = getVisiblePopupOptions();
        if (opts.length === 0) return false;
        if (findBestOption(opts, [cand])) return true;

        const nowSig = opts.slice(0, 6).map(getOptionText).join("|");
        return prevSig ? nowSig !== prevSig : true;
      }, 2800);

      await sleep(180);
      const options = getVisiblePopupOptions();
      const leafOptions = options.filter((o) => !isFolderOption(o));
      const hit = findBestOption(leafOptions.length ? leafOptions : options, [cand]);

      console.log("[WD Prompt Pass1]", {
        cand,
        optionCount: options.length,
        matched: hit?.raw || null,
        isFolder: hit ? isFolderOption(hit.el) : false
      });

      if (hit && !isFolderOption(hit.el)) {
        const locked = await clickLeafAndConfirm(hit.el, hit.raw);
        if (locked) {
          await dismissPopupCleanly(fieldRoot, activeInput);
          if (multiSelect && activeInput.value) {
            setReactValue(activeInput, "", { triggerBlur: false, triggerChange: false });
          }
          highlight(highlightBox, "#22c55e");
          return { status: "filled_prompt", matched: hit.raw };
        }
      }

      setReactValue(activeInput, "", { triggerBlur: false, triggerChange: false });
      await dismissPopupCleanly(fieldRoot, activeInput);
      await sleep(150);
    }

    // ---- PASS 2 (Flat prompt fallback): Open via promptIcon & match already-loaded list ----
    if (cascadeCategories.length === 0) {
      const iconBtn = fieldRoot?.querySelector('[data-automation-id="promptIcon"]') || inputEl;
      realClick(iconBtn);
      const opened = await waitForCondition(() => getVisiblePopupOptions().length > 0, 2200);
      if (opened) {
        await sleep(220);
        const options = getVisiblePopupOptions();
        const hit = findBestOption(options, candidates);
        console.log("[WD Prompt Pass2 Flat]", { optionCount: options.length, matched: hit?.raw || null });
        if (hit) {
          const locked = await clickLeafAndConfirm(hit.el, hit.raw);
          if (locked) {
            await dismissPopupCleanly(fieldRoot, inputEl);
            highlight(highlightBox, "#22c55e");
            return { status: "filled_prompt", matched: hit.raw };
          }
        }
      }
      await dismissPopupCleanly(fieldRoot, inputEl);
    }

    // ---- PASS 2 (Hierarchical folder browser, e.g. How Did You Hear: Job Board/Website -> LinkedIn) ----
    if (cascadeCategories.length > 0) {
      const iconBtn = fieldRoot?.querySelector('[data-automation-id="promptIcon"]') || inputEl;
      realClick(iconBtn);

      const opened = await waitForCondition(() => getVisiblePopupOptions().length > 0, 2200);
      if (opened) {
        await sleep(220);

        const browseFolders = async (targetTerms, folderOrder) => {
          const visited = new Set();

          for (const cat of folderOrder) {
            const rootOpts = getVisiblePopupOptions();
            // First check if a direct leaf at root matches our targetTerms
            const rootLeaves = rootOpts.filter((o) => !isFolderOption(o));
            const directLeaf = findBestOption(rootLeaves, targetTerms);
            if (directLeaf) {
              const locked = await clickLeafAndConfirm(directLeaf.el, directLeaf.raw);
              if (locked) return directLeaf.raw;
            }

            // Otherwise find the next matching folder in priority order
            const unvisited = rootOpts.filter((o) => !visited.has(normalizeText(getOptionText(o))));
            const folderHit = findBestOption(unvisited, [cat]);
            if (!folderHit) continue;

            visited.add(normalizeText(folderHit.raw));

            // If this option is actually a leaf matching our targets, select it directly
            if (!isFolderOption(folderHit.el)) {
              if (findBestOption([folderHit.el], targetTerms)) {
                const locked = await clickLeafAndConfirm(folderHit.el, folderHit.raw);
                if (locked) return folderHit.raw;
              }
              continue;
            }

            // Drill into the folder
            const rootSig = rootOpts.slice(0, 5).map(getOptionText).join("|");
            folderHit.el.scrollIntoView({ block: "nearest", behavior: "instant" });
            realClick(folderHit.el);

            const drilled = await waitForCondition(() => {
              const nowOpts = getVisiblePopupOptions();
              if (nowOpts.length === 0) return false;
              return nowOpts.slice(0, 5).map(getOptionText).join("|") !== rootSig;
            }, 2200);

            if (!drilled) continue;
            await sleep(220);

            const childOpts = getVisiblePopupOptions();
            const childHit = findBestOption(childOpts, targetTerms);
            console.log("[WD Prompt Folder]", {
              folder: folderHit.raw,
              childCount: childOpts.length,
              matched: childHit?.raw || null
            });

            if (childHit) {
              const locked = await clickLeafAndConfirm(childHit.el, childHit.raw);
              if (locked) return childHit.raw;
            }

            // Not found in this folder -> click Back (←) to return to root folders
            const backBtn = findPromptBackButton();
            if (backBtn) {
              realClick(backBtn);
              await waitForCondition(() => {
                const nowOpts = getVisiblePopupOptions();
                return nowOpts.slice(0, 5).map(getOptionText).join("|") === rootSig;
              }, 1800);
              await sleep(180);
            } else {
              // Fallback if Back button not found: close & reopen root menu
              await dismissPopupCleanly(fieldRoot, inputEl);
              realClick(iconBtn);
              await waitForCondition(() => getVisiblePopupOptions().length > 0, 2000);
              await sleep(180);
            }
          }
          return null;
        };

        // First search all priority folders for LinkedIn / Indeed / Job Fest / Job Fair
        let matched = await browseFolders(primaryCandidates, cascadeCategories);

        // Only if none of those exist anywhere, fall back to "Other"
        if (!matched && otherCandidates.length > 0) {
          matched = await browseFolders(otherCandidates, ["Other", "Others", ...cascadeCategories]);
        }

        if (matched) {
          await dismissPopupCleanly(fieldRoot, inputEl);
          highlight(highlightBox, "#22c55e");
          return { status: "filled_prompt", matched };
        }
      }
      await dismissPopupCleanly(fieldRoot, inputEl);
    }

    setReactValue(inputEl, "", { triggerBlur: false, triggerChange: false });
    highlight(highlightBox, "#f59e0b");
    return { status: "no_match" };
  }

  async function fillSegmentedDate(container, { month, day, year }) {
    if (!container) return { status: "not_found" };
    let filledAny = false;

    const monthInput =
      container.querySelector('input[data-automation-id="dateSectionMonth-input"]') ||
      container.querySelector('input[aria-label="Month"], input[placeholder="MM"]');
    const dayInput =
      container.querySelector('input[data-automation-id="dateSectionDay-input"]') ||
      container.querySelector('input[aria-label="Day"], input[placeholder="DD"]');
    const yearInput =
      container.querySelector('input[data-automation-id="dateSectionYear-input"]') ||
      container.querySelector('input[aria-label="Year"], input[placeholder="YYYY"]');

    if (month && monthInput && isVisibleAndSafe(monthInput)) {
      setReactValue(monthInput, String(month).padStart(2, "0"), { triggerBlur: true });
      await sleep(60);
      filledAny = true;
    }
    if (day && dayInput && isVisibleAndSafe(dayInput)) {
      setReactValue(dayInput, String(day).padStart(2, "0"), { triggerBlur: true });
      await sleep(60);
      filledAny = true;
    }
    if (year && yearInput && isVisibleAndSafe(yearInput)) {
      setReactValue(yearInput, String(year), { triggerBlur: true });
      await sleep(60);
      filledAny = true;
    }

    if (filledAny) {
      highlight(container, "#22c55e");
      return { status: "filled" };
    }
    return { status: "not_found" };
  }

  function attachResumeFile(file) {
    const fileInput = document.querySelector(
      'input[data-automation-id="file-upload-input-ref"], input[type="file"]'
    );
    if (!fileInput) return false;

    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  globalThis.WDUtils = {
    sleep,
    normalizeText,
    isVisibleAndSafe,
    setReactValue,
    dispatchKey,
    realClick,
    fillField,
    selectRadioOption,
    findInputByAutomationIds,
    findInputByLabel,
    findAllInputsByLabel,
    findAllControlsByLabel,
    findDropdownButton,
    selectDropdownOption,
    fillSearchablePrompt,
    fillSegmentedDate,
    getSelectedChips,
    highlight,
    attachResumeFile,
    waitForCondition
  };
})();