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
