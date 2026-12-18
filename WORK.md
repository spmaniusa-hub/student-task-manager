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
  - Added `POST /api/register` in `server.js`:
    - Validates `name`, `email`, and `password` (strings, non-empty, valid email format, password ≥ 8 characters)
    - Trims `name` and trims/lowercases `email`
    - Checks for duplicate email (`409` if already registered)
    - Hashes password with `bcryptjs` (`await bcrypt.hash(password, 10)`)
    - Inserts user into `Users` with a parameterized `db.prepare()` query and returns `201` without `password` or `password_hash`
  - Added `POST /api/login` in `server.js`:
    - Validates `email` and `password` (strings, non-empty) and trims/lowercases `email`
    - Looks up user in `Users` via parameterized `db.prepare()` query (`401` if not found)
    - Verifies password with `await bcrypt.compare(password, user.password_hash)` (`401` if invalid)
    - Calls `req.session.regenerate()` before setting `req.session.userId = user.id` and `req.session.save()` before responding
    - Returns `200` with `user` (`id`, `name`, `email`) without `password` or `password_hash`
  - Added `GET /api/me` in `server.js`:
    - Checks `req.session.userId` (`401` if missing)
    - Fetches `id`, `name`, and `email` from `Users` using a parameterized query (never `password_hash`)
    - Destroys the session and returns `401` if the user no longer exists
  - Added `POST /api/logout` in `server.js`:
    - Destroys the server session via `req.session.destroy()`
    - Clears the `connect.sid` cookie with matching `httpOnly`, `sameSite`, and `secure` options
    - Returns `200` with a logout confirmation message
  - Added `POST /api/tasks` in `server.js`:
    - Requires an active session (`req.session.userId`, returning `401` if not logged in)
    - Supports both single-task (`{ title, description }`) and multi-task (`{ tasks: [...] }`) creation
    - Validates non-empty `title`, optional string `description`, and trims both via `validateTaskInput`
    - Uses `db.transaction(...)` when inserting multiple tasks so all succeed or all roll back
    - Uses SQLite's default `'Pending'` status and returns `201` with the created task(s)
  - Added `GET /api/tasks` in `server.js`:
    - Requires an active session (`401` if not logged in)
    - Fetches only tasks belonging to `req.session.userId` sorted newest first (`ORDER BY created_at DESC, id DESC`)
    - Returns `200` with `{ tasks }` (or `{ tasks: [] }` when empty)
  - Added `PUT /api/tasks/:id` in `server.js`:
    - Requires an active session (`401` if not logged in) and validates `req.params.id` as a positive integer (`400` if invalid)
    - Validates `title`, `description`, and `status` (`Pending`, `In Progress`, or `Completed`)
    - Updates only when both `id` and `user_id` match (`404` if not found or owned by another user)
    - Returns `200` with the updated task
  - Added `DELETE /api/tasks/:id` in `server.js`:
    - Requires an active session (`401` if not logged in) and validates `req.params.id` as a positive integer (`400` if invalid)
    - Deletes only when both `id` and `user_id` match (`404` if not found or owned by another user)
    - Returns `200` with `{ message: 'Task deleted successfully.' }`
  - Configured `app.listen` on `process.env.PORT || 3000` with a startup console log

---

## 4. Frontend HTML & CSS (`public/`)

- Created `public/index.html` (Authentication page):
  - Branding, Login/Register tab toggle buttons, shared message banner (`#auth-message`)
  - Login form (`#login-form`) and Registration form (`#register-form`, hidden by default)
  - Linked to `style.css` and `auth.js` (`defer`) with no inline CSS or JS
- Updated `public/dashboard.html` (Dashboard page):
  - Navbar with welcome placeholder (`#user-name`) and logout button (`#logout-btn`)
  - Four summary cards (`#total-tasks-count`, `#pending-tasks-count`, `#in-progress-tasks-count`, `#completed-tasks-count`)
  - Add Task form (`#task-form`), search input (`#search-input`), status filter (`#status-filter`), empty state (`#empty-state`), and task list container (`#task-list`)
  - Linked to `style.css` and `dashboard.js` (`defer`) with no inline CSS or JS
- Updated `public/style.css` (Shared stylesheet):
  - CSS variables for consistent colors, typography, cards, forms, buttons, and message banners
  - Distinct status badge styles (`status-pending`, `status-in-progress`, `status-completed`)
  - Responsive layout breakpoints for tablet (`900px`) and mobile (`600px`)
  - Added `.auth-links` and `.link-btn` styles for Forgot Password / Back to Login links

---

## 5. Frontend JavaScript (`public/auth.js`, `public/dashboard.js`)

- Created `public/auth.js`:
  - Tab switching across Login, Register, Forgot Password, and Reset Password views
  - Form handlers for `POST /api/register`, `POST /api/login`, `POST /api/forgot-password`, and `POST /api/reset-password`
  - Uses `credentials: 'include'` on all requests and redirects to `dashboard.html` on login
- Created `public/dashboard.js`:
  - Session check via `GET /api/me` (redirects to `index.html` if unauthenticated)
  - Task CRUD via `GET /api/tasks`, `POST /api/tasks`, `PUT /api/tasks/:id` (inline edit form), and `DELETE /api/tasks/:id` (with confirmation)
  - Safe DOM rendering with `textContent` and `document.createElement` (no unsafe `innerHTML`)
  - Live search, combined status filtering (`All`, `Pending`, `In Progress`, `Completed`), summary card counts, and `POST /api/logout`

---

## 6. Forgot Password & Reset Password

- Added `PasswordResets` table in `db.js` (`id`, `user_id`, `token_hash`, `expires_at`, `used`, `created_at`)
- Added `POST /api/forgot-password` and `POST /api/reset-password` in `server.js` using Node's built-in `crypto` module:
  - Generates a one-time random token, stores only its SHA-256 hash with a 15-minute expiry, and logs the token to the server terminal for local development
  - Validates the token, hashes the new password with `bcryptjs`, and updates `Users.password_hash` while marking the token used inside a SQLite transaction
- Added Forgot Password and Reset Password forms to `public/index.html` and wired them up in `public/auth.js`
- Verified CORS allows Live Server on port `5500` (`['http://127.0.0.1:5500', 'http://localhost:5500']`) and confirmed end-to-end login/reset works via `http://localhost:5500/...`

---

## 7. Version Control & GitHub Push

- Added remote `origin` pointing to `https://github.com/spmaniusa-hub/student-task-manager.git`
- Verified `.gitignore` excludes `node_modules/`, `.env`, and `*.db`
- Pushed commits to `origin/main`:
  - `920754c` — Initial commit (14 files including `README.md`, `db.js`, `README_Somya.md`, `notes.txt`, `notes1.txt`, `package.json`, `public/*`, etc.)
  - `4cc61e9` — Added `server.js`, `PROMPTS.md`, and `WORK.md`
  - `0e5ebb8` — Added user registration API (`server.js`, `PROMPTS.md`)
  - `11c7ef7` — Added user login API and updated `WORK.md`
  - `7035654` — Formatted `WORK.md`

---

## 8. Activity & Work Logs (`PROMPTS.md`, `WORK.md`)

- Created `PROMPTS.md` recording the sequence of prompts and actions taken
- Created `WORK.md` summarizing all completed deliverables
