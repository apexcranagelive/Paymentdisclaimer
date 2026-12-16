/* ==========================================================================
   APEX Disclaimer Workbench (12 Clauses, Search, Expand/Collapse, Copy, Print, TXT)
   ========================================================================== */

(function () {
  "use strict";

  let openSet = new Set(["nature-of-service", "no-official-affiliation", "no-unban-guarantee"]);
  let currentSections = [];
  let searchQuery = "";

  function renderSections(dict) {
    const container = document.getElementById("disclaimer-sections");
    if (!container || !dict || !dict.disclaimer || !Array.isArray(dict.disclaimer.sections)) {
      return;
    }

    currentSections = dict.disclaimer.sections;
    container.innerHTML = "";

    const query = searchQuery.trim().toLowerCase();
    let visibleCount = 0;

    for (let i = 0; i < currentSections.length; i += 1) {
      const sec = currentSections[i];
      const haystack = (sec.number + " " + sec.title + " " + sec.paragraphs.join(" ")).toLowerCase();
      const matches = !query || haystack.indexOf(query) !== -1;

      if (matches) {
        visibleCount += 1;
      }

      const isOpen = query ? matches : openSet.has(sec.id);

      const card = document.createElement("article");
      card.className = "clause-card" + (isOpen ? " is-open" : "") + (!matches ? " is-hidden" : "");
      card.id = sec.id;

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "clause-trigger";
      trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      trigger.setAttribute("aria-controls", "panel-" + sec.id);

      const headingWrap = document.createElement("span");
      headingWrap.className = "clause-heading-wrap";

      const numSpan = document.createElement("span");
      numSpan.className = "clause-num";
      numSpan.textContent = sec.number;

      const titleSpan = document.createElement("span");
      titleSpan.className = "clause-title";
      titleSpan.textContent = sec.title;

      headingWrap.appendChild(numSpan);
      headingWrap.appendChild(titleSpan);

      const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      chevron.setAttribute("width", "18");
      chevron.setAttribute("height", "18");
      chevron.setAttribute("viewBox", "0 0 24 24");
      chevron.setAttribute("fill", "none");
      chevron.setAttribute("stroke", "currentColor");
      chevron.setAttribute("stroke-width", "2");
      chevron.setAttribute("aria-hidden", "true");
      chevron.classList.add("clause-chevron");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "m6 9 6 6 6-6");
      chevron.appendChild(path);

      trigger.appendChild(headingWrap);
      trigger.appendChild(chevron);

      trigger.addEventListener("click", function () {
        const nowOpen = card.classList.toggle("is-open");
        trigger.setAttribute("aria-expanded", nowOpen ? "true" : "false");
        if (nowOpen) {
          openSet.add(sec.id);
        } else {
          openSet.delete(sec.id);
        }
      });

      const panel = document.createElement("div");
      panel.className = "clause-panel";
      panel.id = "panel-" + sec.id;

      const body = document.createElement("div");
      body.className = "clause-body";

      for (let p = 0; p < sec.paragraphs.length; p += 1) {
        const para = document.createElement("p");
        para.textContent = sec.paragraphs[p];
        body.appendChild(para);
      }

      panel.appendChild(body);
      card.appendChild(trigger);
      card.appendChild(panel);
      container.appendChild(card);
    }

    const countEl = document.getElementById("disclaimer-count");
    if (countEl && dict.disclaimer.showingCount) {
      countEl.textContent = dict.disclaimer.showingCount.replace("{count}", String(visibleCount));
    }

    const emptyEl = document.getElementById("disclaimer-empty");
    if (emptyEl) {
      emptyEl.hidden = visibleCount > 0;
    }
  }

  function buildPlainTextDocument() {
    const i18n = window.ApexI18n ? window.ApexI18n.getState() : null;
    const dict = i18n && i18n.dict;
    const cfg = window.ApexUI ? window.ApexUI.getConfig() : null;
    if (!dict || !dict.disclaimer) return "";

    const lines = [];
    lines.push("======================================================================");
    lines.push((dict.common && dict.common.portalTitle) || "APEX – OFFICIAL PAYMENT NOTICE & TERMS OF SERVICE");
    lines.push(((dict.common && dict.common.docVersionLabel) || "Document Version") + ": " + ((cfg && cfg.documentVersion) || "v2026.1"));
    lines.push(((dict.common && dict.common.lastUpdatedLabel) || "Last Updated") + ": " + ((cfg && cfg.lastUpdated) || "2026-12-15"));
    lines.push("======================================================================");
    lines.push("");

    const sections = dict.disclaimer.sections || [];
    for (let i = 0; i < sections.length; i += 1) {
      const s = sections[i];
      lines.push(s.number + ". " + s.title);
      lines.push("----------------------------------------------------------------------");
      for (let p = 0; p < s.paragraphs.length; p += 1) {
        lines.push(s.paragraphs[p]);
      }
      lines.push("");
    }

    lines.push("----------------------------------------------------------------------");
    lines.push((dict.footer && dict.footer.affiliation) || "APEX is an independent service and is not affiliated with Garena or Free Fire.");
    lines.push((dict.footer && dict.footer.copyright) || "Copyright © 2026–2027 APEX. All rights reserved.");
    return lines.join("\n");
  }

  function setupControls() {
    const searchInput = document.getElementById("disclaimer-search");
    const resetBtn = document.getElementById("disclaimer-reset-search");
    const expandAllBtn = document.getElementById("btn-expand-all");
    const collapseAllBtn = document.getElementById("btn-collapse-all");
    const copyBtn = document.getElementById("btn-copy-policy");
    const printBtn = document.getElementById("btn-print-policy");
    const downloadBtn = document.getElementById("btn-download-txt");
    const ackCheckbox = document.getElementById("ack-checkbox");
    const ackConfirmed = document.getElementById("ack-confirmed");

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        searchQuery = searchInput.value;
        const st = window.ApexI18n && window.ApexI18n.getState();
        if (st && st.dict) {
          renderSections(st.dict);
        }
      });
    }

    if (resetBtn && searchInput) {
      resetBtn.addEventListener("click", function () {
        searchQuery = "";
        searchInput.value = "";
        const st = window.ApexI18n && window.ApexI18n.getState();
        if (st && st.dict) {
          renderSections(st.dict);
        }
        searchInput.focus();
      });
    }

    if (expandAllBtn) {
      expandAllBtn.addEventListener("click", function () {
        for (let i = 0; i < currentSections.length; i += 1) {
          openSet.add(currentSections[i].id);
        }
        const st = window.ApexI18n && window.ApexI18n.getState();
        if (st && st.dict) renderSections(st.dict);
      });
    }

    if (collapseAllBtn) {
      collapseAllBtn.addEventListener("click", function () {
        openSet.clear();
        const st = window.ApexI18n && window.ApexI18n.getState();
        if (st && st.dict) renderSections(st.dict);
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async function () {
        const text = buildPlainTextDocument();
        if (!text) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          if (window.ApexUI) {
            window.ApexUI.showToast(window.ApexI18n.t("common.copiedMsg") || "Copied.");
          }
        } catch (_e) {
          // Clipboard rejected
        }
      });
    }

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        for (let i = 0; i < currentSections.length; i += 1) {
          openSet.add(currentSections[i].id);
        }
        const st = window.ApexI18n && window.ApexI18n.getState();
        if (st && st.dict) renderSections(st.dict);
        window.print();
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        const text = buildPlainTextDocument();
        if (!text) return;
        const st = window.ApexI18n && window.ApexI18n.getState();
        const lang = (st && st.lang) || "en";
        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "APEX-Disclaimer-2026-2027-" + lang + ".txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if (window.ApexUI) {
          window.ApexUI.showToast(window.ApexI18n.t("common.downloadedMsg") || "Downloaded TXT.");
        }
      });
    }

    if (ackCheckbox && ackConfirmed) {
      ackCheckbox.addEventListener("change", function () {
        if (ackCheckbox.checked) {
          ackConfirmed.classList.add("is-visible");
        } else {
          ackConfirmed.classList.remove("is-visible");
        }
      });
    }
  }

  window.addEventListener("apex:language-changed", function (e) {
    if (e.detail && e.detail.dict) {
      renderSections(e.detail.dict);
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    setupControls();
    const st = window.ApexI18n && window.ApexI18n.getState();
    if (st && st.dict) {
      renderSections(st.dict);
    }
  });
})();
