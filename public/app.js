const POLL_INTERVAL_MS = 20000;

let state = { countdown: { label: '', targetDateTime: null }, categories: [] };
let countdownTimer = null;

async function fetchState() {
  const res = await fetch('/api/state');
  state = await res.json();
  renderCountdownLabel();
  renderCategories();
  renderModalLists();
}

async function apiCall(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Something went wrong');
    return null;
  }
  state = await res.json();
  renderCountdownLabel();
  renderCategories();
  renderModalLists();
  return state;
}

// ---------- Countdown ----------

function renderCountdownLabel() {
  document.getElementById('countdownLabel').textContent = state.countdown.label || 'Countdown';
}

function tickCountdown() {
  const target = new Date(state.countdown.targetDateTime).getTime();
  const now = Date.now();
  let diff = target - now;
  const clockEl = document.querySelector('.countdown-clock');

  if (isNaN(target)) return;

  if (diff <= 0) {
    diff = 0;
    clockEl.classList.add('expired');
  } else {
    clockEl.classList.remove('expired');
  }

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  document.getElementById('cd-days').textContent = String(days).padStart(2, '0');
  document.getElementById('cd-hours').textContent = String(hours).padStart(2, '0');
  document.getElementById('cd-mins').textContent = String(mins).padStart(2, '0');
  document.getElementById('cd-secs').textContent = String(secs).padStart(2, '0');
}

// ---------- Main display: categories ----------

function renderCategories() {
  const container = document.getElementById('categories');
  container.innerHTML = '';

  state.categories.forEach((cat) => {
    const pending = cat.todos.filter((t) => !t.done);
    const done = cat.todos.filter((t) => t.done);

    const el = document.createElement('div');
    el.className = 'category';
    el.innerHTML = `
      <div class="category-header">
        <h2>${escapeHtml(cat.name)}</h2>
        <div class="category-counts">
          <b>${cat.counts.total}</b> total &middot;
          <b>${cat.counts.pending}</b> pending &middot;
          <b>${cat.counts.done}</b> done
        </div>
      </div>
      <div class="category-body">
        <div class="col todo-col">
          <h3>To Do</h3>
          <ul>
            ${pending.length ? pending.map(todoLi).join('') : '<li class="empty-hint" style="cursor:default;background:none;border:none;">Nothing pending</li>'}
          </ul>
        </div>
        <div class="col done-col">
          <h3>Done</h3>
          <ul>
            ${done.length ? done.map(todoLi).join('') : '<li class="empty-hint" style="cursor:default;background:none;border:none;">Nothing done yet</li>'}
          </ul>
        </div>
      </div>
    `;
    container.appendChild(el);
  });

  container.querySelectorAll('li[data-todo-id]').forEach((li) => {
    li.addEventListener('click', () => {
      const id = li.getAttribute('data-todo-id');
      const done = li.getAttribute('data-done') === 'true';
      apiCall(`/api/todos/${id}`, 'PATCH', { done: !done });
    });
  });
}

function todoLi(todo) {
  return `<li data-todo-id="${todo.id}" data-done="${todo.done}">${escapeHtml(todo.text)}</li>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Modal: edit ----------

const modalOverlay = document.getElementById('modalOverlay');

function openModal() {
  const dt = new Date(state.countdown.targetDateTime);
  document.getElementById('labelInput').value = state.countdown.label || '';
  document.getElementById('targetInput').value = toLocalDatetimeInputValue(dt);
  renderModalLists();
  modalOverlay.classList.remove('hidden');
}

function closeModal() {
  modalOverlay.classList.add('hidden');
}

function toLocalDatetimeInputValue(date) {
  if (isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderModalLists() {
  // Category management
  const catList = document.getElementById('categoryManageList');
  catList.innerHTML = state.categories.map((cat) => `
    <div class="manage-row">
      <input type="text" class="name" value="${escapeHtml(cat.name)}" data-cat-rename="${cat.id}" style="background:transparent;border:none;color:inherit;font-size:1rem;padding:0.2rem;" />
      <button class="danger-btn" data-cat-delete="${cat.id}">Delete</button>
    </div>
  `).join('') || '<p class="tiny-note">No categories yet.</p>';

  catList.querySelectorAll('[data-cat-rename]').forEach((input) => {
    input.addEventListener('change', () => {
      apiCall(`/api/categories/${input.getAttribute('data-cat-rename')}`, 'PATCH', { name: input.value.trim() });
    });
  });
  catList.querySelectorAll('[data-cat-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-cat-delete');
      const cat = state.categories.find((c) => c.id === id);
      if (confirm(`Delete category "${cat.name}" and all its todos?`)) {
        apiCall(`/api/categories/${id}`, 'DELETE');
      }
    });
  });

  // Todo category select
  const select = document.getElementById('todoCategorySelect');
  const prevValue = select.value;
  select.innerHTML = state.categories.map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`).join('');
  if (prevValue && state.categories.some((c) => c.id === prevValue)) select.value = prevValue;

  // Manage todos list
  const todoList = document.getElementById('todoManageList');
  const rows = [];
  state.categories.forEach((cat) => {
    cat.todos.forEach((todo) => {
      rows.push(`
        <div class="manage-row">
          <span class="name ${todo.done ? 'done-text' : ''}">${escapeHtml(cat.name)}: ${escapeHtml(todo.text)}</span>
          <button class="danger-btn" data-todo-delete="${todo.id}">Delete</button>
        </div>
      `);
    });
  });
  todoList.innerHTML = rows.join('') || '<p class="tiny-note">No todos yet.</p>';

  todoList.querySelectorAll('[data-todo-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      apiCall(`/api/todos/${btn.getAttribute('data-todo-delete')}`, 'DELETE');
    });
  });
}

document.getElementById('editBtn').addEventListener('click', openModal);
document.getElementById('closeModalBtn').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

document.getElementById('saveCountdownBtn').addEventListener('click', () => {
  const label = document.getElementById('labelInput').value.trim();
  const localVal = document.getElementById('targetInput').value;
  if (!localVal) return alert('Please pick a date & time');
  const targetDateTime = new Date(localVal).toISOString();
  apiCall('/api/countdown', 'PUT', { label, targetDateTime });
});

document.getElementById('addCategoryBtn').addEventListener('click', () => {
  const input = document.getElementById('newCategoryInput');
  if (!input.value.trim()) return;
  apiCall('/api/categories', 'POST', { name: input.value.trim() });
  input.value = '';
});

document.getElementById('addTodoBtn').addEventListener('click', () => {
  const catId = document.getElementById('todoCategorySelect').value;
  const input = document.getElementById('newTodoInput');
  if (!catId) return alert('Add a category first');
  if (!input.value.trim()) return;
  apiCall(`/api/categories/${catId}/todos`, 'POST', { text: input.value.trim() });
  input.value = '';
});

// ---------- Hourly chime ----------

const muteBtn = document.getElementById('muteBtn');
const muteCheckbox = document.getElementById('muteCheckbox');
const soundBanner = document.getElementById('soundBanner');
let audioUnlocked = false;

function refreshMuteUI() {
  const muted = Sounds.isMuted();
  muteBtn.textContent = muted ? '🔇' : '🔊';
  muteBtn.title = muted ? 'Unmute hourly chime' : 'Mute hourly chime';
  muteCheckbox.checked = muted;
}

function setMuted(val) {
  Sounds.setMuted(val);
  refreshMuteUI();
}

muteBtn.addEventListener('click', () => setMuted(!Sounds.isMuted()));
muteCheckbox.addEventListener('change', () => setMuted(muteCheckbox.checked));
document.getElementById('testChimeBtn').addEventListener('click', () => {
  Sounds.unlock();
  Sounds.playRandom();
});

function unlockAudioOnce() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  Sounds.unlock();
  soundBanner.classList.add('hidden');
}
document.body.addEventListener('click', unlockAudioOnce, { once: true });
document.body.addEventListener('keydown', unlockAudioOnce, { once: true });

// Show the "click to enable sound" hint if the page has been sitting idle
// (browsers block audio until there's been a user gesture on the page).
setTimeout(() => {
  if (!audioUnlocked) soundBanner.classList.remove('hidden');
}, 4000);

function scheduleHourlyChime() {
  const now = new Date();
  const next = new Date(now);
  next.setHours(now.getHours() + 1, 0, 0, 0);
  const delay = next.getTime() - now.getTime();
  setTimeout(() => {
    Sounds.playRandom();
    scheduleHourlyChime();
  }, delay);
}

// ---------- Init ----------

refreshMuteUI();

fetchState().then(() => {
  tickCountdown();
  setInterval(tickCountdown, 1000);
});

setInterval(fetchState, POLL_INTERVAL_MS);
scheduleHourlyChime();
