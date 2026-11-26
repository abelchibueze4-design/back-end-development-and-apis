import express from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import * as db from './utils/db.js';
import { authenticate } from './middleware/authenticate.js';
import { authorizeModification } from './middleware/authorize.js';

const app = express();
app.use(helmet());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Find a user whether ids in users.json are numbers or strings
const resolveUser = (userId) =>
  db.findById(userId) || db.findById(Number(userId)) || db.findById(String(userId));

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const user = db.findByUsername(username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

    const stored =
    user.password ?? user.passwordHash ?? user.hashedPassword ?? user.hash ?? '';

  const isPasswordValid = String(stored).startsWith('$2')
    ? await bcrypt.compare(password, stored)
    : password === stored;

  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  return res.status(200).json({ token });
});

// GET /api/watchlist/:userId
app.get('/api/watchlist/:userId', authenticate, (req, res) => {
  const user = resolveUser(req.params.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const watchlist = db.getWatchlist(user.id);
  return res.status(200).json(watchlist);
});

// POST /api/watchlist/:userId/movies
app.post('/api/watchlist/:userId/movies', authenticate, authorizeModification, (req, res) => {
  const user = resolveUser(req.params.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const movie = db.addMovie(user.id, req.body || {});
  return res.status(201).json(movie);
});

// PUT /api/watchlist/:userId/movies/:movieId
app.put('/api/watchlist/:userId/movies/:movieId', authenticate, authorizeModification, (req, res) => {
  const user = resolveUser(req.params.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const movieId = Number(req.params.movieId);
  const updated = db.updateMovie(user.id, movieId, req.body || {});
  if (!updated) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  return res.status(200).json(updated);
});

// DELETE /api/watchlist/:userId/movies/:movieId
app.delete('/api/watchlist/:userId/movies/:movieId', authenticate, authorizeModification, (req, res) => {
  const user = resolveUser(req.params.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const movieId = Number(req.params.movieId);
  const deleted = db.deleteMovie(user.id, movieId);
  if (!deleted) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  return res.status(200).json({ message: 'Movie removed.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});