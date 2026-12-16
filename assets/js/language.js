/* ==========================================================================
   APEX Multilingual & RTL Engine (28 Languages, LocalStorage, English Fallback)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "apex_lang";
  const DEFAULT_LANG = "en";

  const FALLBACK_LANGUAGES = [
    { code: "en", name: "English", nativeName: "English", dir: "ltr" },
    { code: "hi", name: "Hindi", nativeName: "हिन्दी", dir: "ltr" },
    { code: "bn", name: "Bengali", nativeName: "বাংলা", dir: "ltr" },
    { code: "ta", name: "Tamil", nativeName: "தமிழ்", dir: "ltr" },
    { code: "te", name: "Telugu", nativeName: "తెలుగు", dir: "ltr" },
    { code: "ml", name: "Malayalam", nativeName: "മലയാളം", dir: "ltr" },
    { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", dir: "ltr" },
    { code: "mr", name: "Marathi", nativeName: "मराठी", dir: "ltr" },
    { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", dir: "ltr" },
    { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", dir: "ltr" },
    { code: "ur", name: "Urdu", nativeName: "اردو", dir: "rtl" },
    { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", dir: "ltr" },
    { code: "as", name: "Assamese", nativeName: "অসমীয়া", dir: "ltr" },
    { code: "es", name: "Spanish", nativeName: "Español", dir: "ltr" },
    { code: "fr", name: "French", nativeName: "Français", dir: "ltr" },
    { code: "de", name: "German", nativeName: "Deutsch", dir: "ltr" },
    { code: "pt", name: "Portuguese", nativeName: "Português", dir: "ltr" },
    { code: "ru", name: "Russian", nativeName: "Русский", dir: "ltr" },
    { code: "ar", name: "Arabic", nativeName: "العربية", dir: "rtl" },
    { code: "zh", name: "Chinese", nativeName: "中文", dir: "ltr" },
    { code: "ja", name: "Japanese", nativeName: "日本語", dir: "ltr" },
    { code: "ko", name: "Korean", nativeName: "한국어", dir: "ltr" },
    { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr" },
    { code: "ne", name: "Nepali", nativeName: "नेपाली", dir: "ltr" },
    { code: "tr", name: "Turkish", nativeName: "Türkçe", dir: "ltr" },
    { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt", dir: "ltr" },
    { code: "th", name: "Thai", nativeName: "ไทย", dir: "ltr" },
    { code: "it", name: "Italian", nativeName: "Italiano", dir: "ltr" }
  ];

  const state = {
    languages: FALLBACK_LANGUAGES,
    currentLang: DEFAULT_LANG,
    enDict: null,
    currentDict: null,
    usedFallback: false,
    cache: {}
  };

  function getStoredLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && typeof saved === "string") {
        return saved.trim().toLowerCase();
      }
    } catch (_e) {
      // Ignore storage access restrictions
    }
    return DEFAULT_LANG;
  }

  function saveLanguage(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (_e) {
      // Ignore storage access restrictions
    }
  }

  function resolveKey(obj, path) {
    if (!obj || !path) return undefined;
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length; i += 1) {
      if (cur === null || cur === undefined || typeof cur !== "object") {
        return undefined;
      }
      cur = cur[parts[i]];
    }
    return cur;
  }

  function deepMergeWithFallback(fallbackObj, targetObj) {
    let fallbackTriggered = false;

    function merge(base, override) {
      if (Array.isArray(base)) {
        if (Array.isArray(override) && override.length === base.length) {
          return override.map(function (item, idx) {
            return merge(base[idx], item);
          });
        }
        fallbackTriggered = true;
        return base;
      }
      if (base && typeof base === "object") {
        const result = {};
        const keys = Object.keys(base);
        for (let i = 0; i < keys.length; i += 1) {
          const k = keys[i];
          if (override && Object.prototype.hasOwnProperty.call(override, k) && override[k] !== undefined && override[k] !== "") {
            result[k] = merge(base[k], override[k]);
          } else {
            fallbackTriggered = true;
            result[k] = base[k];
          }
        }
        return result;
      }
      if (override !== undefined && override !== null && override !== "") {
        return override;
      }
      fallbackTriggered = true;
      return base;
    }

    const merged = merge(fallbackObj, targetObj || {});
    return { merged: merged, fallbackTriggered: fallbackTriggered };
  }

  async function fetchJson(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) {
      throw new Error("Failed to load " + path + " (" + res.status + ")");
    }
    return res.json();
  }

  async function loadLanguageManifest() {
    try {
      const list = await fetchJson("./translations/languages.json");
      if (Array.isArray(list) && list.length > 0) {
        state.languages = list;
      }
    } catch (_e) {
      state.languages = FALLBACK_LANGUAGES;
    }
  }

  async function loadDictionary(code) {
    if (!state.enDict) {
      state.enDict = await fetchJson("./translations/en.json");
      state.cache.en = state.enDict;
    }

    if (code === "en") {
      return { dict: state.enDict, usedFallback: false };
    }

    if (state.cache[code]) {
      return state.cache[code];
    }

    try {
      const raw = await fetchJson("./translations/" + encodeURIComponent(code) + ".json");
      const mergedResult = deepMergeWithFallback(state.enDict, raw);
      const entry = { dict: mergedResult.merged, usedFallback: mergedResult.fallbackTriggered };
      state.cache[code] = entry;
      return entry;
    } catch (_e) {
      return { dict: state.enDict, usedFallback: true };
    }
  }

  function applyDomTranslations(dict, langCode, usedFallback) {
    const langMeta = state.languages.find(function (l) { return l.code === langCode; }) || {
      code: langCode,
      dir: "ltr",
      nativeName: "English"
    };
    const dir = (dict.meta && dict.meta.dir) || langMeta.dir || "ltr";

    document.documentElement.setAttribute("lang", langCode);
    document.documentElement.setAttribute("dir", dir);

    // Update static text nodes
    const nodes = document.querySelectorAll("[data-i18n]");
    for (let i = 0; i < nodes.length; i += 1) {
      const el = nodes[i];
      const key = el.getAttribute("data-i18n");
      let val = resolveKey(dict, key);
      if (val === undefined) {
        val = resolveKey(state.enDict, key);
      }
      if (typeof val === "string") {
        el.textContent = val;
      }
    }

    // Update placeholders
    const placeholders = document.querySelectorAll("[data-i18n-placeholder]");
    for (let i = 0; i < placeholders.length; i += 1) {
      const el = placeholders[i];
      const key = el.getAttribute("data-i18n-placeholder");
      const val = resolveKey(dict, key) || resolveKey(state.enDict, key);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      }
    }

    // Update aria-labels
    const ariaNodes = document.querySelectorAll("[data-i18n-aria]");
    for (let i = 0; i < ariaNodes.length; i += 1) {
      const el = ariaNodes[i];
      const key = el.getAttribute("data-i18n-aria");
      const val = resolveKey(dict, key) || resolveKey(state.enDict, key);
      if (typeof val === "string") {
        el.setAttribute("aria-label", val);
      }
    }

    // Update active language button label
    const triggerLabel = document.getElementById("lang-current-label");
    if (triggerLabel) {
      triggerLabel.textContent = langMeta.nativeName;
    }

    // Update transparent translation / fallback notice bar
    const noticeBar = document.getElementById("translation-notice-bar");
    const noticeText = document.getElementById("translation-notice-text");
    if (noticeBar && noticeText) {
      if (langCode === "en" && !usedFallback) {
        noticeBar.hidden = true;
      } else {
        noticeBar.hidden = false;
        const baseNotice = (dict.meta && dict.meta.translationNotice) || "";
        const fallbackNote = usedFallback ? " " + ((dict.nav && dict.nav.fallbackNotice) || "English fallback applied for missing items.") : "";
        noticeText.textContent = (baseNotice + fallbackNote).trim();
      }
    }

    renderLanguageOptions();
  }

  function renderLanguageOptions(filterText) {
    const listEl = document.getElementById("lang-list");
    if (!listEl) return;

    const query = (filterText || "").trim().toLowerCase();
    const filtered = state.languages.filter(function (item) {
      if (!query) return true;
      return (
        item.name.toLowerCase().indexOf(query) !== -1 ||
        item.nativeName.toLowerCase().indexOf(query) !== -1 ||
        item.code.toLowerCase().indexOf(query) !== -1
      );
    });

    listEl.innerHTML = "";

    if (filtered.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "lang-option";
      emptyLi.textContent = (state.currentDict && state.currentDict.nav && state.currentDict.nav.noLanguagesFound) || "No matching language found.";
      listEl.appendChild(emptyLi);
      return;
    }

    for (let i = 0; i < filtered.length; i += 1) {
      const item = filtered[i];
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-option" + (item.code === state.currentLang ? " is-active" : "");
      btn.setAttribute("data-lang-code", item.code);
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", item.code === state.currentLang ? "true" : "false");

      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.nativeName;

      const metaSpan = document.createElement("span");
      metaSpan.className = "lang-option-meta";
      metaSpan.textContent = item.name + (item.dir === "rtl" ? " · RTL" : "");

      btn.appendChild(nameSpan);
      btn.appendChild(metaSpan);
      btn.addEventListener("click", function () {
        setLanguage(item.code);
        closeDropdown();
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    }
  }

  function openDropdown() {
    const dropdown = document.getElementById("lang-dropdown");
    const trigger = document.getElementById("lang-trigger");
    const search = document.getElementById("lang-search");
    if (!dropdown || !trigger) return;
    dropdown.classList.add("is-open");
    trigger.setAttribute("aria-expanded", "true");
    if (search) {
      search.value = "";
      renderLanguageOptions("");
      setTimeout(function () {
        search.focus();
      }, 20);
    }
  }

  function closeDropdown() {
    const dropdown = document.getElementById("lang-dropdown");
    const trigger = document.getElementById("lang-trigger");
    if (!dropdown || !trigger) return;
    dropdown.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  }

  function setupPickerEvents() {
    const trigger = document.getElementById("lang-trigger");
    const dropdown = document.getElementById("lang-dropdown");
    const search = document.getElementById("lang-search");
    const switchEn = document.getElementById("switch-to-english");

    if (trigger && dropdown) {
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        if (dropdown.classList.contains("is-open")) {
          closeDropdown();
        } else {
          openDropdown();
        }
      });

      document.addEventListener("click", function (e) {
        if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
          closeDropdown();
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && dropdown.classList.contains("is-open")) {
          closeDropdown();
          trigger.focus();
        }
      });
    }

    if (search) {
      search.addEventListener("input", function () {
        renderLanguageOptions(search.value);
      });
    }

    if (switchEn) {
      switchEn.addEventListener("click", function () {
        setLanguage("en");
      });
    }
  }

  async function setLanguage(code) {
    const targetCode = state.languages.some(function (l) { return l.code === code; }) ? code : DEFAULT_LANG;
    const loaded = await loadDictionary(targetCode);
    state.currentLang = targetCode;
    state.currentDict = loaded.dict;
    state.usedFallback = loaded.usedFallback;
    saveLanguage(targetCode);
    applyDomTranslations(loaded.dict, targetCode, loaded.usedFallback);

    window.dispatchEvent(new CustomEvent("apex:language-changed", {
      detail: {
        lang: targetCode,
        dict: loaded.dict,
        usedFallback: loaded.usedFallback
      }
    }));
  }

  async function init() {
    setupPickerEvents();
    await loadLanguageManifest();
    const initial = getStoredLanguage();
    await setLanguage(initial);
  }

  window.ApexI18n = {
    init: init,
    setLanguage: setLanguage,
    getState: function () {
      return {
        lang: state.currentLang,
        dict: state.currentDict,
        enDict: state.enDict,
        usedFallback: state.usedFallback
      };
    },
    t: function (key) {
      return resolveKey(state.currentDict, key) || resolveKey(state.enDict, key) || "";
    }
  };
})();
