# Work Summary — Student Task Manager

This document summarizes all technical work completed so far in the `student-task-manager` repository.

---

## 1. Documentation (`README.md`)
- Created project documentation in `README.md` covering:
  - Project overview and **planned** features
  - Technology stack (`HTML`, `CSS`, `JavaScript`, `Node.js`, `Express.js`, `SQLite` with `better-sqlite3`, `bcryptjs`, `express-session`, `dotenv`, `cors`)
  - Exact project folder structure (`public/` for frontend files, root for backend/config)
  - Database schema (`Users` and `Tasks` tables) and one-to-many relationship
  - Application workflow (registration → login → protected dashboard → task management → logout)
  - Planned API endpoints (`/api/register`, `/api/login`, `/api/logout`, `/api/me`, `/api/tasks`, `/api/tasks/:id`)
  - Environment variables (`PORT=3000`, `SESSION_SECRET`)
  - Installation commands, `node server.js` startup, and Live Server CORS guidance
  - **Security Considerations** (password hashing, `httpOnly` sessions, session-based ownership, parameterized SQLite queries, input validation/XSS prevention, strict CORS origin, and `.gitignore` protection)
  - Basic Git/GitHub workflow, development phases, and testing checklist

---

## 2. Database Setup (`db.js`)
- Implemented the SQLite database module in `db.js` using CommonJS (`require`):
  - Uses `path.join(__dirname, 'student_tasks.db')` to resolve the database path relative to the project root
  - Opens/creates `student_tasks.db` with `better-sqlite3`
  - Enables foreign key enforcement via `db.pragma('foreign_keys = ON')`
  - Creates the `Users` table (`id`, `name`, `email`, `password_hash`) and `Tasks` table (`id`, `user_id`, `title`, `description`, `status`, `created_at`) using `CREATE TABLE IF NOT EXISTS`
  - Logs confirmation messages for the database connection and table setup
  - Exports the `db` connection via `module.exports = db`

---

## 3. Backend Server Setup (`server.js`)
- Implemented the Express server in `server.js` using CommonJS (`require`):
  - Loads environment variables with `require('dotenv').config()`
  - Imports `express`, `cors`, `express-session`, and the existing `./db` connection
  - Configures middleware in order before routes:
    1. `cors` with `FRONTEND_ORIGIN` (`http://127.0.0.1:5500`, clearly marked for easy port updates) and `credentials: true`
    2. `express.json()` for parsing JSON request bodies
    3. `express-session` using `process.env.SESSION_SECRET`, `httpOnly: true`, `sameSite: 'lax'`, and `secure: false`
  - Added a `GET /api/health` route returning a JSON status confirmation
  - Configured `app.listen` on `process.env.PORT || 3000` with a startup console log

---

## 4. Version Control & GitHub Push
- Added remote `origin` pointing to `https://github.com/spmaniusa-hub/student-task-manager.git`
- Committed 14 files on branch `main` (commit `920754c`), including `.env.example`, `.gitignore`, `README.md`, `README_Somya.md`, `db.js`, `notes.txt`, `notes1.txt`, `package.json`, `package-lock.json`, `public/*`, and `server.js`
- Verified `.gitignore` excludes `node_modules/`, `.env`, and `*.db`
- Pushed `main` to `origin/main`

---

## 5. Activity & Work Logs (`PROMPTS.md`, `WORK.md`)
- Created `PROMPTS.md` recording the sequence of prompts and actions taken
- Created `WORK.md` summarizing all completed deliverables

> **Note:** `server.js`, `PROMPTS.md`, and `WORK.md` were created/updated after commit `920754c` and have not yet been committed or pushed to GitHub.
