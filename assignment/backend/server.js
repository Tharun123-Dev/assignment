require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const User = require('./models/User');
const Task = require('./models/Task');
const auth = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Register
app.post('/api/v1/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'missing fields' });
    if (await User.findOne({ email })) return res.status(400).json({ error: 'email exists' });
    const user = await User.create({ name, email, password });
    const token = user.generateToken();
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Login
app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'missing fields' });
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'invalid credentials' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(400).json({ error: 'invalid credentials' });
    const token = user.generateToken();
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Create task (protected)
app.post('/api/v1/tasks', auth, async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ error: 'title required' });
    const task = await Task.create({ title, description, owner: req.user.id });
    res.status(201).json(task);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Read tasks
app.get('/api/v1/tasks', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { owner: req.user.id };
    const tasks = await Task.find(filter).populate('owner', 'name email');
    res.json(tasks);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Update task
app.put('/api/v1/tasks/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'not found' });
    if (task.owner.toString() !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    Object.assign(task, req.body);
    await task.save();
    res.json(task);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Delete task
app.delete('/api/v1/tasks/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'not found' });
    if (task.owner.toString() !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    await task.remove();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Start server
const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => app.listen(PORT, () => console.log('Server running on', PORT)))
  .catch(err => console.error('DB error', err));
