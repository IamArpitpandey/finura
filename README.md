# Finura — Personal Finance Management System

A fullstack web app to track income, expenses, budgets, and savings goals — with a premium "private ledger" dark UI.

**Stack**
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth, bcrypt password hashing
- **Frontend:** Plain HTML/CSS/JavaScript (no build step needed) + Chart.js + jsPDF for report exports

---

## 1. Prerequisites

- [Node.js](https://nodejs.org/) v18 or newer
- A MongoDB database — either:
  - **Local:** install MongoDB Community Server and have it running on `127.0.0.1:27017`, **or**
  - **Cloud:** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (gives you a connection string)

---

## 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and fill in:

| Variable | What to put |
|---|---|
| `MONGO_URI` | Your local or Atlas MongoDB connection string |
| `JWT_SECRET` | Any long random string (used to sign login tokens) |
| `CLIENT_ORIGIN` | The URL(s) the frontend will be opened from — defaults already cover common local setups |

Then start the API:

```bash
npm run dev      # auto-restarts on file changes (uses nodemon)
# or
npm start        # plain node
```

The API will run at `http://localhost:5000` (or whatever `PORT` you set). Check it's alive by visiting `http://localhost:5000/api/health`.

---

## 3. Frontend setup

The frontend has **no build step** — it's plain HTML/CSS/JS. Two ways to run it:

**Option A — just open the file**
Double-click `frontend/index.html` (or open it in your browser directly).

**Option B — serve it (recommended, avoids browser file:// quirks)**
Using VS Code's "Live Server" extension, or any static server, e.g.:

```bash
cd frontend
npx serve -p 5500
```

Then visit `http://localhost:5500`.

> If your frontend runs on a different port/host than `5500`, add it to `CLIENT_ORIGIN` in `backend/.env` so the API accepts requests from it (CORS).

> If your backend runs on a different host/port than `localhost:5000`, update `FINURA_API_BASE` in `frontend/assets/js/config.js`.

---

## 4. Using the app

1. Open the frontend → **Sign up** for a new account.
2. You'll land on the **Dashboard** with your balance, income, expenses, savings, and budget utilization at a glance.
3. Use the sidebar to add **Income** / **Expenses**, set up **Budgets** per category per month, create **Savings Goals**, explore **Analytics**, and download **Reports** (CSV or PDF).

---

## 5. Making yourself an admin

Admin accounts can see platform-wide stats and manage all users. There's no public way to sign up as admin (by design) — promote an existing account from the command line:

```bash
cd backend
npm run seed:admin -- you@example.com
```

(replace with the email you signed up with). Log out and back in afterward so your session picks up the new role — an **Admin** section will appear in the sidebar.

---

## 6. Project structure

```
finura/
├── backend/
│   ├── config/        # DB connection
│   ├── middleware/     # auth + admin guards
│   ├── models/         # User, Income, Expense, Budget, Goal
│   ├── routes/         # auth, income, expenses, budgets, goals, analytics, admin
│   ├── utils/           # JWT helper, admin seeding script
│   └── server.js
└── frontend/
    ├── assets/css/      # design system (style.css) + auth screen (auth.css)
    ├── assets/js/        # api client, layout, and one file per page
    └── *.html             # one page per feature
```

---

## 7. Notes

- Passwords are hashed with bcrypt before being stored — never stored in plain text.
- All data routes are protected by JWT; tokens expire after 7 days by default (`JWT_EXPIRES_IN`).
- Reports are generated entirely in the browser (CSV via Blob, PDF via jsPDF) from your existing income/expense data — no extra backend calls needed.
