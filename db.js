const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'data', 'db.json');

function read() {
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw);
}

function write(data) {
  // Write to a temp file then rename, so a crash mid-write can't corrupt the db.
  const tmpPath = DB_PATH + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
  fs.renameSync(tmpPath, DB_PATH);
}

function withCounts(data) {
  return {
    countdown: data.countdown,
    categories: data.categories.map((cat) => {
      const total = cat.todos.length;
      const done = cat.todos.filter((t) => t.done).length;
      return {
        ...cat,
        counts: { total, done, pending: total - done },
      };
    }),
  };
}

function getState() {
  return withCounts(read());
}

function setCountdown({ label, targetDateTime }) {
  const data = read();
  if (typeof label === 'string') data.countdown.label = label;
  if (typeof targetDateTime === 'string') data.countdown.targetDateTime = targetDateTime;
  write(data);
  return getState();
}

function addCategory(name) {
  const data = read();
  data.categories.push({ id: crypto.randomUUID(), name, todos: [] });
  write(data);
  return getState();
}

function renameCategory(id, name) {
  const data = read();
  const cat = data.categories.find((c) => c.id === id);
  if (!cat) throw new Error('Category not found');
  cat.name = name;
  write(data);
  return getState();
}

function deleteCategory(id) {
  const data = read();
  data.categories = data.categories.filter((c) => c.id !== id);
  write(data);
  return getState();
}

function addTodo(categoryId, text) {
  const data = read();
  const cat = data.categories.find((c) => c.id === categoryId);
  if (!cat) throw new Error('Category not found');
  cat.todos.push({
    id: crypto.randomUUID(),
    text,
    done: false,
    createdAt: new Date().toISOString(),
  });
  write(data);
  return getState();
}

function updateTodo(todoId, changes) {
  const data = read();
  for (const cat of data.categories) {
    const todo = cat.todos.find((t) => t.id === todoId);
    if (todo) {
      if (typeof changes.done === 'boolean') todo.done = changes.done;
      if (typeof changes.text === 'string') todo.text = changes.text;
      write(data);
      return getState();
    }
  }
  throw new Error('Todo not found');
}

function deleteTodo(todoId) {
  const data = read();
  for (const cat of data.categories) {
    const idx = cat.todos.findIndex((t) => t.id === todoId);
    if (idx !== -1) {
      cat.todos.splice(idx, 1);
      write(data);
      return getState();
    }
  }
  throw new Error('Todo not found');
}

module.exports = {
  getState,
  setCountdown,
  addCategory,
  renameCategory,
  deleteCategory,
  addTodo,
  updateTodo,
  deleteTodo,
};
