const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, contact, password } = req.body || {};

    // Validate payload to avoid 500s from missing fields
    if (!username || !email || !contact || !password) {
      return res.status(400).json({ msg: 'All fields (username, email, contact, password) are required' });
    }

    if (typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ msg: 'Invalid email' });
    }

    // Ensure password is present
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ msg: 'Password must be at least 6 characters' });
    }

    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = new User({ username, email, contact, password: hashedPassword });
    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1h' }
    );

    return res.json({
      token,
      user: { id: newUser._id, username, email, contact }
    });
  } catch (err) {
    console.error('Register error:', err);

    // Mongoose duplicate key errors show up as 500 currently; convert to 400
    if (err && err.code === 11000) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    return res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ msg: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1h' }
    );

    return res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, contact: user.contact }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Check session
router.get('/check-session', (req, res) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.json({ logged_in: false });

  try {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    return res.json({ logged_in: true });
  } catch {
    return res.json({ logged_in: false });
  }
});

module.exports = router;

