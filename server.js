require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 8080;

// Update this origin/port if VS Code Live Server runs on a different port on your computer
const FRONTEND_ORIGIN = ['http://127.0.0.1:5500', 'http://localhost:5500'];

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

// Forgot password route (generates a one-time reset token logged to the server console)
app.post('/api/forgot-password', (req, res) => {
  try {
    const { email } = req.body || {};

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        message: 'Email is required.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.'
      });
    }

    const user = db
      .prepare('SELECT id, email FROM Users WHERE email = ?')
      .get(cleanEmail);

    if (user) {
      // Invalidate any previous unused reset tokens for this user
      db.prepare('UPDATE PasswordResets SET used = 1 WHERE user_id = ? AND used = 0').run(
        user.id
      );

      // Generate a secure random token and store only its SHA-256 hash
      const resetToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

      // Token expires in 15 minutes
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      db.prepare(
        'INSERT INTO PasswordResets (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
      ).run(user.id, tokenHash, expiresAt);

      // Local development delivery (replace with an email service in production)
      console.log('--- Password Reset Token (valid for 15 minutes) ---');
      console.log(`Email: ${user.email}`);
      console.log(`Token: ${resetToken}`);
      console.log('---------------------------------------------------');
    }

    // Always return a generic message so account existence is not exposed
    return res.status(200).json({
      message:
        'If an account with that email exists, a reset token has been generated. Check the server terminal to copy it.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Reset password route (verifies one-time token and updates password_hash)
app.post('/api/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    if (typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({
        message: 'Reset token is required.'
      });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({
        message: 'New password must be at least 8 characters long.'
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token.trim())
      .digest('hex');

    const resetRow = db
      .prepare(
        'SELECT id, user_id, expires_at, used FROM PasswordResets WHERE token_hash = ?'
      )
      .get(tokenHash);

    if (
      !resetRow ||
      resetRow.used !== 0 ||
      new Date(resetRow.expires_at).getTime() <= Date.now()
    ) {
      return res.status(400).json({
        message: 'Invalid or expired reset token.'
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password and mark token(s) used atomically
    const resetTransaction = db.transaction(() => {
      db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(
        newPasswordHash,
        resetRow.user_id
      );
      db.prepare('UPDATE PasswordResets SET used = 1 WHERE user_id = ?').run(
        resetRow.user_id
      );
    });

    resetTransaction();

    return res.status(200).json({
      message: 'Password reset successfully. You can now log in.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Helper to validate and clean a single task object
function validateTaskInput(task) {
  if (!task || typeof task !== 'object') {
    return { error: 'Each task must be an object.' };
  }

  if (typeof task.title !== 'string' || !task.title.trim()) {
    return { error: 'Task title is required and cannot be empty.' };
  }

  if (
    task.description !== undefined &&
    task.description !== null &&
    typeof task.description !== 'string'
  ) {
    return { error: 'Task description must be a string.' };
  }

  return {
    title: task.title.trim(),
    description: typeof task.description === 'string' ? task.description.trim() : null
  };
}

// Add one or multiple tasks route
app.post('/api/tasks', (req, res) => {
  try {
    // Check if the user is logged in
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.'
      });
    }

    const body = req.body || {};
    const insertStmt = db.prepare(
      'INSERT INTO Tasks (user_id, title, description) VALUES (?, ?, ?)'
    );
    const selectStmt = db.prepare(
      'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE id = ?'
    );

    // Handle multiple tasks when "tasks" is provided
    if (body.tasks !== undefined) {
      if (!Array.isArray(body.tasks) || body.tasks.length === 0) {
        return res.status(400).json({
          message: 'Please provide a non-empty array of tasks.'
        });
      }

      // Validate every task before inserting
      const cleanTasks = [];
      for (let i = 0; i < body.tasks.length; i++) {
        const validated = validateTaskInput(body.tasks[i]);
        if (validated.error) {
          return res.status(400).json({
            message: `Task at index ${i}: ${validated.error}`
          });
        }
        cleanTasks.push(validated);
      }

      // Insert all tasks inside a transaction (all succeed or all roll back)
      const insertMany = db.transaction((items) => {
        const created = [];
        for (const item of items) {
          const result = insertStmt.run(req.session.userId, item.title, item.description);
          created.push(selectStmt.get(result.lastInsertRowid));
        }
        return created;
      });

      const createdTasks = insertMany(cleanTasks);

      return res.status(201).json({
        message: 'Tasks created successfully.',
        tasks: createdTasks
      });
    }

    // Handle a single task request
    const validated = validateTaskInput(body);
    if (validated.error) {
      return res.status(400).json({
        message: validated.error
      });
    }

    const result = insertStmt.run(
      req.session.userId,
      validated.title,
      validated.description
    );
    const newTask = selectStmt.get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Task created successfully.',
      task: newTask
    });
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Get all tasks for the logged-in user (newest first)
app.get('/api/tasks', (req, res) => {
  try {
    // Check if the user is logged in
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.'
      });
    }

    // Fetch only tasks owned by the logged-in user, sorted newest first
    const tasks = db
      .prepare(
        'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE user_id = ? ORDER BY created_at DESC, id DESC'
      )
      .all(req.session.userId);

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Allowed status values for updating a task
const ALLOWED_STATUSES = ['Pending', 'In Progress', 'Completed'];

// Update one task owned by the logged-in user
app.put('/api/tasks/:id', (req, res) => {
  try {
    // Check if the user is logged in
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.'
      });
    }

    // Validate that the task ID in the URL is a positive integer
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        message: 'Invalid task ID.'
      });
    }

    const body = req.body || {};

    // Reuse task input validation for title and description
    const validated = validateTaskInput(body);
    if (validated.error) {
      return res.status(400).json({
        message: validated.error
      });
    }

    // Validate that status is one of the three allowed values
    if (
      typeof body.status !== 'string' ||
      !ALLOWED_STATUSES.includes(body.status.trim())
    ) {
      return res.status(400).json({
        message: 'Status must be Pending, In Progress, or Completed.'
      });
    }

    const cleanStatus = body.status.trim();

    // Update only if both task ID and logged-in user ID match
    const result = db
      .prepare(
        'UPDATE Tasks SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?'
      )
      .run(
        validated.title,
        validated.description,
        cleanStatus,
        taskId,
        req.session.userId
      );

    // If no row was updated, the task does not exist or belongs to another user
    if (result.changes === 0) {
      return res.status(404).json({
        message: 'Task not found.'
      });
    }

    // Fetch and return the updated task
    const updatedTask = db
      .prepare(
        'SELECT id, user_id, title, description, status, created_at FROM Tasks WHERE id = ? AND user_id = ?'
      )
      .get(taskId, req.session.userId);

    return res.status(200).json({
      message: 'Task updated successfully.',
      task: updatedTask
    });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Delete one task owned by the logged-in user
app.delete('/api/tasks/:id', (req, res) => {
  try {
    // Check if the user is logged in
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.'
      });
    }

    // Validate that the task ID in the URL is a positive integer
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        message: 'Invalid task ID.'
      });
    }

    // Delete only if both task ID and logged-in user ID match
    const result = db
      .prepare('DELETE FROM Tasks WHERE id = ? AND user_id = ?')
      .run(taskId, req.session.userId);

    // If no row was deleted, the task does not exist or belongs to another user
    if (result.changes === 0) {
      return res.status(404).json({
        message: 'Task not found.'
      });
    }

    return res.status(200).json({
      message: 'Task deleted successfully.'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({
      message: 'An unexpected server error occurred.'
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
