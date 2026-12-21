# Placement Tracker

## 1. Description

**Placement Tracker** is a full-stack MERN web application built for college students to organize job and internship applications in one place.

**Problem solved:** During placement season, students apply across campus drives, LinkedIn, referral portals, and company websites. Spreadsheets and notes quickly become messy and out of date. Placement Tracker provides an interactive Career Launchpad dashboard with a custom ascending-trajectory SVG brand logo, live pipeline analytics, Table and drag-and-drop Kanban Board views, detail modals with stage steppers, CSV export, dark mode, safe search, and real-time progress tracking.

## 2. Features

- **Custom Brand Identity & Theme Support:** Bespoke animated geometric SVG emblem (`BrandLogo.jsx`) with a matching browser favicon (`client/public/favicon.svg`), paired with a **Light / Dark theme toggle** persisted in `localStorage` (respects `prefers-color-scheme`).
- **Interactive Summary Dashboard & Pipeline Funnel:** Six clickable live summary cards (`Total`, `Applied`, `OA`, `Interview`, `Offer`, `Rejected`) with percentage share bars that always reflect all records in the database. Includes a stacked horizontal **Pipeline Distribution** bar showing active count, interview+ rate, and offer rate, where clicking any segment or legend item filters the list.
- **Dual Table & Drag-and-Drop Kanban Board:** Switch smoothly between **Table** view and **Board (Kanban)** view (persisted in `localStorage`). Drag and drop cards across stage columns with optimistic UI updates and rollback on API error, or click `+` in any column header to add directly to that stage.
- **Application Detail Modal & Offer Celebrations:** Click any row or card to open a detail modal with company monogram avatar, full notes, relative/exact timestamps, one-click **Copy Summary**, and an interactive **Stage Stepper** to update status in place. Moving or saving an application as `Offer` triggers a celebratory confetti burst.
- **Full CRUD Management:** Collapsible **Add / Edit Application** panel with quick-pick platform chips (`Campus`, `LinkedIn`, `Referral`, `Company Site`, `Naukri`, `Internshala`), tactile status radio pills, inline status updates, and an in-app **Delete Confirmation Modal** (no native `window.confirm`).
- **Safe Search, Sorting & Combined Filtering:** Case-insensitive search across company and role (debounced ~300 ms, regex characters escaped so queries like `C++` never fail) combined with status filter pills showing live record counts, **sorting** (`Recently Updated`, `Newest Added`, `Company A–Z`, `Stage Order`), and one-click **Reset Filters**. Stale requests are cancelled via `AbortController`.
- **CSV Export & Keyboard Shortcuts:** Export currently displayed records (or all records) to a timestamped `.csv` file with one click. Built-in shortcuts: press `N` to add a new application, `/` to focus search, and `Escape` to close open forms or modals.
- **Validation, Error Handling & Polish:** Client-side field validation plus strict backend validation (only allowed string fields accepted, malformed JSON, empty updates, invalid IDs, and repeated/unknown query params return HTTP `400`; missing records/routes return `404`). Includes skeleton shimmer loading states, empty states, floating toast notifications, and rollback-safe status updates.
- **Responsive Design:** Adapts cleanly across desktop, tablet, and mobile (table converts into stacked cards, Kanban board scrolls horizontally with snap alignment, and animations respect `prefers-reduced-motion`).

## 3. Technologies

- **Runtime:** Node.js (`^20.19.0 || >=22.12.0`)
- **Frontend:** React 19 (functional components & Hooks), Vite 8, `@vitejs/plugin-react`, Axios, JavaScript (ES Modules), CSS3 (CSS custom properties for light/dark themes, inline SVG icons & brand emblem, HTML5 Drag and Drop)
- **Backend:** Node.js, Express 5, Mongoose 9, MongoDB, `cors`, `dotenv`, `nodemon` (dev)

## 4. Architecture

### Folder Tree

```text
placement-tracker/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── ApplicationModal.jsx
│   │   │   ├── BrandLogo.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── KanbanBoard.jsx
│   │   │   └── SummaryDashboard.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── styles.css
│   │   └── utils.js
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   └── applicationController.js
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   └── Application.js
│   │   ├── routes/
│   │   │   └── applications.js
│   │   └── server.js
│   ├── test-api.sh
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

### Request Flow

```text
Browser (React UI in App.jsx)
  │  uses shared Axios instance (client/src/api.js)
  ▼
Express Server (server/src/server.js)
  │  cors({ origin: CLIENT_URL }) -> express.json()
  ▼
Routes (server/src/routes/applications.js)
  │  GET /api/applications, POST, PATCH /:id, DELETE /:id
  ▼
Controller (server/src/controllers/applicationController.js)
  │  validates query/body/ID, escapes regex search
  ▼
Mongoose Model (server/src/models/Application.js)
  │  schema validation, trimming, defaults, timestamps
  ▼
MongoDB
  │
  ▼
JSON Response (or centralized errorHandler returning { "error": "..." })
```

## 5. Setup

### Prerequisites

- **Node.js:** `^20.19.0 || >=22.12.0` (includes `npm`)
- **MongoDB:** Either a free **MongoDB Atlas** cluster or a local **MongoDB** server running on `127.0.0.1:27017`

### 1. Install Dependencies

Open a terminal inside `placement-tracker/` and install packages for both backend and frontend:

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Create Environment Files

Copy the example files and fill in your values:

**Server (`server/.env`):**

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

- For **MongoDB Atlas**:
  ```env
  PORT=5000
  MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/placement_tracker?retryWrites=true&w=majority
  CLIENT_URL=http://localhost:5173
  ```
- For **local MongoDB**:
  ```env
  PORT=5000
  MONGO_URI=mongodb://127.0.0.1:27017/placement_tracker
  CLIENT_URL=http://localhost:5173
  ```

**Client (`client/.env`):**

```bash
cp client/.env.example client/.env
```

Contents:

```env
VITE_API_URL=http://localhost:5000/api
```

Never commit `.env` files or real database credentials. Both `.env` files are ignored by `.gitignore`.

## 6. Running

Run the backend and frontend in **two separate terminals**:

**Terminal 1 — Backend Server:**

```bash
cd placement-tracker/server
npm run dev
```

Wait until you see:

```text
Connected to MongoDB.
Server running at http://localhost:5000
```

**Terminal 2 — Frontend Client:**

```bash
cd placement-tracker/client
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Production Build (Frontend)

```bash
cd placement-tracker/client
npm run build
npm run preview
```

### API Smoke Tests

With the backend running, execute `server/test-api.sh` from a Bash shell (on Windows, use Git Bash):

```bash
cd placement-tracker/server
bash test-api.sh
```

Covers 25 automated checks including health check, CRUD lifecycle, regex-safe search (`c++` verified in response body), repeated/unknown query params, `maxlength` bounds (`company > 120`, `notes > 500`), malformed JSON, non-string fields, invalid/non-existent ObjectIds, unknown routes, and automatic cleanup (`Passed: 25 | Failed: 0`).

## 7. Screenshots and Demo

### Dashboard, Custom Logo & Table View (Light Mode)
![Dashboard, Custom Logo and Table View](docs/screenshots/01-dashboard-table.png)

### Interactive Kanban Board (Drag & Drop)
![Kanban Board View](docs/screenshots/02-kanban-board.png)

### Application Detail Modal & Stage Stepper (Dark Mode)
![Dark Mode Application Detail Modal](docs/screenshots/03-dark-mode-detail-modal.png)

The screenshots show the dashboard and table, the stage-based board, and the application detail modal in dark mode.

## 8. AI Development Experience (Code0 VS Code Extension — `frigga.code0`)

Code0 supported development in VS Code by providing suggestions for project structure, API handlers, React components, and debugging. We used the suggestions as a starting point and reviewed them against the application's requirements and existing code.

| Activity | How Code0 Helped | Independent Review | Project Outcome |
| --- | --- | --- | --- |
| Project scaffolding | Suggested separating the React/Vite client and Express server. | Reviewed package scripts, environment examples, and MongoDB connection settings. | Separate client and server projects with development scripts. |
| Backend API & validation | Suggested CRUD handlers and Mongoose validation patterns. | Reviewed allowed fields, status values, ID checks, and error responses in the controller and model. | Application endpoints support listing, creation, updates, and deletion. |
| Frontend React UI & state | Helped structure reusable dashboard, board, and detail modal components. | Reviewed API integration, status updates, and loading and error states in the UI. | Table and Kanban views share application data and support status updates. |
| Debugging & testing | Suggested edge cases for search, malformed requests, and invalid IDs. | Reviewed the smoke-test cases in `server/test-api.sh` against the API behavior. | A smoke-test script covers API behavior and cleans up test records. |

## 9. Known Limitations and Future Improvements

- **No authentication or user roles:** There is no login, signup, or role-based access control.
- **No rate limiting:** API endpoints do not enforce request throttling.
- **Shared workspace:** Anyone with access to the running app or API can view, modify, or delete all application records.
- **No notifications or reminders:** There are no email/browser alerts for upcoming OAs, interviews, or application deadlines.
- **No advanced analytics:** Stage counts, conversion rates, and a pipeline distribution bar are included; features like time-series timelines, deadline charts, and resume version tracking are future enhancements.
