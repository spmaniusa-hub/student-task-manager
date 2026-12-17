# Student Task Manager

A full-stack web application where students can register, log in, and manage their personal tasks in one place.

> **Project Status:** Planning phase — the features listed below are **planned** and not yet implemented.

---

## Planned Features

- User registration, login, and logout
- Protected dashboard (accessible only to logged-in users)
- Add, view, edit, and delete tasks
- Mark tasks as `pending` or `completed`
- Search and filter tasks
- Dashboard task summary (e.g., total, pending, and completed counts)

---

## Technology Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite with `better-sqlite3`
- **Authentication:** `bcryptjs` (password hashing) and `express-session` (session management)
- **Configuration:** `dotenv`
- **CORS:** `cors`
- **Tools:** Antigravity, Git, and GitHub

---

## Folder Structure

All frontend files live directly inside the `public/` folder:

```text
student-task-manager/
├── public/
│   ├── index.html
│   ├── dashboard.html
│   ├── style.css
│   ├── auth.js
│   └── dashboard.js
├── db.js
├── server.js
├── .env
├── .env.example
├── .gitignore
├── README.md
├── package.json
└── package-lock.json
```

---

## Database Design & Relationships

The application uses SQLite with two tables:

### `Users`
| Column | Type / Key | Description |
| :--- | :--- | :--- |
| `id` | Primary Key | Unique identifier for each user |
| `name` | Text | Student's full name |
| `email` | Text | Unique email address for login |
| `password_hash` | Text | Hashed password stored securely with `bcryptjs` |

### `Tasks`
| Column | Type / Key | Description |
| :--- | :--- | :--- |
| `id` | Primary Key | Unique identifier for each task |
| `user_id` | Foreign Key | References `Users.id` |
| `title` | Text | Short title of the task |
| `description` | Text | Details about the task |
| `status` | Text | Task status (`pending` or `completed`) |
| `created_at` | Timestamp | Date and time the task was created |

### Relationship & Access Control
- **One-to-Many:** One user can have many tasks, and each task belongs to one user (`Tasks.user_id` → `Users.id`).
- **Ownership:** Users can only view, edit, or delete their own tasks. The backend identifies task ownership using the active logged-in session.

---

## Application Workflow

1. **Registration:** A new student submits their name, email, and password on `index.html`. The backend hashes the password and saves the user.
2. **Login:** The student logs in with their email and password. The backend verifies the credentials and creates a session.
3. **Dashboard Access:** The student is redirected to `dashboard.html`. If no valid session exists, access is blocked and the user is sent back to `index.html`.
4. **Task Management:** On the dashboard, the student can create tasks, view their task list and summary, edit task details, toggle status (`pending` / `completed`), search or filter tasks, and delete tasks.
5. **Logout:** Clicking logout sends a request to destroy the session and returns the student to `index.html`.

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/register` | Register a new student account |
| `POST` | `/api/login` | Log in and start a user session |
| `POST` | `/api/logout` | Log out and destroy the current session |
| `GET` | `/api/me` | Get the currently logged-in user's info |
| `GET` | `/api/tasks` | Fetch all tasks belonging to the logged-in user |
| `POST` | `/api/tasks` | Create a new task for the logged-in user |
| `PUT` | `/api/tasks/:id` | Update a specific task owned by the logged-in user |
| `DELETE` | `/api/tasks/:id` | Delete a specific task owned by the logged-in user |

---

## Environment Variables

Create a `.env` file in the root directory (use `.env.example` as a template) and set:

```env
PORT=3000
SESSION_SECRET=your_secret_key_here
```

- `PORT`: The port where the Express backend runs (`3000`).
- `SESSION_SECRET`: A private string used to sign session cookies.
- Keep `.env` listed in `.gitignore` so secrets are never pushed to GitHub.

---

## Security Considerations

Follow these security practices while building the application:

1. **Password Hashing (`bcryptjs`)**
   - Never store plain-text passwords in the database.
   - Always hash passwords with `bcryptjs` (using a salt) before saving to `Users.password_hash`, and use `bcryptjs` comparison during login.
   - Never send `password_hash` back in any API response (such as `/api/login` or `/api/me`).

2. **Session Security (`express-session`)**
   - Load `SESSION_SECRET` from `.env` using a long, random string—never hardcode it in `server.js`.
   - Configure session cookies with `httpOnly: true` so client-side JavaScript cannot access the cookie.
   - In production over HTTPS, enable `secure: true` on session cookies.
   - Always destroy the session on the server when the user logs out (`POST /api/logout`).

3. **Authentication & Task Ownership**
   - Protect `/api/me` and all `/api/tasks` routes with middleware that checks for a valid logged-in session; return `401 Unauthorized` if the user is not logged in.
   - Always read the user ID from the server-side session—never trust a `user_id` sent in the request body or query parameters.
   - Enforce ownership in every task query (`id` and `user_id` must both match) so students cannot view, edit, or delete another student's tasks.

4. **SQL Injection Prevention (`better-sqlite3`)**
   - Always use parameterized queries with `?` placeholders in `better-sqlite3` instead of joining user input directly into SQL strings.

5. **Input Validation & XSS Prevention**
   - Validate all incoming data on the backend (check for missing fields, valid email format, and allowed task status values: `pending` or `completed`).
   - On the frontend, insert user-created text (such as task titles and descriptions) using `textContent` rather than `innerHTML` to prevent Cross-Site Scripting (XSS).

6. **CORS Configuration (`cors`)**
   - Set the allowed origin to your exact Live Server URL (do not use `*` when sending session cookies with credentials enabled).

7. **Protecting Secrets & Data Files**
   - Add `.env` and your SQLite database file to `.gitignore` so sensitive keys and user data are never committed to GitHub.
   - Commit `.env.example` with placeholder values only.

---

## Installation & Setup

### 1. Initialize the project and install dependencies

```bash
npm init -y
npm install express cors better-sqlite3 bcryptjs express-session dotenv
```

### 2. Start the backend server

```bash
node server.js
```

### 3. Run the frontend with Live Server

Open `public/index.html` using **Live Server** in your editor.

> **Important Note on CORS:** Live Server's port can vary from one computer to another. Do not assume a single universal frontend port—make sure your backend CORS configuration matches the exact frontend origin (protocol, host, and port) shown by Live Server on your machine, with credentials enabled for sessions.

---

## Basic Git & GitHub Workflow

1. Check the status of your files:
   ```bash
   git status
   ```
2. Stage your changes:
   ```bash
   git add .
   ```
3. Commit your changes with a clear message:
   ```bash
   git commit -m "Describe your change"
   ```
4. Push your commits to GitHub:
   ```bash
   git push origin main
   ```

---

## Development Phases

1. **Phase 1 — Project Setup:** Initialize repository, folder structure, `.gitignore`, `.env`, and npm packages.
2. **Phase 2 — Database & Server:** Set up SQLite tables in `db.js` and basic Express server with `dotenv`, `cors`, and `express-session` in `server.js`.
3. **Phase 3 — Authentication:** Implement `/api/register`, `/api/login`, `/api/logout`, and `/api/me`, plus `public/index.html` and `public/auth.js`.
4. **Phase 4 — Task CRUD & Ownership:** Implement `/api/tasks` endpoints with session-based ownership checks, plus `public/dashboard.html` and `public/dashboard.js`.
5. **Phase 5 — Polish & Testing:** Add search, filtering, task summary, styling in `public/style.css`, and run end-to-end checks.

---

## Testing Checklist

- [ ] New user can register with name, email, and password
- [ ] Duplicate email registration is rejected
- [ ] Registered user can log in and is redirected to the dashboard
- [ ] Unauthenticated users cannot access `dashboard.html` or `/api/tasks`
- [ ] Logged-in user can add, view, edit, and delete their own tasks
- [ ] User can toggle task status between `pending` and `completed`
- [ ] Search and filter update the displayed task list accurately
- [ ] Dashboard task summary reflects current task counts
- [ ] Users cannot view, edit, or delete another user's tasks
- [ ] API responses never include `password_hash`
- [ ] `.env` and database files are ignored by Git
- [ ] Logging out destroys the session and blocks dashboard access
