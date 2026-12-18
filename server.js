require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Update this origin/port if VS Code Live Server runs on a different port on your computer
const FRONTEND_ORIGIN = 'http://127.0.0.1:5500';

// Middleware (configured before routes)
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true
  })
);

app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    }
  })
);

// Health-check route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Student Task Manager backend server is running.'
  });
});

// User registration route
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // Check that all required fields are provided
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'Name, email, and password are required.'
      });
    }

    // Clean up name and email
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({
        message: 'Name, email, and password cannot be empty.'
      });
    }

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.'
      });
    }

    // Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long.'
      });
    }

    // Check if email is already registered (better-sqlite3 queries are synchronous)
    const existingUser = db
      .prepare('SELECT id FROM Users WHERE email = ?')
      .get(cleanEmail);

    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.'
      });
    }

    // Hash the password before saving
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert the new user using a parameterized query
    const result = db
      .prepare('INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(cleanName, cleanEmail, passwordHash);

    return res.status(201).json({
      message: 'User registered successfully.',
      user: {
        id: result.lastInsertRowid,
        name: cleanName,
        email: cleanEmail
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// User login route
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // Validate that email and password are provided as strings
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    // Clean up email
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({
        message: 'Email and password cannot be empty.'
      });
    }

    // Find the user by email using a parameterized query
    const user = db
      .prepare('SELECT id, name, email, password_hash FROM Users WHERE email = ?')
      .get(cleanEmail);

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    // Compare the entered password with the stored password_hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    // Regenerate the session to prevent session fixation attacks
    req.session.regenerate((err) => {
      if (err) {
        console.error('Session regeneration error:', err);
        return res.status(500).json({
          message: 'An unexpected server error occurred.'
        });
      }

      // Store the user's ID in the new session
      req.session.userId = user.id;

      // Explicitly save the session before sending the response
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error:', saveErr);
          return res.status(500).json({
            message: 'An unexpected server error occurred.'
          });
        }

        return res.status(200).json({
          message: 'Login successful.',
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          }
        });
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Get current logged-in user route
app.get('/api/me', (req, res) => {
  try {
    // Check if the user has an active session
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.'
      });
    }

    // Fetch the user without password_hash using a parameterized query
    const user = db
      .prepare('SELECT id, name, email FROM Users WHERE id = ?')
      .get(req.session.userId);

    // If the user no longer exists, destroy the invalid session
    if (!user) {
      return req.session.destroy((err) => {
        if (err) {
          console.error('Session destroy error:', err);
        }
        return res.status(401).json({
          message: 'Invalid session. Please log in again.'
        });
      });
    }

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Logout user route
app.post('/api/logout', (req, res) => {
  // Destroy the session on the server
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({
        message: 'Failed to log out.'
      });
    }

    // Clear the session cookie in the browser using matching options
    res.clearCookie('connect.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    });

    return res.status(200).json({
      message: 'Logout successful.'
    });
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
