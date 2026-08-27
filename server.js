const express = require('express');
const os = require('os');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5170;

app.use(express.json());
app.use(express.static('public'));

app.get('/api/state', (req, res) => {
  res.json(db.getState());
});

app.put('/api/countdown', (req, res) => {
  const { label, targetDateTime } = req.body;
  res.json(db.setCountdown({ label, targetDateTime }));
});

app.post('/api/categories', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'name required' });
  res.json(db.addCategory(name.trim()));
});

app.patch('/api/categories/:id', (req, res) => {
  try {
    res.json(db.renameCategory(req.params.id, req.body.name));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

app.delete('/api/categories/:id', (req, res) => {
  res.json(db.deleteCategory(req.params.id));
});

app.post('/api/categories/:id/todos', (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'text required' });
  try {
    res.json(db.addTodo(req.params.id, text.trim()));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

app.patch('/api/todos/:id', (req, res) => {
  try {
    res.json(db.updateTodo(req.params.id, req.body));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

app.delete('/api/todos/:id', (req, res) => {
  try {
    res.json(db.deleteTodo(req.params.id));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  const lanIps = [];
  for (const iface of Object.values(nets)) {
    for (const addr of iface || []) {
      if (addr.family === 'IPv4' && !addr.internal) lanIps.push(addr.address);
    }
  }
  console.log(`\nDigger Sim Countdown running:`);
  console.log(`  Local:  http://localhost:${PORT}`);
  lanIps.forEach((ip) => console.log(`  LAN:    http://${ip}:${PORT}`));
  console.log('');
});
