# LeadFlow CRM — Lead Management System (Mini CRM)

A full-stack **Lead Management System (Mini CRM)** built to help businesses capture potential customers, track pipeline stages (`New`, `Contacted`, `Interested`, `Converted`, `Lost`), organize follow-ups, and monitor conversion performance from a clean, responsive dashboard.

---

## Key Features

### Frontend (React + Vite + Tailwind CSS)
- **Authentication Flow**: Login & Registration screen with JWT session persistence, demo credential quick-fill, and secure Logout.
- **KPI Summary Dashboard**: Live metrics for **Total Leads**, **New Leads**, **Contacted Leads**, and **Converted Leads** (plus conversion rate and upcoming follow-ups). Clicking any KPI card filters the pipeline immediately.
- **Structured Table & Card Views**: Responsive data table on desktop with a toggleable card layout for compact or mobile workflows.
- **Add & Edit Lead Modal**: Validated form capturing Full Name, Email Address, Phone Number, Company Name, Lead Source, Lead Status, Next Follow-Up Date, and Notes.
- **Search & Multi-Criteria Filtering**: Instant search across name, email, company, phone, and source, combined with Status and Source filters plus quick status filter pills.
- **Inline Status Updates & Follow-Up Drawer**: Change lead status directly in the table or open the slide-over **Lead Profile & Follow-Ups** drawer to schedule follow-up reminders and mark tasks complete.

### Backend (Node.js + Express + SQLite)
- **RESTful API**: Full CRUD endpoints for leads, dedicated status transition endpoint, KPI statistics endpoint, and lead follow-up management.
- **JWT Authentication & Password Hashing**: Protected API routes using `jsonwebtoken` and `bcryptjs` (`admin@leadflow.com` seeded for instant evaluation).
- **Strict Input Validation & Error Handling**: Field-level validation (`400 Bad Request` with detailed field map), `401 Unauthorized`, `404 Not Found`, `409 Conflict`, and centralized error middleware.
- **Relational Database Schema**: Normalized `users`, `leads`, and `follow_ups` tables with foreign keys, status `CHECK` constraints, and query indexes.

---

## Architecture & Technology Stack

```
┌───────────────────────────────────────────┐
│        React 18 + Tailwind CSS SPA        │
│  (AuthContext, KPIs, Filters, Modals)     │
└─────────────────────┬─────────────────────┘
                      │ REST / JSON + JWT Bearer
┌─────────────────────▼─────────────────────┐
│           Express.js REST API             │
│  Auth Middleware ─► Validation ─► Routes  │
└─────────────────────┬─────────────────────┘
                      │ Prepared SQL Statements
┌─────────────────────▼─────────────────────┐
│    SQLite Database (node:sqlite built-in) │
│      users   │   leads   │  follow_ups    │
└───────────────────────────────────────────┘
```

### Technology Choices & Justification
| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS v4, Lucide Icons | Fast component architecture, utility-first responsive styling, and clean icon system. |
| **Backend** | Node.js 24, Express.js | Lightweight, industry-standard REST API layer with clean middleware separation. |
| **Auth** | `jsonwebtoken` (JWT) + `bcryptjs` | Stateless token authentication with salted password hashing. |
| **Database** | SQLite via Node.js built-in `node:sqlite` | **Alternative database choice justification:** SQLite provides ACID-compliant relational tables, foreign keys, and `CHECK` constraints with zero external DB server or cloud credentials needed for local evaluation. Data access uses standard SQL, making migration to PostgreSQL straightforward in production. |

---

## Project Structure

```text
lead-management-crm/
├── client/                     # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/         # Navbar, KpiCards, LeadFilters, LeadTable, LeadModal, LeadDetailDrawer
│   │   ├── constants/          # Lead statuses, sources, styling helpers
│   │   ├── context/            # AuthContext (JWT session state)
│   │   ├── services/           # Fetch API client with error & 401 handling
│   │   ├── App.jsx             # Main dashboard & shell
│   │   └── main.jsx
│   └── vite.config.js
├── server/                     # Express + SQLite backend
│   ├── src/
│   │   ├── config/             # Environment configuration
│   │   ├── db/                 # Schema initialization & sample seed data
│   │   ├── middleware/         # JWT auth guard & centralized error handler
│   │   ├── routes/             # /api/auth and /api/leads routes
│   │   ├── utils/              # Input validation helpers
│   │   ├── app.js              # Express app factory (also serves built client)
│   │   └── server.js           # HTTP server entrypoint
│   └── tests/
│       └── api.test.js         # Integration tests (node:test)
├── scripts/
│   └── dev.js                  # Concurrent dev runner for server + client
├── docs/
│   └── screenshots/            # Application screenshots
└── package.json
```

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js v22.5+ / v24+** (uses built-in `node:sqlite`)
- **npm v10+**

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment (Optional)
Default values work out of the box. To customize ports or secrets:
```bash
cp server/.env.example server/.env
```
Available variables in `server/.env`:
- `PORT=5000`
- `JWT_SECRET=change-this-to-a-strong-secret-in-production`
- `JWT_EXPIRES_IN=7d`
- `DB_PATH=./data/leads.db`
- `CORS_ORIGIN=http://localhost:5173`

### 3. Run in Development Mode
Starts both the Express API (`http://localhost:5000`) and Vite dev server (`http://localhost:5173`):
```bash
npm run dev
```

### 4. Run Production Build
Builds the React frontend into `client/dist` and serves both the API and UI from Express on `http://localhost:5000`:
```bash
npm run build
npm start
```

### 5. Run Integration Tests
```bash
npm test
```

### Demo Credentials
The database automatically seeds a demo user and 9 sample leads on first startup:
- **Email:** `admin@leadflow.com`
- **Password:** `Admin@123`

*(You can also click **Fill Demo** on the login screen or register a new account.)*

---

## REST API Reference

All `/api/leads` endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/auth/register` | Register a new user account |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `POST` | `/api/auth/logout` | Acknowledge session logout |
| `GET` | `/api/leads/stats` | Retrieve pipeline KPI metrics |
| `GET` | `/api/leads` | List leads (`?search=&status=&source=&sortBy=&sortOrder=`) |
| `GET` | `/api/leads/:id` | Get single lead and its follow-up timeline |
| `POST` | `/api/leads` | Create a new lead with input validation |
| `PUT` | `/api/leads/:id` | Update lead details |
| `PATCH` | `/api/leads/:id/status` | Update lead status (`New`, `Contacted`, `Interested`, `Converted`, `Lost`) |
| `DELETE` | `/api/leads/:id` | Delete lead and cascade follow-ups |
| `POST` | `/api/leads/:id/follow-ups` | Schedule a new follow-up note/date |
| `PATCH` | `/api/leads/:id/follow-ups/:followUpId` | Toggle follow-up completion |

---

## Screenshots

### 1. Authentication (Login & Registration)
![Login Screen](docs/screenshots/01-login.png)

### 2. Lead Pipeline Dashboard & KPI Overview
![Dashboard](docs/screenshots/02-dashboard.png)

### 3. Add / Edit Lead Modal
![Add Lead Modal](docs/screenshots/03-add-lead-modal.png)

### 4. Lead Profile & Follow-Up Timeline Drawer
![Lead Follow-Ups Drawer](docs/screenshots/04-lead-followups-drawer.png)
