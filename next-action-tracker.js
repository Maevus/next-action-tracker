const THREADS = {
  career:  { label: "Career",     color: "var(--thread-career)" },
  teach:   { label: "Teaching",   color: "var(--thread-teach)" },
  build:   { label: "Build",      color: "var(--thread-build)" },
  consult: { label: "Consulting", color: "var(--thread-consult)" },
  life:    { label: "Life",       color: "var(--ink-dim)" },
};
const API = "/api/state";

let state = { active: [], done: [] };
// active: [{id, text, thread}]  — index 0 is "now"
// done:   [{id, text, thread, ts}]

async function load() {
  try {
    const r = await fetch(API);
    if (r.ok) {
      const data = await r.json();
      if (data && Array.isArray(data.active)) state = data;
    }
  } catch (e) { /* server unreachable; start empty */ }
  render();
}
let saveTimer = null;
async function save() {
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });
    if (r.ok) flash();
  } catch (e) { console.error("save failed", e); }
}
function flash() {
  const f = document.getElementById("flash");
  f.classList.add("show");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => f.classList.remove("show"), 1100);
}
const uid = () => Math.random().toString(36).slice(2, 9);

function addTask(text, thread) {
  text = text.trim();
  if (!text) return;
  state.active.push({ id: uid(), text, thread });
  save(); render();
}
function completeNow() {
  if (!state.active.length) return;
  const t = state.active.shift();
  state.done.unshift({ ...t, ts: Date.now() });
  if (state.done.length > 50) state.done = state.done.slice(0, 50);
  save(); render();
}
function swapNow() {
  if (state.active.length < 2) return;
  const t = state.active.shift();
  state.active.push(t);
  save(); render();
}
function pushNowToLater() {
  if (state.active.length < 2) return;
  const t = state.active.shift();
  state.active.splice(Math.min(2, state.active.length), 0, t);
  save(); render();
}
function promoteToNow(id) {
  const i = state.active.findIndex(t => t.id === id);
  if (i > 0) { const [t] = state.active.splice(i, 1); state.active.unshift(t); save(); render(); }
}
function deleteTask(id) {
  state.active = state.active.filter(t => t.id !== id);
  save(); render();
}
function restoreDone(id) {
  const i = state.done.findIndex(t => t.id === id);
  if (i >= 0) { const [t] = state.done.splice(i, 1); delete t.ts; state.active.push(t); save(); render(); }
}
function threadTag(thread, mini) {
  if (!thread || !THREADS[thread]) return "";
  const t = THREADS[thread];
  if (mini) return `<span class="thread-mini" style="color:${t.color}">${t.label}</span>`;
  return `<span class="thread-tag" style="background:${t.color}22;color:${t.color}">${t.label}</span>`;
}

function render() {
  const now = state.active[0];
  const taskEl = document.getElementById("nowTask");
  const threadEl = document.getElementById("nowThread");
  const actionsEl = document.getElementById("nowActions");
  const swapBtn = document.getElementById("btnSwap");
  const laterBtn = document.getElementById("btnLater");

  if (now) {
    taskEl.textContent = now.text;
    taskEl.classList.remove("empty");
    threadEl.innerHTML = threadTag(now.thread, false);
    actionsEl.style.display = "flex";
    const hasMore = state.active.length > 1;
    swapBtn.style.display = hasMore ? "" : "none";
    laterBtn.style.display = hasMore ? "" : "none";
  } else {
    taskEl.textContent = "Nothing queued. Add something below, or pick from later.";
    taskEl.classList.add("empty");
    threadEl.innerHTML = "";
    actionsEl.style.display = "none";
  }

  const later = state.active.slice(1);
  const list = document.getElementById("laterList");
  const emptyNote = document.getElementById("laterEmpty");
  document.getElementById("laterCount").textContent = later.length ? `${later.length}` : "";
  list.innerHTML = "";
  if (!later.length) {
    emptyNote.style.display = "block";
  } else {
    emptyNote.style.display = "none";
    later.forEach(t => {
      const li = document.createElement("li");
      li.className = "item";
      const color = t.thread && THREADS[t.thread] ? THREADS[t.thread].color : "var(--ink-faint)";
      li.innerHTML = `
        <span class="dot" style="background:${color}"></span>
        <span class="text">${escapeHtml(t.text)} ${threadTag(t.thread, true)}</span>
        <span class="row-actions">
          <button data-act="promote" data-id="${t.id}" title="Make this the now">↑ now</button>
          <button data-act="delete" data-id="${t.id}" title="Remove">✕</button>
        </span>`;
      list.appendChild(li);
    });
  }

  const done = state.done;
  document.getElementById("doneSummary").textContent = `Done${done.length ? " (" + done.length + ")" : ""} ▾`;
  const doneList = document.getElementById("doneList");
  doneList.innerHTML = done.length
    ? done.map(t => `<div class="done-item"><span>${escapeHtml(t.text)}</span><button data-act="restore" data-id="${t.id}">undo</button></div>`).join("")
    : `<div class="empty-note">Nothing done yet. The first ✓ feels good.</div>`;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// events
document.getElementById("btnAdd").addEventListener("click", () => {
  const inp = document.getElementById("captureInput");
  const sel = document.getElementById("captureThread");
  addTask(inp.value, sel.value);
  inp.value = ""; inp.focus();
});
document.getElementById("captureInput").addEventListener("keydown", e => {
  if (e.key === "Enter") document.getElementById("btnAdd").click();
});
document.getElementById("btnDone").addEventListener("click", completeNow);
document.getElementById("btnSwap").addEventListener("click", swapNow);
document.getElementById("btnLater").addEventListener("click", pushNowToLater);

document.getElementById("laterList").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const id = b.dataset.id;
  if (b.dataset.act === "promote") promoteToNow(id);
  if (b.dataset.act === "delete") deleteTask(id);
});
document.getElementById("doneList").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.act === "restore") restoreDone(b.dataset.id);
});

load();
