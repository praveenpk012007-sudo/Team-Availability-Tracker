# Team Availability Tracker

A modern full-stack **Team Availability Tracker Dashboard** built with **FastAPI**, **SQLite**, and **vanilla HTML/CSS/JS**.

Managers can view team members and toggle their availability status in real time — every toggle instantly updates the database and reflects on the UI without page reload.

## ✨ Features

- 🟢 **Toggle Switches** — Animated CSS toggles with loading spinners
- 🔍 **Search** — Debounced search by name or role
- 🏷️ **Filters** — All / Available / Busy filter pills
- 📊 **Stats Cards** — Live counters for Total, Available, Busy
- 🌙 **Dark Mode** — Persistent toggle (localStorage)
- ⏱️ **Last Active** — Relative timestamps on each card
- 🎨 **Premium UI** — Glassmorphism, gradient avatars, card animations
- 📱 **Responsive** — 3 → 2 → 1 column grid

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (ES6+) |
| Backend | Python FastAPI |
| Database | SQLite |
| Server | Uvicorn |

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/praveenpk012007-sudo/Team-Availability-Tracker.git
cd Team-Availability-Tracker

# Install dependencies
pip install -r requirements.txt

# Run the server
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** in your browser.

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/team?search=&filter=` | Fetch all team members |
| `PUT` | `/api/availability/{id}` | Toggle availability status |
| `GET` | `/api/stats` | Get dashboard statistics |

## 📁 Project Structure

```
├── main.py              # FastAPI app + API routes
├── database.py          # SQLite schema, seed data, CRUD
├── requirements.txt     # Python dependencies
├── team.db              # SQLite database (auto-created)
└── static/
    ├── index.html       # Dashboard UI
    ├── styles.css       # Design system + dark mode
    └── app.js           # Frontend logic
```

## 📸 Preview

The dashboard displays 12 team members with:
- Gradient avatar initials
- Green/orange status badges with pulse animations
- Smooth toggle switches synced to the database
- Frosted glass sticky header
- Card hover lift effects

## 📝 License

MIT
