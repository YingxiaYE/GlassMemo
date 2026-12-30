import "./styles.css";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import { formatDateHeader, getStrings, type Lang } from "./i18n";

interface MemoItem {
  id: string;
  title: string;
  dayKey: string;
  reminderISO: string | null;
  isCompleted: boolean;
  hasTriggeredReminder: boolean;
  createdAt: string;
}

interface PersistedState {
  items: MemoItem[];
  isPinned: boolean;
  autoGlass: boolean;
  lang: Lang;
}

const isTauri = Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__);

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function defaultNextTimeString(): string {
  const d = new Date();
  const m = d.getMinutes();
  const nextQuarter = (Math.floor(m / 15) + 1) * 15;
  d.setMinutes(nextQuarter, 0, 0);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function combineDateAndHHMM(date: Date, hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const combined = new Date(date);
  combined.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return combined.toISOString();
}

function formatHHMM(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// App State
const state: PersistedState = {
  items: [],
  isPinned: false,
  autoGlass: true,
  lang: navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en",
};

let selectedDate = new Date();
selectedDate.setHours(0, 0, 0, 0);

let isFocused = true;
let isHovered = false;
let isAlertWaking = false;
let alertWakeTimer: number | null = null;
let activeAlertItemId: string | null = null;

let includeReminder = false;
let draftReminderHHMM = defaultNextTimeString();
let editingId: string | null = null;
let editTitle = "";
let editIncludeReminder = false;
let editHHMM = defaultNextTimeString();

// SVG Icons
const ICONS = {
  chevronLeft: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevronRight: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`,
  pin: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
  bell: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  clock: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  check: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  edit: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  trash: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  arrowUp: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  sparkles: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  grip: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><line x1="4" y1="11" x2="11" y2="4"/><line x1="8" y1="11" x2="11" y2="8"/></svg>`,
};

async function loadState() {
  try {
    let raw: string | null = null;
    if (isTauri) {
      raw = await invoke<string | null>("load_data");
    } else {
      raw = localStorage.getItem("glassmemo_data");
    }
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.items)) state.items = parsed.items;
      if (typeof parsed.isPinned === "boolean") state.isPinned = parsed.isPinned;
      if (typeof parsed.autoGlass === "boolean") state.autoGlass = parsed.autoGlass;
      if (parsed.lang === "zh" || parsed.lang === "en") state.lang = parsed.lang;
    } else {
      const t = getStrings(state.lang);
      const todayKey = toDayKey(new Date());
      const tenMinLater = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      state.items = [
        {
          id: crypto.randomUUID(),
          title: t.welcome1,
          dayKey: todayKey,
          reminderISO: null,
          isCompleted: false,
          hasTriggeredReminder: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: t.welcome2,
          dayKey: todayKey,
          reminderISO: tenMinLater,
          isCompleted: false,
          hasTriggeredReminder: false,
          createdAt: new Date().toISOString(),
        },
      ];
      await saveState();
    }
  } catch {
    // fallback to defaults
  }
}

async function saveState() {
  const payload = JSON.stringify(state, null, 2);
  try {
    if (isTauri) {
      await invoke("save_data", { content: payload });
    } else {
      localStorage.setItem("glassmemo_data", payload);
    }
  } catch {
    // ignore storage errors
  }
}

async function applyPinMode() {
  if (isTauri) {
    try {
      await invoke("set_pin_mode", { pinned: state.isPinned });
    } catch {
      // ignore
    }
  }
}

function updateGlassClass() {
  const shell = document.querySelector(".glass-shell");
  if (!shell) return;
  const receded = state.autoGlass && !isFocused && !isHovered && !isAlertWaking;
  shell.classList.toggle("receded", receded);
  shell.classList.toggle("pinned", state.isPinned);
  shell.classList.toggle("alert-waking", isAlertWaking);
}

function getItemsForSelectedDate(): MemoItem[] {
  const key = toDayKey(selectedDate);
  return state.items
    .filter((i) => i.dayKey === key)
    .sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      if (a.reminderISO && b.reminderISO) return a.reminderISO.localeCompare(b.reminderISO);
      if (a.reminderISO) return -1;
      if (b.reminderISO) return 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

function getUnfinishedEarlier(): MemoItem[] {
  const todayKey = toDayKey(new Date());
  return state.items.filter((i) => !i.isCompleted && i.dayKey < todayKey);
}

function render() {
  const app = document.getElementById("app")!;
  const t = getStrings(state.lang);
  const todayKey = toDayKey(new Date());
  const selectedKey = toDayKey(selectedDate);
  const isToday = selectedKey === todayKey;
  const { title: dateTitle, weekday } = formatDateHeader(selectedDate, state.lang);

  const dayItems = getItemsForSelectedDate();
  const remaining = dayItems.filter((i) => !i.isCompleted).length;
  const earlierUnfinished = isToday ? getUnfinishedEarlier() : [];
  const modeText = state.isPinned ? t.modePinned : t.modeDesktop;
  const subtitle = `${remaining === 0 ? t.allDone : t.remaining(remaining)} · ${modeText}`;
  const activeAlertItem = activeAlertItemId
    ? state.items.find((i) => i.id === activeAlertItemId) ?? null
    : null;

  // Preserve current composer input value & focus across re-renders
  const prevInput = document.getElementById("memo-input") as HTMLInputElement | null;
  const prevDraft = prevInput ? prevInput.value : "";
  const wasInputFocused = document.activeElement === prevInput;

  app.innerHTML = `
    <div class="glass-shell ${state.isPinned ? "pinned" : ""}">
      <div class="resize-handle resize-n" data-resize="North"></div>
      <div class="resize-handle resize-s" data-resize="South"></div>
      <div class="resize-handle resize-e" data-resize="East"></div>
      <div class="resize-handle resize-w" data-resize="West"></div>
      <div class="resize-handle resize-ne" data-resize="NorthEast"></div>
      <div class="resize-handle resize-nw" data-resize="NorthWest"></div>
      <div class="resize-handle resize-se" data-resize="SouthEast"></div>
      <div class="resize-handle resize-sw" data-resize="SouthWest"></div>

      <header class="header" data-tauri-drag-region>
        <div class="header-left" data-tauri-drag-region>
          <div class="date-row" data-tauri-drag-region>
            <span class="date-title" data-tauri-drag-region>${escapeHTML(dateTitle)}</span>
            <span class="badge" data-tauri-drag-region>${escapeHTML(weekday)}</span>
            ${!isToday ? `<button class="today-btn" id="btn-today">${t.today}</button>` : ""}
          </div>
          <span class="subtitle" data-tauri-drag-region>${escapeHTML(subtitle)}</span>
        </div>

        <div class="header-actions">
          <button class="icon-btn lang-btn" id="btn-lang" title="${t.langTooltip}">
            ${state.lang === "zh" ? "EN" : "中"}
          </button>
          <button class="icon-btn" id="btn-prev" title="${t.prevDay}">${ICONS.chevronLeft}</button>
          <button class="icon-btn" id="btn-next" title="${t.nextDay}">${ICONS.chevronRight}</button>
          <button class="icon-btn pin-btn ${state.isPinned ? "active" : ""}" id="btn-pin" title="${t.pinTooltip(state.isPinned)}">
            ${ICONS.pin}
          </button>
        </div>
      </header>

      ${
        activeAlertItem
          ? `<div class="banner alert">
              <span>${ICONS.bell}</span>
              <span class="banner-text">${escapeHTML(activeAlertItem.title)}</span>
              <button class="banner-btn accent" id="btn-alert-done">${t.done}</button>
              <button class="banner-btn muted" id="btn-alert-snooze">${t.snooze5m}</button>
            </div>`
          : ""
      }

      ${
        earlierUnfinished.length > 0
          ? `<div class="banner carryover">
              <span class="banner-text">${t.carryOverPrompt(earlierUnfinished.length)}</span>
              <button class="banner-btn orange" id="btn-carryover">${t.carryOverBtn}</button>
            </div>`
          : ""
      }

      <div class="divider"></div>

      <main class="memo-list">
        ${
          dayItems.length === 0
            ? `<div class="empty-state">
                <div>${ICONS.sparkles}</div>
                <div class="empty-title">${isToday ? t.emptyToday : t.emptyOther}</div>
                <div class="empty-hint">${t.emptyHint}</div>
              </div>`
            : dayItems
                .map((item) => {
                  if (editingId === item.id) {
                    return `
                      <div class="edit-box" data-id="${item.id}">
                        <input class="edit-input" id="edit-title-input" value="${escapeHTML(editTitle)}" />
                        <div class="edit-footer">
                          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                            <input type="checkbox" id="edit-rem-check" ${editIncludeReminder ? "checked" : ""} />
                            <span>${ICONS.bell}</span>
                            ${
                              editIncludeReminder
                                ? `<input type="time" class="time-input" id="edit-rem-time" value="${editHHMM}" />`
                                : ""
                            }
                          </label>
                          <div style="display:flex;gap:8px;">
                            <button class="banner-btn muted" id="btn-edit-cancel">${t.cancel}</button>
                            <button class="banner-btn accent" id="btn-edit-save">${t.save}</button>
                          </div>
                        </div>
                      </div>`;
                  }
                  const isOverdue =
                    !item.isCompleted &&
                    item.reminderISO !== null &&
                    new Date(item.reminderISO).getTime() < Date.now();
                  return `
                    <div class="memo-row ${activeAlertItemId === item.id ? "highlighted" : ""}" data-id="${item.id}">
                      <button class="check-btn ${item.isCompleted ? "done" : ""}" data-action="toggle" data-id="${item.id}">
                        ${item.isCompleted ? ICONS.check : ""}
                      </button>
                      <div class="memo-body">
                        <div class="memo-title ${item.isCompleted ? "done" : ""}">${escapeHTML(item.title)}</div>
                        ${
                          item.reminderISO
                            ? `<div class="memo-time ${item.isCompleted ? "done" : isOverdue ? "overdue" : ""}">
                                ${ICONS.clock}
                                <span>${formatHHMM(item.reminderISO)}</span>
                              </div>`
                            : ""
                        }
                      </div>
                      <div class="row-actions">
                        <button class="row-action-btn" data-action="edit" data-id="${item.id}" title="${t.edit}">${ICONS.edit}</button>
                        <button class="row-action-btn danger" data-action="delete" data-id="${item.id}" title="${t.del}">${ICONS.trash}</button>
                      </div>
                    </div>`;
                })
                .join("")
        }
      </main>

      <div class="divider"></div>

      <footer class="composer">
        ${
          includeReminder
            ? `<div class="time-bar">
                <input type="time" class="time-input" id="draft-time" value="${draftReminderHHMM}" />
                <button class="chip-btn" data-quick="10">${t.quick10m}</button>
                <button class="chip-btn" data-quick="30">${t.quick30m}</button>
                <button class="chip-btn" data-quick="60">${t.quick1h}</button>
              </div>`
            : ""
        }
        <div class="input-pill">
          <input class="memo-input" id="memo-input" type="text" placeholder="${t.inputPlaceholder}" value="${escapeHTML(prevDraft)}" />
          <button class="icon-btn bell-btn ${includeReminder ? "active" : ""}" id="btn-bell" title="${t.reminderTooltip}">
            ${ICONS.bell}
          </button>
          <button class="send-btn" id="btn-add" ${prevDraft.trim() ? "" : "disabled"}>
            ${ICONS.arrowUp}
          </button>
        </div>
      </footer>

      <div class="resize-grip">${ICONS.grip}</div>
    </div>
  `;

  bindEvents(wasInputFocused);
  updateGlassClass();
}

function bindEvents(restoreInputFocus: boolean) {
  // Edge & corner native resize handles
  document.querySelectorAll<HTMLElement>("[data-resize]").forEach((el) => {
    el.addEventListener("mousedown", (e) => {
      e.preventDefault();
      if (!isTauri) return;
      const dir = el.dataset.resize as
        | "North"
        | "South"
        | "East"
        | "West"
        | "NorthEast"
        | "NorthWest"
        | "SouthEast"
        | "SouthWest";
      void getCurrentWindow().startResizeDragging(dir);
    });
  });

  document.getElementById("btn-prev")?.addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() - 1);
    render();
  });

  document.getElementById("btn-next")?.addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() + 1);
    render();
  });

  document.getElementById("btn-today")?.addEventListener("click", () => {
    selectedDate = new Date();
    selectedDate.setHours(0, 0, 0, 0);
    render();
  });

  document.getElementById("btn-lang")?.addEventListener("click", async () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    await saveState();
    render();
  });

  document.getElementById("btn-pin")?.addEventListener("click", async () => {
    state.isPinned = !state.isPinned;
    await applyPinMode();
    await saveState();
    render();
  });

  document.getElementById("btn-carryover")?.addEventListener("click", async () => {
    const todayKey = toDayKey(new Date());
    for (const item of state.items) {
      if (!item.isCompleted && item.dayKey < todayKey) {
        item.dayKey = todayKey;
        if (item.reminderISO) {
          item.reminderISO = combineDateAndHHMM(new Date(), formatHHMM(item.reminderISO));
          item.hasTriggeredReminder = false;
        }
      }
    }
    await saveState();
    render();
  });

  document.getElementById("btn-alert-done")?.addEventListener("click", async () => {
    if (activeAlertItemId) await toggleComplete(activeAlertItemId);
  });

  document.getElementById("btn-alert-snooze")?.addEventListener("click", async () => {
    if (!activeAlertItemId) return;
    const item = state.items.find((i) => i.id === activeAlertItemId);
    if (item) {
      const snoozed = new Date(Date.now() + 5 * 60 * 1000);
      item.reminderISO = snoozed.toISOString();
      item.dayKey = toDayKey(snoozed);
      item.hasTriggeredReminder = false;
      activeAlertItemId = null;
      isAlertWaking = false;
      await saveState();
      render();
    }
  });

  // Memo row actions
  document.querySelectorAll<HTMLElement>("[data-action]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id!;
      const action = btn.dataset.action!;
      if (action === "toggle") {
        await toggleComplete(id);
      } else if (action === "delete") {
        state.items = state.items.filter((i) => i.id !== id);
        if (activeAlertItemId === id) activeAlertItemId = null;
        await saveState();
        render();
      } else if (action === "edit") {
        const item = state.items.find((i) => i.id === id);
        if (item) {
          editingId = item.id;
          editTitle = item.title;
          editIncludeReminder = Boolean(item.reminderISO);
          editHHMM = item.reminderISO ? formatHHMM(item.reminderISO) : defaultNextTimeString();
          render();
          (document.getElementById("edit-title-input") as HTMLInputElement | null)?.focus();
        }
      }
    });
  });

  // Inline edit events
  const editInput = document.getElementById("edit-title-input") as HTMLInputElement | null;
  editInput?.addEventListener("input", () => {
    editTitle = editInput.value;
  });
  editInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") void commitEdit();
    if (e.key === "Escape") {
      editingId = null;
      render();
    }
  });
  document.getElementById("edit-rem-check")?.addEventListener("change", (e) => {
    editIncludeReminder = (e.target as HTMLInputElement).checked;
    render();
  });
  document.getElementById("edit-rem-time")?.addEventListener("change", (e) => {
    editHHMM = (e.target as HTMLInputElement).value;
  });
  document.getElementById("btn-edit-cancel")?.addEventListener("click", () => {
    editingId = null;
    render();
  });
  document.getElementById("btn-edit-save")?.addEventListener("click", () => {
    void commitEdit();
  });

  // Composer
  const input = document.getElementById("memo-input") as HTMLInputElement | null;
  const addBtn = document.getElementById("btn-add") as HTMLButtonElement | null;

  input?.addEventListener("input", () => {
    if (addBtn) addBtn.disabled = !input.value.trim();
  });

  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      void submitNewMemo();
    }
  });

  addBtn?.addEventListener("click", () => {
    void submitNewMemo();
  });

  document.getElementById("btn-bell")?.addEventListener("click", () => {
    includeReminder = !includeReminder;
    if (includeReminder) draftReminderHHMM = defaultNextTimeString();
    render();
  });

  document.getElementById("draft-time")?.addEventListener("change", (e) => {
    draftReminderHHMM = (e.target as HTMLInputElement).value;
  });

  document.querySelectorAll<HTMLElement>("[data-quick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.dataset.quick) || 10;
      const target = new Date(Date.now() + mins * 60 * 1000);
      draftReminderHHMM = `${String(target.getHours()).padStart(2, "0")}:${String(
        target.getMinutes()
      ).padStart(2, "0")}`;
      render();
    });
  });

  if (restoreInputFocus && input) {
    input.focus();
    const len = input.value.length;
    input.setSelectionRange(len, len);
  }
}

async function submitNewMemo() {
  const input = document.getElementById("memo-input") as HTMLInputElement | null;
  const title = input?.value.trim() ?? "";
  if (!title) return;

  const newItem: MemoItem = {
    id: crypto.randomUUID(),
    title,
    dayKey: toDayKey(selectedDate),
    reminderISO: includeReminder ? combineDateAndHHMM(selectedDate, draftReminderHHMM) : null,
    isCompleted: false,
    hasTriggeredReminder: false,
    createdAt: new Date().toISOString(),
  };
  state.items.push(newItem);
  if (input) input.value = "";
  includeReminder = false;
  await saveState();
  render();
}

async function toggleComplete(id: string) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.isCompleted = !item.isCompleted;
  if (item.isCompleted && activeAlertItemId === id) {
    activeAlertItemId = null;
    isAlertWaking = false;
  }
  await saveState();
  render();
}

async function commitEdit() {
  if (!editingId) return;
  const item = state.items.find((i) => i.id === editingId);
  const trimmed = editTitle.trim();
  if (item && trimmed) {
    item.title = trimmed;
    const nextISO = editIncludeReminder ? combineDateAndHHMM(selectedDate, editHHMM) : null;
    if (nextISO !== item.reminderISO) {
      item.reminderISO = nextISO;
      item.hasTriggeredReminder = false;
    }
    await saveState();
  }
  editingId = null;
  render();
}

async function checkReminders() {
  const now = Date.now();
  let triggeredAny = false;
  for (const item of state.items) {
    if (item.isCompleted || item.hasTriggeredReminder || !item.reminderISO) continue;
    const due = new Date(item.reminderISO).getTime();
    const delta = now - due;
    if (delta >= 0 && delta <= 10 * 60 * 1000) {
      item.hasTriggeredReminder = true;
      activeAlertItemId = item.id;
      triggeredAny = true;
      void fireNotification(item);
    }
  }
  if (triggeredAny) {
    await saveState();
    wakeForReminder();
    render();
  }
}

async function fireNotification(item: MemoItem) {
  const t = getStrings(state.lang);
  if (isTauri) {
    try {
      let granted = await isPermissionGranted();
      if (!granted) {
        const res = await requestPermission();
        granted = res === "granted";
      }
      if (granted) {
        sendNotification({ title: t.reminderTitle, body: item.title });
      }
    } catch {
      // ignore
    }
  }
}

function wakeForReminder() {
  if (alertWakeTimer) window.clearTimeout(alertWakeTimer);
  isAlertWaking = true;
  selectedDate = new Date();
  selectedDate.setHours(0, 0, 0, 0);
  updateGlassClass();

  alertWakeTimer = window.setTimeout(() => {
    isAlertWaking = false;
    updateGlassClass();
  }, 8000);
}

async function init() {
  await loadState();
  await applyPinMode();
  render();

  document.body.addEventListener("mouseenter", () => {
    isHovered = true;
    updateGlassClass();
  });
  document.body.addEventListener("mouseleave", () => {
    isHovered = false;
    updateGlassClass();
  });

  if (isTauri) {
    const win = getCurrentWindow();
    void win.onFocusChanged(({ payload: focused }) => {
      isFocused = focused;
      updateGlassClass();
    });
    void listen("tray-toggle-pin", async () => {
      state.isPinned = !state.isPinned;
      await applyPinMode();
      await saveState();
      render();
    });
  } else {
    window.addEventListener("focus", () => {
      isFocused = true;
      updateGlassClass();
    });
    window.addEventListener("blur", () => {
      isFocused = false;
      updateGlassClass();
    });
  }

  // Check reminders every 5 seconds & rollover day every minute
  window.setInterval(() => void checkReminders(), 5000);
  let lastToday = toDayKey(new Date());
  window.setInterval(() => {
    const curToday = toDayKey(new Date());
    if (curToday !== lastToday) {
      const wasOnOldToday = toDayKey(selectedDate) === lastToday;
      lastToday = curToday;
      if (wasOnOldToday) {
        selectedDate = new Date();
        selectedDate.setHours(0, 0, 0, 0);
      }
      render();
    }
  }, 60_000);
}

void init();
