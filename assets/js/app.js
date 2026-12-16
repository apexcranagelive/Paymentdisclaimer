/* ==========================================================================
   APEX Core Portal Engine (Theme, Loader, Particles, Scroll, Config, Pages)
   ========================================================================== */

(function () {
  "use strict";

  const THEME_KEY = "apex_theme";
  let portalConfig = null;
  let toastTimer = null;

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
    } catch (_e) {
      // Ignore storage error
    }
    return "dark";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_e) {
      // Ignore storage error
    }

    const sunIcon = document.getElementById("theme-icon-sun");
    const moonIcon = document.getElementById("theme-icon-moon");
    const btn = document.getElementById("theme-toggle-btn");

    if (sunIcon && moonIcon) {
      if (theme === "dark") {
        sunIcon.style.display = "block";
        moonIcon.style.display = "none";
      } else {
        sunIcon.style.display = "none";
        moonIcon.style.display = "block";
      }
    }

    if (btn && window.ApexI18n) {
      const key = theme === "dark" ? "nav.themeLight" : "nav.themeDark";
      const label = window.ApexI18n.t(key);
      if (label) {
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
      }
    }
  }

  function setupThemeToggle() {
    const initial = getSavedTheme();
    applyTheme(initial);

    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme") || "dark";
        applyTheme(current === "dark" ? "light" : "dark");
      });
    }
  }

  function setupMobileDrawer() {
    const btn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", function () {
      const isOpen = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    const links = drawer.querySelectorAll("a");
    for (let i = 0; i < links.length; i += 1) {
      links[i].addEventListener("click", function () {
        drawer.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    }
  }

  function setupScrollProgressAndTop() {
    const progressBar = document.getElementById("scroll-progress-bar");
    const topBtn = document.getElementById("back-to-top");

    function updateScroll() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (progressBar) {
        progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }
      if (topBtn) {
        if (window.scrollY > 320) {
          topBtn.classList.add("is-visible");
        } else {
          topBtn.classList.remove("is-visible");
        }
      }
    }

    window.addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();

    if (topBtn) {
      topBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function setupParticles() {
    const canvas = document.getElementById("apex-particles");
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    let animId = 0;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = Math.min(42, Math.max(16, Math.floor(width / 36)));
      particles = [];
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.6 + 0.7,
          hue: i % 3 === 0 ? "rgba(249, 115, 22, 0.42)" : "rgba(220, 38, 38, 0.36)"
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.hue;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    animId = window.requestAnimationFrame(tick);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && animId) {
        window.cancelAnimationFrame(animId);
        animId = 0;
      } else if (!document.hidden && !animId) {
        animId = window.requestAnimationFrame(tick);
      }
    });
  }

  function showToast(message) {
    const toast = document.getElementById("apex-toast");
    if (!toast || !message) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  function hideLoader() {
    const loader = document.getElementById("apex-loader");
    if (loader) {
      loader.classList.add("is-hidden");
    }
  }

  function isSafeHref(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    return /^https:\/\//i.test(trimmed) || /^http:\/\//i.test(trimmed);
  }

  async function loadConfig() {
    try {
      const res = await fetch("./config.json", { cache: "no-cache" });
      if (res.ok) {
        portalConfig = await res.json();
      }
    } catch (_e) {
      portalConfig = null;
    }
    if (!portalConfig) {
      portalConfig = {
        brand: "APEX",
        documentVersion: "v2026.1",
        lastUpdated: "2026-12-15",
        effectivePeriod: "2026–2027",
        payment: { configured: false },
        contact: { telegramUrl: "", whatsappUrl: "", supportEmail: "", supportHours: "" }
      };
    }

    const versionNodes = document.querySelectorAll('[data-config="documentVersion"]');
    for (let i = 0; i < versionNodes.length; i += 1) {
      versionNodes[i].textContent = portalConfig.documentVersion || "v2026.1";
    }
    const updatedNodes = document.querySelectorAll('[data-config="lastUpdated"]');
    for (let i = 0; i < updatedNodes.length; i += 1) {
      updatedNodes[i].textContent = portalConfig.lastUpdated || "2026-12-15";
    }
  }

  function renderPaymentPage(dict) {
    const listEl = document.getElementById("payment-checklist");
    if (listEl && dict.payment && Array.isArray(dict.payment.items)) {
      listEl.innerHTML = "";
      for (let i = 0; i < dict.payment.items.length; i += 1) {
        const item = dict.payment.items[i];
        const li = document.createElement("li");
        li.className = "check-item";

        const idx = document.createElement("span");
        idx.className = "check-index";
        idx.textContent = (i + 1 < 10 ? "0" : "") + (i + 1);

        const body = document.createElement("div");
        const title = document.createElement("h3");
        title.className = "check-title";
        title.textContent = item.title;

        const desc = document.createElement("p");
        desc.className = "check-desc";
        desc.textContent = item.desc;

        body.appendChild(title);
        body.appendChild(desc);
        li.appendChild(idx);
        li.appendChild(body);
        listEl.appendChild(li);
      }
    }

    const infoEl = document.getElementById("payment-info-container");
    if (infoEl && dict.payment) {
      infoEl.innerHTML = "";
      const payCfg = (portalConfig && portalConfig.payment) || {};
      const hasDetails = Boolean(payCfg.configured && (payCfg.recipientName || payCfg.paymentMethod || payCfg.instructions));

      if (!hasDetails) {
        const box = document.createElement("div");
        box.className = "unconfigured-box";

        const textWrap = document.createElement("div");
        const msg = document.createElement("p");
        msg.className = "notice-banner-title";
        msg.textContent = dict.payment.unavailableMsg;

        const note = document.createElement("p");
        note.className = "notice-banner-body";
        note.textContent = dict.payment.noFakeNotice;

        textWrap.appendChild(msg);
        textWrap.appendChild(note);
        box.appendChild(textWrap);
        infoEl.appendChild(box);
      } else {
        const grid = document.createElement("div");
        grid.className = "configured-grid";
        const pairs = [
          [dict.payment.configuredRecipient, payCfg.recipientName],
          [dict.payment.configuredMethod, payCfg.paymentMethod],
          [dict.payment.configuredInstructions, payCfg.instructions],
          [dict.payment.configuredReceipt, payCfg.receiptGuidance]
        ];
        for (let i = 0; i < pairs.length; i += 1) {
          if (!pairs[i][1]) continue;
          const card = document.createElement("div");
          card.className = "channel-card";
          const lbl = document.createElement("span");
          lbl.className = "channel-label";
          lbl.textContent = pairs[i][0];
          const val = document.createElement("span");
          val.className = "channel-value";
          val.textContent = pairs[i][1];
          card.appendChild(lbl);
          card.appendChild(val);
          grid.appendChild(card);
        }
        infoEl.appendChild(grid);
      }
    }
  }

  function renderRefundPage(dict) {
    const listEl = document.getElementById("refund-sections");
    if (!listEl || !dict.refund || !Array.isArray(dict.refund.sections)) return;

    listEl.innerHTML = "";
    for (let i = 0; i < dict.refund.sections.length; i += 1) {
      const sec = dict.refund.sections[i];
      const card = document.createElement("article");
      card.className = "glass-card";

      const meta = document.createElement("div");
      meta.className = "meta-line";
      const num = document.createElement("span");
      num.className = "mono-meta section-kicker";
      num.textContent = sec.number;
      meta.appendChild(num);

      const title = document.createElement("h2");
      title.className = "card-title";
      title.style.marginTop = "8px";
      title.textContent = sec.title;

      const body = document.createElement("p");
      body.className = "card-body";
      body.style.marginBottom = "0";
      body.textContent = sec.body;

      card.appendChild(meta);
      card.appendChild(title);
      card.appendChild(body);
      listEl.appendChild(card);
    }
  }

  function renderSafetyPage(dict) {
    const gridEl = document.getElementById("safety-cards-grid");
    if (!gridEl || !dict.safety || !Array.isArray(dict.safety.cards)) return;

    gridEl.innerHTML = "";
    for (let i = 0; i < dict.safety.cards.length; i += 1) {
      const item = dict.safety.cards[i];
      const card = document.createElement("article");
      card.className = "safety-card";

      const head = document.createElement("div");
      head.className = "safety-card-head";
      head.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>';

      const title = document.createElement("h2");
      title.className = "safety-card-title";
      title.textContent = item.title;
      head.appendChild(title);

      const text = document.createElement("p");
      text.className = "safety-card-text";
      text.textContent = item.body;

      card.appendChild(head);
      card.appendChild(text);
      gridEl.appendChild(card);
    }
  }

  function renderContactPage(dict) {
    const channelsEl = document.getElementById("contact-channels-container");
    if (channelsEl && dict.contact) {
      channelsEl.innerHTML = "";
      const c = (portalConfig && portalConfig.contact) || {};
      const hasTelegram = isSafeHref(c.telegramUrl);
      const hasWhatsapp = isSafeHref(c.whatsappUrl);
      const hasEmail = Boolean(c.supportEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.supportEmail.trim()));

      if (!hasTelegram && !hasWhatsapp && !hasEmail) {
        const box = document.createElement("div");
        box.className = "unconfigured-box";

        const wrap = document.createElement("div");
        const title = document.createElement("p");
        title.className = "notice-banner-title";
        title.textContent = dict.contact.unconfiguredMsg;

        const note = document.createElement("p");
        note.className = "notice-banner-body";
        note.textContent = dict.contact.unconfiguredNote;

        wrap.appendChild(title);
        wrap.appendChild(note);
        box.appendChild(wrap);
        channelsEl.appendChild(box);
      } else {
        const grid = document.createElement("div");
        grid.className = "configured-grid";

        const items = [
          { label: dict.contact.telegramLabel, value: hasTelegram ? c.telegramUrl.trim() : dict.contact.notSet, href: hasTelegram ? c.telegramUrl.trim() : "" },
          { label: dict.contact.whatsappLabel, value: hasWhatsapp ? c.whatsappUrl.trim() : dict.contact.notSet, href: hasWhatsapp ? c.whatsappUrl.trim() : "" },
          { label: dict.contact.emailLabel, value: hasEmail ? c.supportEmail.trim() : dict.contact.notSet, href: hasEmail ? "mailto:" + c.supportEmail.trim() : "" }
        ];

        if (c.supportHours && c.supportHours.trim()) {
          items.push({ label: dict.contact.hoursLabel, value: c.supportHours.trim(), href: "" });
        }

        for (let i = 0; i < items.length; i += 1) {
          const item = items[i];
          const card = document.createElement("div");
          card.className = "channel-card";

          const lbl = document.createElement("span");
          lbl.className = "channel-label";
          lbl.textContent = item.label;
          card.appendChild(lbl);

          if (item.href) {
            const link = document.createElement("a");
            link.className = "card-link";
            link.href = item.href;
            if (item.href.indexOf("http") === 0) {
              link.target = "_blank";
              link.rel = "noopener noreferrer";
            }
            link.textContent = item.value;
            card.appendChild(link);
          } else {
            const val = document.createElement("span");
            val.className = "channel-value";
            val.textContent = item.value;
            card.appendChild(val);
          }

          grid.appendChild(card);
        }

        channelsEl.appendChild(grid);
      }
    }

    const stepsEl = document.getElementById("complaint-steps-list");
    if (stepsEl && dict.contact && Array.isArray(dict.contact.complaintSteps)) {
      stepsEl.innerHTML = "";
      for (let i = 0; i < dict.contact.complaintSteps.length; i += 1) {
        const step = dict.contact.complaintSteps[i];
        const li = document.createElement("li");
        li.className = "check-item";

        const idx = document.createElement("span");
        idx.className = "check-index";
        idx.textContent = "0" + (i + 1);

        const body = document.createElement("div");
        const title = document.createElement("h3");
        title.className = "check-title";
        title.textContent = step.title;
        const desc = document.createElement("p");
        desc.className = "check-desc";
        desc.textContent = step.desc;

        body.appendChild(title);
        body.appendChild(desc);
        li.appendChild(idx);
        li.appendChild(body);
        stepsEl.appendChild(li);
      }
    }
  }

  function setupShareButtons() {
    const btns = document.querySelectorAll("[data-action='share-page']");
    for (let i = 0; i < btns.length; i += 1) {
      btns[i].addEventListener("click", async function () {
        const shareData = {
          title: document.title,
          url: window.location.href
        };
        try {
          if (navigator.share) {
            await navigator.share(shareData);
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(window.location.href);
            showToast(window.ApexI18n.t("common.sharedMsg") || "Page link copied.");
          }
        } catch (_e) {
          // User cancelled native share
        }
      });
    }
  }

  function renderPageSpecificContent(dict) {
    renderPaymentPage(dict);
    renderRefundPage(dict);
    renderSafetyPage(dict);
    renderContactPage(dict);
  }

  window.ApexUI = {
    showToast: showToast,
    getConfig: function () { return portalConfig; }
  };

  window.addEventListener("apex:language-changed", function (e) {
    if (e.detail && e.detail.dict) {
      renderPageSpecificContent(e.detail.dict);
    }
    applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
  });

  document.addEventListener("DOMContentLoaded", async function () {
    setupThemeToggle();
    setupMobileDrawer();
    setupScrollProgressAndTop();
    setupParticles();
    setupShareButtons();

    const safetyTimeout = window.setTimeout(hideLoader, 900);
    await loadConfig();
    if (window.ApexI18n) {
      await window.ApexI18n.init();
    }
    window.clearTimeout(safetyTimeout);
    hideLoader();
  });
})();
