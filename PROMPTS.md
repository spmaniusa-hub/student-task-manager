# Prompt & Action Log — Student Task Manager

A record of the prompts and actions completed in this project so far.

---

## 1. Draft `README.md`

- **Request:** Create a concise, professional, beginner-friendly `README.md` for the Student Task Manager full-stack project.
- **Action:** Generated the Markdown documentation covering project overview, planned features, tech stack, folder structure, SQLite database design, application workflow, API endpoints, environment variables, installation & Live Server CORS notes, Git workflow, development phases, and testing checklist.

## 2. Clarify `.env` Terminal Notification

- **Request:** Shared a screenshot of the IDE notification: *"An environment file is configured but terminal environment injection is disabled..."* (`python.terminal.useEnvFile`).
- **Action:** Explained that the notification comes from the Python Environments extension and can be safely dismissed because this Node.js project loads `.env` via `dotenv`.

## 3. Save `README.md`

- **Request:** Copy the steps and instructions into `README.md`.
- **Action:** Wrote the full Markdown documentation into `README.md`.

## 4. Add Security Considerations to `README.md`

- **Request:** Add security considerations and detailed instructions to `README.md`.
- **Action:** Added a **Security Considerations** section to `README.md` covering `bcryptjs` password hashing, `express-session` cookie settings, session-based authentication and task ownership, parameterized queries in `better-sqlite3`, input validation and XSS prevention, CORS origin configuration, and keeping `.env` and `*.db` in `.gitignore`. Updated the **Testing Checklist** to include security checks.

## 5. Create `db.js`

- **Request:** Create `db.js` in the project root using CommonJS, `better-sqlite3`, `path.join(__dirname, 'student_tasks.db')`, `PRAGMA foreign_keys = ON`, `Users` and `Tasks` tables, console logs, and `module.exports`.
- **Action:** Created `db.js` with the SQLite connection, foreign key enforcement, `CREATE TABLE IF NOT EXISTS` for `Users` and `Tasks`, confirmation logs, and `module.exports = db`, followed by a section-by-section explanation.

## 6. Push Project Files to GitHub

- **Request:** Push the project files to GitHub (`https://github.com/spmaniusa-hub/student-task-manager.git`), including `README_Somya.md`, `notes.txt`, and `notes1.txt`.
- **Action:** Added the `origin` remote, staged and committed 14 files on `main` (`920754c`), and pushed `main` to `origin/main` while keeping `node_modules/`, `.env`, and `*.db` ignored via `.gitignore`.

## 7. Create `server.js`

- **Request:** Create `server.js` using CommonJS, `dotenv`, `express`, `cors` (with `FRONTEND_ORIGIN` and `credentials: true`), `express.json()`, `express-session`, the existing `db.js` connection, a `GET /api/health` route, and `app.listen` on `PORT` (default `3000`).
- **Action:** Created `server.js` with middleware configured in order before `/api/health`, followed by a section-by-section explanation.

## 8. Record Actions in `PROMPTS.md`

- **Request:** Record all actions that were done in `PROMPTS.md`.
- **Action:** Created `PROMPTS.md` with this summary of completed steps.

## 9. Create `WORK.md` and Push Remaining Files

- **Request:** Document all completed work in `WORK.md`, then commit and push all files to `main`.
- **Action:** Created `WORK.md` and pushed commit `4cc61e9` (`server.js`, `PROMPTS.md`, `WORK.md`) to `origin/main`.

## 10. Add User Registration API (`POST /api/register`)

- **Request:** Add `POST /api/register` to `server.js` with validation, duplicate email check, `bcryptjs` hashing, parameterized SQLite insert, and safe JSON responses.
- **Action:** Implemented `POST /api/register` in `server.js`, explained it section by section, provided `Invoke-RestMethod` and `curl` test commands, and pushed commit `0e5ebb8` to `origin/main`.

## 11. Add User Login API (`POST /api/login`)

- **Request:** Add `POST /api/login` to `server.js` using `bcrypt.compare()`, `req.session.regenerate()`, and `req.session.userId`.
- **Action:** Implemented `POST /api/login` in `server.js`, updated `WORK.md`, and pushed commits `11c7ef7` and `7035654` to `origin/main`.

## 12. Configure Git & GitHub CLI Workflow

- **Request:** Integrate `https://github.com/spmaniusa-hub` for future repositories (including Intel Mac setup for `gh`).
- **Action:** Set `git config --global init.defaultBranch main`, created `/Users/manisubramanian/Documents/GitHub/AGENTS.md`, and verified `gh` CLI (`2.108.0`) authentication for `spmaniusa-hub`.

## 13. Improve Login & Add `GET /api/me` and `POST /api/logout`

- **Request:** Add `req.session.save()` to `POST /api/login`, create `GET /api/me`, and create `POST /api/logout` in `server.js`.
- **Action:** Updated `POST /api/login` and implemented `GET /api/me` and `POST /api/logout` in `server.js`, then updated `WORK.md` and `PROMPTS.md`.

## 14. Add & Extend `POST /api/tasks` (Single & Multiple Tasks)

- **Request:** Implement `POST /api/tasks` for creating a single task, then extend it to support both single-task and multi-task (`tasks` array) creation with a SQLite transaction.
- **Action:** Added `validateTaskInput` and `POST /api/tasks` in `server.js` using `db.transaction(...)` for multi-task inserts, and provided example Postman JSON bodies.

## 15. Add `GET /api/tasks` and `PUT /api/tasks/:id`

- **Request:** Implement `GET /api/tasks` (user-scoped, newest first) and `PUT /api/tasks/:id` (update `title`, `description`, and `status` in `Pending`, `In Progress`, `Completed` with ownership check).
- **Action:** Implemented both endpoints in `server.js`, explained `req.params.id` and provided Postman test examples, then updated `WORK.md` and `PROMPTS.md`.
