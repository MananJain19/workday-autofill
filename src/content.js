(() => {
  if (document.getElementById("wd-autofill-host")) return;

  const {
    sleep,
    normalizeText,
    setReactValue,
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
    waitForCondition
  } = globalThis.WDUtils;

  let abortRun = false;

  async function safeSendMessage(payload) {
    if (!chrome.runtime?.id) {
      return { ok: false, error: "Extension was reloaded — refresh this tab (F5)." };
    }
    try {
      return await chrome.runtime.sendMessage(payload);
    } catch (err) {
      if (/Extension context invalidated/i.test(err?.message)) {
        return { ok: false, error: "Extension was reloaded — refresh this tab (F5)." };
      }
      return { ok: false, error: err?.message || "Messaging error" };
    }
  }

  function detectWorkdayStep() {
    const activeStepText =
      document
        .querySelector('[aria-current="step"], [data-automation-id="progressBarActiveStep"]')
        ?.textContent?.trim() || "";

    if (/Create Account|Sign In/i.test(activeStepText)) return "ACCOUNT_WALL";
    if (/My Information/i.test(activeStepText)) return "MY_INFORMATION";
    if (/My Experience/i.test(activeStepText)) return "MY_EXPERIENCE";
    if (/Application Questions/i.test(activeStepText)) return "APPLICATION_QUESTIONS";
    if (/Voluntary Disclosures/i.test(activeStepText)) return "VOLUNTARY_DISCLOSURES";
    if (/Review/i.test(activeStepText)) return "REVIEW";

    const headings = [
      ...document.querySelectorAll("h1, h2, h3, h4, [role='heading'], [data-automation-id*='Header']")
    ]
      .map((el) => el.textContent?.trim() || "")
      .join(" | ");
    const pageText = document.body?.innerText || "";

    if (/Create Account|Sign In/i.test(headings) && document.querySelector('input[type="password"]')) {
      return "ACCOUNT_WALL";
    }
    if (
      /\bWork Experience\b/i.test(headings) ||
      /Type to Add Skills|I currently work here|Role Description/i.test(pageText) ||
      findAllInputsByLabel(/^job title/i).length > 0
    ) {
      return "MY_EXPERIENCE";
    }
    if (
      /How Did You Hear About Us|Phone Device Type|Postal Code/i.test(pageText) ||
      document.querySelector('[data-automation-id*="legalName"], [data-automation-id*="addressSection"]')
    ) {
      return "MY_INFORMATION";
    }
    if (/\bApplication Questions\b/i.test(headings)) return "APPLICATION_QUESTIONS";
    if (/\bVoluntary Disclosures\b/i.test(headings)) return "VOLUNTARY_DISCLOSURES";
    if (/\bReview\b/i.test(headings)) return "REVIEW";
    return "UNKNOWN";
  }

  function findSection(automationIds, headingRegex, otherHeadingsRegex) {
    for (const id of automationIds) {
      const el = document.querySelector(`[data-automation-id="${id}"]`);
      if (el) return el;
    }

    const heading = [...document.querySelectorAll("h2, h3, h4, [role='heading']")].find((h) =>
      headingRegex.test(h.textContent.trim())
    );
    if (!heading) return null;

    let node = heading.parentElement;
    let best = node;
    while (node && node !== document.body) {
      const siblingHeadings = [...node.querySelectorAll("h2, h3, h4")].map((h) => h.textContent.trim());
      const spillsIntoOther = siblingHeadings.some(
        (txt) => !headingRegex.test(txt) && otherHeadingsRegex.test(txt)
      );
      if (spillsIntoOther) break;
      best = node;
      node = node.parentElement;
    }
    return best;
  }

  function findAddButtonInSection(section) {
    if (!section) return null;
    return (
      section.querySelector(
        'button[data-automation-id="add-button"], button[data-automation-id="Add"], button[data-automation-id="Add Another"]'
      ) ||
      [...section.querySelectorAll("button")].find((b) =>
        /^add( another)?$/i.test(b.textContent.trim())
      ) ||
      null
    );
  }

  async function ensureSectionBlocks(section, getBlocksFn, desiredCount) {
    let safety = 0;
    while (getBlocksFn(section).length < desiredCount && safety < 6 && !abortRun) {
      safety++;
      const prev = getBlocksFn(section).length;
      const addBtn = findAddButtonInSection(section);
      if (!addBtn) break;
      addBtn.scrollIntoView({ block: "center", behavior: "instant" });
      addBtn.click();
      const added = await waitForCondition(() => getBlocksFn(section).length > prev, 4000);
      if (!added) break;
      await sleep(250);
    }
    return getBlocksFn(section);
  }

  // Splits comma-separated address parts and adapts cleanly to 1, 2, or 3 address inputs
  async function fillAdaptiveAddress(personal) {
    const rawValues = Array.isArray(personal.addressLines)
      ? personal.addressLines
      : [personal.addressLine1, personal.addressLine2, personal.addressLine3];

    const parts = rawValues
      .filter(Boolean)
      .flatMap((v) => String(v).split(","))
      .map((s) => s.trim())
      .filter(Boolean);

    if (!parts.length) return 0;

    const line1 =
      findInputByAutomationIds(["addressSection_addressLine1", "formField-address--addressLine1"]) ||
      findInputByLabel(/^address line 1$/i);
    const line2 =
      findInputByAutomationIds(["addressSection_addressLine2", "formField-address--addressLine2"]) ||
      findInputByLabel(/^address line 2$/i);
    const line3 =
      findInputByAutomationIds(["addressSection_addressLine3", "formField-address--addressLine3"]) ||
      findInputByLabel(/^address line 3$/i);

    const visibleBoxes = [line1, line2, line3].filter(Boolean);
    if (!visibleBoxes.length) return 0;

    let mapped = [];
    if (visibleBoxes.length === 1) {
      mapped = [parts.join(", ")];
    } else if (visibleBoxes.length === 2) {
      mapped = [parts[0] || "", parts.slice(1).join(", ")];
    } else {
      mapped = [parts[0] || "", parts[1] || "", parts.slice(2).join(", ")];
    }

    let filled = 0;
    for (let i = 0; i < visibleBoxes.length; i++) {
      const val = mapped[i];
      if (!val) continue;
      setReactValue(visibleBoxes[i], val, { triggerBlur: true });
      highlight(visibleBoxes[i], "#22c55e");
      filled++;
      await sleep(70);
    }
    return filled;
  }

  // ---------------------- MY INFORMATION ----------------------

  async function fillMyInformation(profile, setStatus) {
    const p = profile.personal;
    let filled = 0;

    // 1. Country FIRST (changing Country can reload Address & State fields)
    setStatus("Checking Country...");
    const countryBtn = findDropdownButton({
      automationIds: ["countryDropdown"],
      labelRegex: /^country$/i
    });
    if (countryBtn && p.country) {
      const r = await selectDropdownOption(countryBtn, [p.country]);
      if (r.status === "filled") {
        filled++;
        await sleep(600);
      }
    }

    // 2. "Have you ever / previously worked for [Company]?" -> always No
    if (!abortRun) {
      setStatus("Answering previous-employee question...");
      const prevWorkerRes = await selectRadioOption({
        automationIds: ["previousWorker", "candidateIsPreviousWorker", "previouslyWorked"],
        labelRegex:
          /have you (ever |previously |prior )?(worked|been employed)|worked for .* as an employee|former .*employee|previously employed|prior employment|current or former/i,
        targetText: "No"
      });
      if (prevWorkerRes.status === "filled") filled++;
    }

    // 2b. Legal Name Prefix ("Mr." / "Mr") if present on this tenant
    if (!abortRun) {
      const prefixBtn = findDropdownButton({
        automationIds: ["legalNameSection_prefix", "formField-legalName--prefix", "namePrefix"],
        labelRegex: /^(prefix|title|salutation)$/i
      });
      if (prefixBtn) {
        const prefixChain = [p.prefix, "Mr.", "Mr", "Mister"].filter(Boolean);
        const r = await selectDropdownOption(prefixBtn, prefixChain);
        if (r.status === "filled" || r.status === "already_filled") filled++;
      }
    }

    // 3. How Did You Hear About Us? (strict priority: LinkedIn -> Indeed -> Job Fest -> Other)
    if (!abortRun) {
      const hearChain = profile.howDidYouHearChain?.length
        ? profile.howDidYouHearChain
        : ["LinkedIn", "Indeed", "Job Fest", "Job Fair", "Other", "Others"];

      setStatus("Selecting How Did You Hear About Us...");
      const sourceInput =
        findInputByAutomationIds(["sourcePrompt", "sourceDropdown"]) ||
        findInputByLabel(/how did you hear about us/i);

      if (sourceInput) {
        const r = await fillSearchablePrompt(sourceInput, hearChain, {
          allowPlainFallback: false,
          multiSelect: false,
          cascadeCategories: [
            "Job Board/Website",
            "Job Board",
            "Job Website",
            "Job Site",
            "Social Media",
            "Online",
            "External",
            "Other"
          ]
        });
        if (r.status.startsWith("filled") || r.status === "already_filled") filled++;
      } else {
        const sourceBtn = findDropdownButton({
          automationIds: ["sourceDropdown"],
          labelRegex: /how did you hear about us/i
        });
        if (sourceBtn) {
          const r = await selectDropdownOption(sourceBtn, hearChain);
          if (r.status === "filled" || r.status === "already_filled") filled++;
        }
      }
    }

    // 4. Name, City, Postal Code, Phone
    setStatus("Filling personal & address fields...");
    const textTasks = [
      {
        automationIds: ["legalNameSection_firstName", "formField-legalName--firstName"],
        labelRegex: /^(given name|first name)/i,
        value: p.givenName
      },
      {
        automationIds: ["legalNameSection_middleName", "formField-legalName--middleName"],
        labelRegex: /^middle name/i,
        value: p.middleName
      },
      {
        automationIds: ["legalNameSection_lastName", "formField-legalName--lastName"],
        labelRegex: /^(family name|last name)/i,
        value: p.familyName
      },
      {
        automationIds: ["addressSection_city", "formField-address--city"],
        labelRegex: /^city/i,
        value: p.city
      },
      {
        automationIds: ["addressSection_postalCode", "formField-address--postalCode"],
        labelRegex: /^(postal code|zip)/i,
        value: p.postalCode
      },
      {
        automationIds: ["phone-number", "formField-phoneNumber"],
        labelRegex: /^phone number/i,
        value: p.phoneNumber
      }
    ];

    for (const t of textTasks) {
      if (abortRun) break;
      if (fillField(t).status === "filled") filled++;
      await sleep(70);
    }

    // 5. Adaptive Address (splits on commas into 1, 2, or 3 boxes)
    if (!abortRun) {
      filled += await fillAdaptiveAddress(p);
    }

    // 6. State (handles diacritics like Mahārāshtra) & Phone Device Type
    setStatus("Selecting State & Phone Type...");
    const stateBtn = findDropdownButton({
      automationIds: ["addressSection_countryRegion", "addressSection_region"],
      labelRegex: /^(state|province|territory|region)$/i
    });
    if (stateBtn && p.state && !abortRun) {
      const r = await selectDropdownOption(stateBtn, [p.state]);
      if (r.status === "filled" || r.status === "already_filled") filled++;
    }

    const phoneTypeBtn = findDropdownButton({
      automationIds: ["phone-device-type"],
      labelRegex: /^phone device type/i
    });
    if (phoneTypeBtn && p.phoneDeviceType && !abortRun) {
      const r = await selectDropdownOption(phoneTypeBtn, [p.phoneDeviceType, "Mobile", "Cell"]);
      if (r.status === "filled" || r.status === "already_filled") filled++;
    }

    return `My Information: filled ${filled} fields (orange = needs manual pick).`;
  }

  // ---------------------- MY EXPERIENCE ----------------------

  function getWorkBlocks(section) {
    if (!section) return [];
    const exact = [...section.querySelectorAll('[data-automation-id^="workExperience-"]')].filter(
      (el) => /^workExperience-\d+$/i.test(el.getAttribute("data-automation-id") || "")
    );
    if (exact.length) return exact;

    const blocks = [];
    for (const input of findAllInputsByLabel(/^job title/i, section)) {
      let node = input.parentElement;
      while (node && node !== section) {
        if (findAllInputsByLabel(/^company/i, node).length > 0 && node.querySelector("textarea")) {
          if (!blocks.includes(node)) blocks.push(node);
          break;
        }
        node = node.parentElement;
      }
    }
    return blocks;
  }

  async function fillWorkExperience(profile, setStatus) {
    const entries = profile.workExperience || [];
    if (!entries.length) return 0;

    const section = findSection(
      ["workExperienceSection"],
      /^work experience$/i,
      /^(education|certifications|languages|skills|resume|websites)$/i
    );
    if (!section) return 0;

    setStatus("Filling Work Experience...");
    const blocks = await ensureSectionBlocks(section, getWorkBlocks, entries.length);
    let filledCount = 0;

    for (let i = 0; i < Math.min(entries.length, blocks.length); i++) {
      if (abortRun) break;
      const exp = entries[i];
      const root = blocks[i];

      fillField({ automationIds: ["jobTitle"], labelRegex: /^job title/i, value: exp.jobTitle, root });
      fillField({ automationIds: ["company"], labelRegex: /^company/i, value: exp.company, root });
      fillField({ automationIds: ["location"], labelRegex: /^location/i, value: exp.location, root });
      fillField({
        automationIds: ["description", "roleDescription"],
        labelRegex: /^role description/i,
        value: exp.roleDescription,
        root
      });

      const currentCb = root.querySelector(
        'input[type="checkbox"][data-automation-id*="currentlyWorkHere"], input[type="checkbox"]'
      );
      if (exp.currentlyWorkHere && currentCb && !currentCb.checked) {
        currentCb.click();
        await sleep(150);
      }

      const startDateWrap =
        root.querySelector('[data-automation-id="formField-startDate"]') ||
        root.querySelectorAll('[data-automation-id*="date"]')[0];
      if (startDateWrap && exp.fromMonth && exp.fromYear) {
        await fillSegmentedDate(startDateWrap, { month: exp.fromMonth, year: exp.fromYear });
      }

      if (!exp.currentlyWorkHere && exp.toMonth && exp.toYear) {
        const endDateWrap =
          root.querySelector('[data-automation-id="formField-endDate"]') ||
          root.querySelectorAll('[data-automation-id*="date"]')[1];
        if (endDateWrap) {
          await fillSegmentedDate(endDateWrap, { month: exp.toMonth, year: exp.toYear });
        }
      }

      filledCount++;
      await sleep(150);
    }

    return filledCount;
  }

  function getEducationBlocks(section) {
    if (!section) return [];
    const exact = [...section.querySelectorAll('[data-automation-id^="education-"]')].filter((el) =>
      /^education-\d+$/i.test(el.getAttribute("data-automation-id") || "")
    );
    if (exact.length) return exact;

    const blocks = [];
    for (const input of findAllInputsByLabel(/^school or university/i, section)) {
      let node = input.parentElement;
      while (node && node !== section) {
        const hasDegree = findAllControlsByLabel(/^degree$/i, "button, select, input", node).length > 0;
        if (hasDegree) {
          if (!blocks.includes(node)) blocks.push(node);
          break;
        }
        node = node.parentElement;
      }
    }
    return blocks;
  }

  async function fillEducation(profile, setStatus) {
    const entries = profile.education || [];
    if (!entries.length) return 0;

    const section = findSection(
      ["educationSection"],
      /^education$/i,
      /^(work experience|certifications|languages|skills|resume|websites)$/i
    );
    if (!section) return 0;

    setStatus("Filling Education...");
    const blocks = await ensureSectionBlocks(section, getEducationBlocks, entries.length);
    let filledCount = 0;

    for (let i = 0; i < Math.min(entries.length, blocks.length); i++) {
      if (abortRun) break;
      const edu = entries[i];
      const root = blocks[i];

      // 1. School or University — locks in immediately on first valid match
      const schoolInput =
        findInputByAutomationIds(["school", "formField-schoolItem"], root) ||
        findInputByLabel(/^school or university/i, root);
      if (schoolInput && edu.schoolFallbacks?.length) {
        await fillSearchablePrompt(schoolInput, edu.schoolFallbacks, {
          allowPlainFallback: true,
          multiSelect: false
        });
      }

      // 2. Degree dropdown
      const degreeBtn = findDropdownButton({
        automationIds: ["degree", "formField-degree"],
        labelRegex: /^degree$/i,
        root
      });
      if (degreeBtn && edu.degreeFallbacks?.length) {
        const degreeChain = [...edu.degreeFallbacks, "Bachelors", "Bachelor", "Undergraduate"];
        await selectDropdownOption(degreeBtn, degreeChain);
      }

      // 3. Field of Study — locks in immediately on first valid match
      const fosInput =
        findInputByAutomationIds(["fieldOfStudy", "formField-field-of-study"], root) ||
        findInputByLabel(/^field of study/i, root);
      if (fosInput && edu.fieldOfStudyFallbacks?.length) {
        await fillSearchablePrompt(fosInput, edu.fieldOfStudyFallbacks, {
          allowPlainFallback: true,
          multiSelect: false
        });
      }

      // 4. Overall Result (GPA)
      if (edu.gpa) {
        fillField({
          automationIds: ["gpa", "formField-gradeAverage"],
          labelRegex: /overall result|gpa/i,
          value: edu.gpa,
          root
        });
      }

      // 5. From / To Years
      const fromWrap = root.querySelector('[data-automation-id="formField-firstYearAttended"]');
      if (fromWrap && edu.fromYear) {
        await fillSegmentedDate(fromWrap, { year: edu.fromYear });
      }
      const toWrap = root.querySelector('[data-automation-id="formField-lastYearAttended"]');
      if (toWrap && edu.toYear) {
        await fillSegmentedDate(toWrap, { year: edu.toYear });
      }

      filledCount++;
      await sleep(180);
    }

    return filledCount;
  }

  function getLanguageBlocks(section) {
    if (!section) return [];
    const exact = [...section.querySelectorAll('[data-automation-id^="language-"]')].filter((el) =>
      /^language-\d+$/i.test(el.getAttribute("data-automation-id") || "")
    );
    if (exact.length) return exact;

    const blocks = [];
    const langButtons = findAllControlsByLabel(/^language$/i, 'button[aria-haspopup="listbox"]', section);
    for (const btn of langButtons) {
      let node = btn.parentElement;
      while (node && node !== section) {
        const hasFluentOrProficiency =
          Boolean(node.querySelector('input[type="checkbox"]')) ||
          node.querySelectorAll('button[aria-haspopup="listbox"]').length >= 2;
        if (hasFluentOrProficiency) {
          if (!blocks.includes(node)) blocks.push(node);
          break;
        }
        node = node.parentElement;
      }
    }
    return blocks;
  }

  async function fillLanguages(profile, setStatus) {
    const entries = profile.languages || [];
    if (!entries.length) return 0;

    const section = findSection(
      ["languageSection"],
      /^languages$/i,
      /^(work experience|education|certifications|skills|resume|websites)$/i
    );
    if (!section) return 0;

    setStatus("Filling Languages...");
    const blocks = await ensureSectionBlocks(section, getLanguageBlocks, entries.length);
    let filledCount = 0;

    for (let i = 0; i < Math.min(entries.length, blocks.length); i++) {
      if (abortRun) break;
      const lang = entries[i];
      const root = blocks[i];

      const langBtn = findDropdownButton({
        automationIds: ["language", "formField-language"],
        labelRegex: /^language$/i,
        root
      });
      if (langBtn) {
        await selectDropdownOption(langBtn, [lang.language]);
        await sleep(150);
      }

      const fluentCb = root.querySelector('input[type="checkbox"]');
      if (fluentCb) {
        if (lang.fluent && !fluentCb.checked) {
          fluentCb.click();
          await sleep(100);
        } else if (!lang.fluent && fluentCb.checked) {
          fluentCb.click();
          await sleep(100);
        }
      }

      const allDropBtns = [...root.querySelectorAll('button[aria-haspopup="listbox"]')].filter(
        (b) => b !== langBtn
      );
      const level = lang.proficiencyLevel || (lang.fluent ? "fluent" : "intermediate");
      const profChain =
        lang.proficiencyFallbacks?.length
          ? lang.proficiencyFallbacks
          : level === "intermediate"
            ? ["3 - Intermediate", "2 - Intermediate", "Intermediate", "Working", "Conversational"]
            : ["Fluent", "Native", "Bilingual", "Full Professional", "Advanced", "High"];

      for (const btn of allDropBtns) {
        if (abortRun) break;
        await selectDropdownOption(btn, profChain, { scaleTarget: level });
        await sleep(120);
      }

      filledCount++;
      await sleep(150);
    }

    return filledCount;
  }

  async function fillSkills(profile, setStatus) {
    const skills = profile.skills || [];
    if (!skills.length) return 0;

    const section = findSection(
      ["skillsSection"],
      /^skills$/i,
      /^(work experience|education|certifications|languages|resume|websites)$/i
    );
    if (!section) return 0;

    const skillInput =
      findInputByAutomationIds(["searchBox"], section) ||
      findInputByLabel(/type to add skills|skills/i, section) ||
      section.querySelector("input");
    if (!skillInput) return 0;

    const getExistingSkillTexts = () =>
      getSelectedChips(section).map((el) => normalizeText(el.textContent));

    let addedCount = 0;
    for (let i = 0; i < skills.length; i++) {
      if (abortRun) break;
      const skill = skills[i];
      const normSkill = normalizeText(skill);
      if (getExistingSkillTexts().some((s) => s === normSkill || s.includes(normSkill))) {
        continue;
      }

      setStatus(`Adding skill ${i + 1}/${skills.length}: ${skill}...`);
      const res = await fillSearchablePrompt(skillInput, [skill], {
        allowPlainFallback: false,
        multiSelect: true
      });
      if (res.status === "filled_prompt") addedCount++;
      await sleep(220);
    }

    return addedCount;
  }

  async function fillMyExperience(profile, setStatus) {
    const workCount = await fillWorkExperience(profile, setStatus);
    if (abortRun) return "Stopped by user.";

    const eduCount = await fillEducation(profile, setStatus);
    if (abortRun) return "Stopped by user.";

    const langCount = await fillLanguages(profile, setStatus);
    if (abortRun) return "Stopped by user.";

    const skillCount = await fillSkills(profile, setStatus);
    if (abortRun) return "Stopped by user.";

    const linkedin = profile.personal?.linkedinUrl;
    if (linkedin && !linkedin.includes("YOUR-HANDLE")) {
      fillField({
        automationIds: ["linkedinQuestion"],
        labelRegex: /linkedin/i,
        value: linkedin
      });
    }

    return `Done — Work: ${workCount}, Edu: ${eduCount}, Lang: ${langCount}, Skills: +${skillCount}. Orange = review manually.`;
  }

  function dumpAutomationIdsToConsole() {
    const items = [...document.querySelectorAll("[data-automation-id]")].map((el) => ({
      tag: el.tagName,
      automationId: el.getAttribute("data-automation-id"),
      type: el.getAttribute("type") || "",
      label: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40) || ""
    }));
    console.table(items);
    return `Logged ${items.length} data-automation-id elements to DevTools Console.`;
  }

  async function mountWidget() {
    const host = document.createElement("div");
    host.id = "wd-autofill-host";
    Object.assign(host.style, {
      position: "fixed",
      bottom: "76px",
      right: "20px",
      zIndex: "2147483647"
    });
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        .card {
          width: 280px;
          background: #0f172a;
          color: #f8fafc;
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 13px;
          border-radius: 12px;
          padding: 12px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
          border: 1px solid #334155;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          font-weight: 600;
        }
        .badge {
          font-size: 10px;
          background: #1e293b;
          color: #38bdf8;
          padding: 2px 6px;
          border-radius: 6px;
        }
        .row {
          display: flex;
          gap: 6px;
          margin-top: 6px;
        }
        select, button {
          width: 100%;
          box-sizing: border-box;
          margin-top: 6px;
          padding: 8px;
          border-radius: 8px;
          border: 1px solid #334155;
          font-size: 12px;
        }
        .row button { margin-top: 0; }
        select { background: #1e293b; color: #f8fafc; }
        button.primary { background: #2563eb; color: #fff; border: none; font-weight: 600; cursor: pointer; }
        button.primary:hover { background: #1d4ed8; }
        button.danger { background: #dc2626; color: #fff; border: none; font-weight: 600; cursor: pointer; width: 70px; flex-shrink: 0; }
        button.secondary { background: #1e293b; color: #cbd5e1; cursor: pointer; }
        .status { margin-top: 8px; font-size: 11px; color: #94a3b8; line-height: 1.4; }
      </style>
      <div class="card">
        <div class="header">
          <span>Workday Helper v2.4</span>
          <span class="badge" id="step-badge">Scanning...</span>
        </div>
        <select id="profile-select"></select>
        <div class="row">
          <button class="primary" id="fill-btn">Fill Current Page</button>
          <button class="danger" id="stop-btn" style="display:none;">Stop</button>
        </div>
        <button class="secondary" id="debug-btn">Log Page Selectors (Console)</button>
        <div class="status" id="status">Ready.</div>
      </div>
    `;

    const selectEl = shadow.getElementById("profile-select");
    const stepBadge = shadow.getElementById("step-badge");
    const statusEl = shadow.getElementById("status");
    const fillBtn = shadow.getElementById("fill-btn");
    const stopBtn = shadow.getElementById("stop-btn");
    const debugBtn = shadow.getElementById("debug-btn");

    const setStatus = (msg) => {
      statusEl.textContent = msg;
    };

    const listRes = await safeSendMessage({ type: "LIST_PROFILES" });
    if (listRes?.ok) {
      const { activeProfileId, profiles } = listRes.data;
      for (const p of profiles) {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.label;
        if (p.id === activeProfileId) opt.selected = true;
        selectEl.appendChild(opt);
      }
    }

    const refreshStep = () => {
      stepBadge.textContent = detectWorkdayStep();
    };
    refreshStep();
    setInterval(refreshStep, 1500);

    selectEl.addEventListener("change", async () => {
      await safeSendMessage({
        type: "SET_ACTIVE_PROFILE",
        profileId: selectEl.value
      });
      setStatus(`Switched profile to ${selectEl.selectedOptions[0].textContent}.`);
    });

    stopBtn.addEventListener("click", () => {
      abortRun = true;
      setStatus("Stopping...");
    });

    fillBtn.addEventListener("click", async () => {
      const step = detectWorkdayStep();
      stepBadge.textContent = step;

      if (step === "ACCOUNT_WALL") {
        setStatus("Sign in / create account manually—filler resumes after login.");
        return;
      }

      const profRes = await safeSendMessage({
        type: "GET_PROFILE",
        profileId: selectEl.value
      });
      if (!profRes?.ok) {
        setStatus(`Error: ${profRes?.error}`);
        return;
      }

      abortRun = false;
      fillBtn.disabled = true;
      stopBtn.style.display = "block";

      try {
        if (step === "MY_INFORMATION") {
          setStatus(await fillMyInformation(profRes.data, setStatus));
        } else if (step === "MY_EXPERIENCE") {
          setStatus(await fillMyExperience(profRes.data, setStatus));
        } else {
          setStatus(`Step "${step}" handler comes in Phase 3.`);
        }
      } catch (err) {
        setStatus(`Error: ${err.message}`);
        console.error("[Workday Helper]", err);
      } finally {
        fillBtn.disabled = false;
        stopBtn.style.display = "none";
      }
    });

    debugBtn.addEventListener("click", () => {
      setStatus(dumpAutomationIdsToConsole());
    });
  }

  mountWidget();
})();