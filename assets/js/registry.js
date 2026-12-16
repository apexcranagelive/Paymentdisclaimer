/* ==========================================================================
   APEX 100-Unique-ID Registry & Real-Name Acceptance Module (Firebase Firestore)
   ========================================================================== */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const REAL_NAME_KEY = "apex_real_name";
const CLAIMED_RECORD_KEY = "apex_claimed_record";

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

let db = null;
let auth = null;
let validPoolIds = [];
let validIdSet = new Set();
let activeBatchFilter = "all";
let directoryFilterText = "";
let cachedPoolState = { nextSlot: 1, claimedCount: 0 };

function t(key, fallback) {
  if (window.ApexI18n && typeof window.ApexI18n.t === "function") {
    const val = window.ApexI18n.t(key);
    if (val) return val;
  }
  return fallback || "";
}

function handleFirestoreError(error, operationType, path) {
  const currentUser = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser ? currentUser.uid : null,
      email: currentUser ? currentUser.email : null,
      emailVerified: currentUser ? currentUser.emailVerified : null,
      isAnonymous: currentUser ? currentUser.isAnonymous : null,
      tenantId: currentUser ? currentUser.tenantId : null,
      providerInfo:
        currentUser && Array.isArray(currentUser.providerData)
          ? currentUser.providerData.map((provider) => ({
              providerId: provider.providerId,
              email: provider.email,
            }))
          : [],
    },
    operationType: operationType,
    path: path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

async function initFirebaseAndPool() {
  const [cfgRes, poolRes] = await Promise.all([
    fetch("./firebase-applet-config.json", { cache: "no-cache" }),
    fetch("./assets/data/unique-ids.json", { cache: "no-cache" }),
  ]);

  if (poolRes.ok) {
    const poolData = await poolRes.json();
    if (Array.isArray(poolData.ids)) {
      validPoolIds = poolData.ids;
      validIdSet = new Set(poolData.ids.map((item) => item.id));
    }
  }

  if (cfgRes.ok) {
    const firebaseConfig = await cfgRes.json();
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
    testConnection();
  }
}

function normalizeUniqueIdInput(raw) {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!cleaned) return "";

  if (/^APEX-2026-(00[1-9]|0[1-9][0-9]|100)$/.test(cleaned)) {
    return cleaned;
  }

  const shortMatch = cleaned.match(/^(?:APEX-?2026-?|2026-?)?(\d{1,3})$/);
  if (shortMatch) {
    const num = Number(shortMatch[1]);
    if (num >= 1 && num <= 100) {
      return "APEX-2026-" + String(num).padStart(3, "0");
    }
  }
  return cleaned;
}

function formatSlotId(slot) {
  return "APEX-2026-" + String(slot).padStart(3, "0");
}

function formatDate(ts) {
  if (!ts) return "—";
  try {
    const d = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (_e) {
    return "—";
  }
}

function getSavedName() {
  try {
    return localStorage.getItem(REAL_NAME_KEY) || "";
  } catch (_e) {
    return "";
  }
}

function saveNameDraft(name) {
  try {
    localStorage.setItem(REAL_NAME_KEY, name);
  } catch (_e) {
    // Ignore storage error
  }
}

function getSavedClaim() {
  try {
    const raw = localStorage.getItem(CLAIMED_RECORD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_e) {
    return null;
  }
}

function saveClaimRecord(record) {
  try {
    localStorage.setItem(CLAIMED_RECORD_KEY, JSON.stringify(record));
  } catch (_e) {
    // Ignore storage error
  }
}

async function fetchPoolState() {
  if (!db) return cachedPoolState;
  const poolPath = "registry_meta/apex_pool";
  try {
    const snap = await getDoc(doc(db, "registry_meta", "apex_pool"));
    if (snap.exists()) {
      const data = snap.data();
      cachedPoolState = {
        nextSlot: Number(data.nextSlot) || 1,
        claimedCount: Number(data.claimedCount) || 0,
      };
    } else {
      cachedPoolState = { nextSlot: 1, claimedCount: 0 };
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, poolPath);
    } catch (_logged) {
      // Keep cached fallback if offline
    }
  }
  updatePoolStatsUI();
  return cachedPoolState;
}

function updatePoolStatsUI() {
  const claimed = Math.min(100, Math.max(0, cachedPoolState.claimedCount || 0));
  const remaining = Math.max(0, 100 - claimed);
  const el = document.getElementById("registry-pool-stats");
  if (!el) return;

  const tpl = t(
    "registry.poolStats",
    "{claimed} / 100 Issued · {remaining} Available"
  );
  el.textContent = tpl
    .replace("{claimed}", String(claimed))
    .replace("{remaining}", String(remaining));
}

function renderIssuedIdCard(record) {
  const card = document.getElementById("issued-id-card");
  if (!card) return;
  if (!record || !record.uniqueId) {
    card.hidden = true;
    return;
  }

  card.hidden = false;
  const idEl = document.getElementById("issued-id-value");
  const nameEl = document.getElementById("issued-name-value");
  const versionEl = document.getElementById("issued-version-value");
  const timeEl = document.getElementById("issued-time-value");

  if (idEl) idEl.textContent = record.uniqueId;
  if (nameEl) nameEl.textContent = record.realName || "—";
  if (versionEl) versionEl.textContent = record.documentVersion || "v2026.1";
  if (timeEl) timeEl.textContent = record.acceptedAtLabel || formatDate(record.acceptedAt);
}

function renderHomeClaimPreview(record) {
  const banner = document.getElementById("home-issued-banner");
  const idEl = document.getElementById("home-issued-id");
  const nameEl = document.getElementById("home-issued-name");
  if (!banner) return;

  if (record && record.uniqueId) {
    banner.hidden = false;
    if (idEl) idEl.textContent = record.uniqueId;
    if (nameEl) nameEl.textContent = record.realName || "";
  } else {
    banner.hidden = true;
  }
}

async function claimUniqueIdForUser(rawName) {
  const cleanName = String(rawName || "")
    .trim()
    .replace(/\s+/g, " ");
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error(
      t(
        "registry.invalidNameError",
        "Please enter your real full name (2 to 80 characters) before accepting."
      )
    );
  }

  if (!db) {
    throw new Error(
      t("registry.serviceUnavailable", "Registry database is currently unavailable.")
    );
  }

  const cfg = window.ApexUI && window.ApexUI.getConfig ? window.ApexUI.getConfig() : null;
  const docVersion = (cfg && cfg.documentVersion) || "v2026.1";
  const i18nState = window.ApexI18n && window.ApexI18n.getState ? window.ApexI18n.getState() : null;
  const activeLang = (i18nState && i18nState.lang) || "en";

  const poolRef = doc(db, "registry_meta", "apex_pool");
  let assignedId = "";
  let assignedSlot = 0;

  try {
    await runTransaction(db, async (tx) => {
      const poolSnap = await tx.get(poolRef);
      let slot = poolSnap.exists() ? Number(poolSnap.data().nextSlot) : 1;
      if (!slot || slot < 1) slot = 1;

      if (slot > 100) {
        const exhaustedErr = new Error(
          t(
            "registry.poolExhausted",
            "All 100 official APEX Unique IDs have already been issued."
          )
        );
        exhaustedErr.isPoolExhausted = true;
        throw exhaustedErr;
      }

      assignedSlot = slot;
      assignedId = formatSlotId(slot);
      const idRef = doc(db, "unique_ids", assignedId);
      const existingSnap = await tx.get(idRef);
      if (existingSnap.exists()) {
        throw new Error("Slot collision detected, please retry.");
      }

      tx.set(idRef, {
        uniqueId: assignedId,
        slotNumber: slot,
        realName: cleanName,
        accepted: true,
        documentVersion: docVersion,
        language: activeLang,
        acceptedAt: serverTimestamp(),
      });

      if (!poolSnap.exists()) {
        tx.set(poolRef, {
          nextSlot: slot + 1,
          claimedCount: slot,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(poolRef, {
          nextSlot: slot + 1,
          claimedCount: slot,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error && error.isPoolExhausted) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      assignedId ? "unique_ids/" + assignedId : "registry_meta/apex_pool"
    );
  }

  let verifiedData = null;
  try {
    const snap = await getDoc(doc(db, "unique_ids", assignedId));
    if (snap.exists()) {
      verifiedData = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, "unique_ids/" + assignedId);
  }

  const record = {
    uniqueId: assignedId,
    slotNumber: assignedSlot,
    realName: cleanName,
    accepted: true,
    documentVersion: docVersion,
    acceptedAtLabel: formatDate(verifiedData ? verifiedData.acceptedAt : new Date()),
  };

  saveNameDraft(cleanName);
  saveClaimRecord(record);
  cachedPoolState = {
    nextSlot: assignedSlot + 1,
    claimedCount: assignedSlot,
  };
  updatePoolStatsUI();
  renderIssuedIdCard(record);
  renderHomeClaimPreview(record);
  return record;
}

function clearElement(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function createDetailRow(label, value, isMono) {
  const row = document.createElement("div");
  row.className = "kv-item";
  const dt = document.createElement("dt");
  dt.className = "kv-label";
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.className = "kv-value" + (isMono ? " mono-meta" : "");
  dd.textContent = value;
  row.appendChild(dt);
  row.appendChild(dd);
  return row;
}

async function searchUniqueId(rawInput) {
  const resultBox = document.getElementById("unique-id-search-result");
  const normalized = normalizeUniqueIdInput(rawInput);

  if (!normalized) {
    if (resultBox) {
      resultBox.hidden = false;
      resultBox.className = "search-result-card search-result-neutral";
      clearElement(resultBox);
      const p = document.createElement("p");
      p.className = "notice-banner-body";
      p.textContent = t(
        "registry.searchEmptyPrompt",
        "Enter a Unique ID such as APEX-2026-001 or a slot number between 1 and 100."
      );
      resultBox.appendChild(p);
    }
    return;
  }

  if (!validIdSet.has(normalized)) {
    if (resultBox) {
      resultBox.hidden = false;
      resultBox.className = "search-result-card search-result-danger";
      clearElement(resultBox);
      const title = document.createElement("h3");
      title.className = "notice-banner-title";
      title.textContent = t(
        "registry.resultInvalidTitle",
        "Not Found in Official 100-ID Registry"
      );
      const body = document.createElement("p");
      body.className = "notice-banner-body";
      body.textContent = t(
        "registry.resultInvalidBody",
        "Only Unique IDs between APEX-2026-001 and APEX-2026-100 belong to the official APEX registry."
      );
      resultBox.appendChild(title);
      resultBox.appendChild(body);
    }
    return;
  }

  if (resultBox) {
    resultBox.hidden = false;
    resultBox.className = "search-result-card search-result-neutral";
    clearElement(resultBox);
    const loadingP = document.createElement("p");
    loadingP.className = "notice-banner-body";
    loadingP.textContent = t("registry.searchingMsg", "Checking registry record...");
    resultBox.appendChild(loadingP);
  }

  let snap = null;
  if (db) {
    try {
      snap = await getDoc(doc(db, "unique_ids", normalized));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.GET, "unique_ids/" + normalized);
      } catch (_logged) {
        if (resultBox) {
          resultBox.className = "search-result-card search-result-danger";
          clearElement(resultBox);
          const errP = document.createElement("p");
          errP.className = "notice-banner-body";
          errP.textContent = t(
            "registry.lookupError",
            "Unable to query the registry right now. Please try again."
          );
          resultBox.appendChild(errP);
        }
        return;
      }
    }
  }

  if (!resultBox) return;
  clearElement(resultBox);

  if (snap && snap.exists()) {
    const data = snap.data();
    resultBox.className = "search-result-card search-result-verified";

    const title = document.createElement("h3");
    title.className = "notice-banner-title";
    title.textContent = t(
      "registry.resultVerifiedTitle",
      "Verified & Issued Unique ID"
    );
    resultBox.appendChild(title);

    const dl = document.createElement("dl");
    dl.className = "kv-list";
    dl.style.marginTop = "12px";
    dl.appendChild(
      createDetailRow(t("registry.labelUniqueId", "Unique ID"), data.uniqueId || normalized, true)
    );
    dl.appendChild(
      createDetailRow(t("registry.labelRealName", "Registered Real Name"), data.realName || "—", false)
    );
    dl.appendChild(
      createDetailRow(
        t("registry.labelStatus", "Acceptance Status"),
        t("registry.statusAccepted", "Read & Accepted"),
        false
      )
    );
    dl.appendChild(
      createDetailRow(
        t("registry.labelVersion", "Document Version"),
        data.documentVersion || "v2026.1",
        true
      )
    );
    dl.appendChild(
      createDetailRow(
        t("registry.labelAcceptedAt", "Accepted At"),
        formatDate(data.acceptedAt),
        true
      )
    );
    resultBox.appendChild(dl);
  } else {
    resultBox.className = "search-result-card search-result-available";

    const title = document.createElement("h3");
    title.className = "notice-banner-title";
    title.textContent = t(
      "registry.resultAvailableTitle",
      "Valid Official Registry ID — Unclaimed"
    );

    const body = document.createElement("p");
    body.className = "notice-banner-body";
    body.textContent = t(
      "registry.resultAvailableBody",
      "This ID ({id}) is part of the 100 official APEX registry IDs and has not yet been assigned to a visitor."
    ).replace("{id}", normalized);

    resultBox.appendChild(title);
    resultBox.appendChild(body);
  }
}

function renderDirectoryGrid() {
  const grid = document.getElementById("registry-directory-grid");
  const countEl = document.getElementById("registry-directory-count");
  if (!grid) return;

  const q = directoryFilterText.trim().toUpperCase();
  const claimedLimit = Number(cachedPoolState.claimedCount) || 0;
  const savedClaim = getSavedClaim();

  clearElement(grid);
  let shown = 0;

  for (let i = 0; i < validPoolIds.length; i += 1) {
    const item = validPoolIds[i];
    if (activeBatchFilter !== "all" && item.batch !== activeBatchFilter) continue;
    if (q && item.id.indexOf(q) === -1 && String(item.slot).indexOf(q) === -1) continue;

    shown += 1;
    const btn = document.createElement("button");
    btn.type = "button";
    const isMine = savedClaim && savedClaim.uniqueId === item.id;
    const isLikelyIssued = item.slot <= claimedLimit;
    btn.className =
      "registry-id-tile" +
      (isMine ? " is-mine" : isLikelyIssued ? " is-issued" : "");
    btn.textContent = item.id;
    btn.setAttribute("data-unique-id", item.id);
    btn.addEventListener("click", function () {
      const searchInput = document.getElementById("unique-id-search-input");
      if (searchInput) searchInput.value = item.id;
      searchUniqueId(item.id);
      const resultEl = document.getElementById("unique-id-search-result");
      if (resultEl) {
        resultEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    grid.appendChild(btn);
  }

  if (countEl) {
    countEl.textContent = t(
      "registry.directoryCount",
      "Showing {count} of 100 Official Unique IDs"
    ).replace("{count}", String(shown));
  }
}

function setupHomeEntryForm() {
  const homeNameInput = document.getElementById("home-real-name-input");
  const homeProceedBtn = document.getElementById("home-proceed-accept-btn");
  const homeNameError = document.getElementById("home-real-name-error");

  if (homeNameInput) {
    const saved = getSavedName();
    if (saved) homeNameInput.value = saved;
    homeNameInput.addEventListener("input", function () {
      saveNameDraft(homeNameInput.value);
      if (homeNameError) homeNameError.hidden = true;
    });
  }

  if (homeProceedBtn && homeNameInput) {
    homeProceedBtn.addEventListener("click", function () {
      const clean = homeNameInput.value.trim().replace(/\s+/g, " ");
      if (clean.length < 2 || clean.length > 80) {
        if (homeNameError) {
          homeNameError.hidden = false;
          homeNameError.textContent = t(
            "registry.invalidNameError",
            "Please enter your real full name (2 to 80 characters) before accepting."
          );
        }
        homeNameInput.focus();
        return;
      }
      saveNameDraft(clean);
      window.location.href = "./disclaimer.html#ack-panel";
    });
  }
}

function setupDisclaimerClaimForm() {
  const nameInput = document.getElementById("real-name-input");
  const ackCheckbox = document.getElementById("ack-checkbox");
  const claimBtn = document.getElementById("btn-claim-unique-id");
  const claimError = document.getElementById("claim-error-msg");
  const ackConfirmed = document.getElementById("ack-confirmed");
  const copyIdBtn = document.getElementById("btn-copy-issued-id");

  if (nameInput) {
    const saved = getSavedName();
    if (saved) nameInput.value = saved;
    nameInput.addEventListener("input", function () {
      saveNameDraft(nameInput.value);
      if (claimError) claimError.hidden = true;
    });
  }

  if (copyIdBtn) {
    copyIdBtn.addEventListener("click", async function () {
      const idEl = document.getElementById("issued-id-value");
      const val = idEl ? idEl.textContent.trim() : "";
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        if (window.ApexUI) {
          window.ApexUI.showToast(t("registry.idCopied", "Unique ID copied to clipboard."));
        }
      } catch (_e) {
        // Ignore clipboard errors
      }
    });
  }

  if (claimBtn && nameInput && ackCheckbox) {
    claimBtn.addEventListener("click", async function () {
      if (claimError) claimError.hidden = true;

      const cleanName = nameInput.value.trim().replace(/\s+/g, " ");
      if (cleanName.length < 2 || cleanName.length > 80) {
        if (claimError) {
          claimError.hidden = false;
          claimError.textContent = t(
            "registry.invalidNameError",
            "Please enter your real full name (2 to 80 characters) before accepting."
          );
        }
        nameInput.focus();
        return;
      }

      if (!ackCheckbox.checked) {
        if (claimError) {
          claimError.hidden = false;
          claimError.textContent = t(
            "registry.mustAcceptCheckbox",
            "Please check the acknowledgement box confirming you read the disclaimer first."
          );
        }
        ackCheckbox.focus();
        return;
      }

      const savedClaim = getSavedClaim();
      if (savedClaim && savedClaim.uniqueId && db) {
        try {
          const snap = await getDoc(doc(db, "unique_ids", savedClaim.uniqueId));
          if (snap.exists()) {
            const existing = snap.data();
            const refreshed = {
              uniqueId: existing.uniqueId,
              slotNumber: existing.slotNumber,
              realName: existing.realName,
              accepted: true,
              documentVersion: existing.documentVersion,
              acceptedAtLabel: formatDate(existing.acceptedAt),
            };
            saveClaimRecord(refreshed);
            renderIssuedIdCard(refreshed);
            if (ackConfirmed) ackConfirmed.classList.add("is-visible");
            if (window.ApexUI) {
              window.ApexUI.showToast(
                t("registry.alreadyIssuedToast", "Your issued Unique ID is ready: ") +
                  existing.uniqueId
              );
            }
            return;
          }
        } catch (_e) {
          // Proceed with fresh claim if previous record wasn't persisted
        }
      }

      claimBtn.disabled = true;
      const origText = claimBtn.textContent;
      claimBtn.textContent = t("registry.issuingBtn", "Assigning Unique ID...");

      try {
        const record = await claimUniqueIdForUser(cleanName);
        if (ackConfirmed) ackConfirmed.classList.add("is-visible");
        renderDirectoryGrid();
        if (window.ApexUI) {
          window.ApexUI.showToast(
            t("registry.issuedSuccessToast", "Assigned Official Unique ID: ") + record.uniqueId
          );
        }
      } catch (err) {
        if (claimError) {
          claimError.hidden = false;
          claimError.textContent =
            (err && err.message && err.message.indexOf("{") !== 0
              ? err.message
              : t(
                  "registry.claimFailedError",
                  "Could not issue a Unique ID right now. Please try again."
                ));
        }
      } finally {
        claimBtn.disabled = false;
        claimBtn.textContent = origText;
      }
    });
  }
}

function setupSearchAndDirectory() {
  const searchForm = document.getElementById("unique-id-search-form");
  const searchInput = document.getElementById("unique-id-search-input");
  const toggleDirBtn = document.getElementById("btn-toggle-directory");
  const dirPanel = document.getElementById("registry-directory-panel");
  const batchBtns = document.querySelectorAll("[data-batch-filter]");

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      searchUniqueId(searchInput.value);
    });
    searchInput.addEventListener("input", function () {
      directoryFilterText = searchInput.value;
      if (dirPanel && !dirPanel.hidden) {
        renderDirectoryGrid();
      }
    });
  }

  if (toggleDirBtn && dirPanel) {
    toggleDirBtn.addEventListener("click", function () {
      const willOpen = dirPanel.hidden;
      dirPanel.hidden = !willOpen;
      toggleDirBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen) {
        renderDirectoryGrid();
      }
    });
  }

  for (let i = 0; i < batchBtns.length; i += 1) {
    batchBtns[i].addEventListener("click", function () {
      activeBatchFilter = batchBtns[i].getAttribute("data-batch-filter") || "all";
      for (let j = 0; j < batchBtns.length; j += 1) {
        batchBtns[j].classList.toggle("is-active", batchBtns[j] === batchBtns[i]);
      }
      renderDirectoryGrid();
    });
  }
}

async function bootRegistry() {
  try {
    await initFirebaseAndPool();
    await fetchPoolState();
  } catch (err) {
    console.error("APEX Registry initialization error:", err);
  }

  setupHomeEntryForm();
  setupDisclaimerClaimForm();
  setupSearchAndDirectory();

  const savedClaim = getSavedClaim();
  if (savedClaim && savedClaim.uniqueId) {
    if (db) {
      try {
        const snap = await getDoc(doc(db, "unique_ids", savedClaim.uniqueId));
        if (snap.exists()) {
          const data = snap.data();
          const synced = {
            uniqueId: data.uniqueId,
            slotNumber: data.slotNumber,
            realName: data.realName,
            accepted: true,
            documentVersion: data.documentVersion,
            acceptedAtLabel: formatDate(data.acceptedAt),
          };
          saveClaimRecord(synced);
          renderIssuedIdCard(synced);
          renderHomeClaimPreview(synced);
        } else {
          renderIssuedIdCard(null);
          renderHomeClaimPreview(null);
        }
      } catch (_e) {
        renderIssuedIdCard(savedClaim);
        renderHomeClaimPreview(savedClaim);
      }
    } else {
      renderIssuedIdCard(savedClaim);
      renderHomeClaimPreview(savedClaim);
    }
  }

  const dirPanel = document.getElementById("registry-directory-panel");
  if (dirPanel && !dirPanel.hidden) {
    renderDirectoryGrid();
  }
}

window.addEventListener("apex:language-changed", function () {
  updatePoolStatsUI();
  const dirPanel = document.getElementById("registry-directory-panel");
  if (dirPanel && !dirPanel.hidden) {
    renderDirectoryGrid();
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootRegistry);
} else {
  bootRegistry();
}
