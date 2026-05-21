"""
Team Availability Tracker — FastAPI Backend
Serves the REST API and static frontend files.
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os

from database import init_db, get_all_members, update_availability, get_stats

# ── App Setup ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="Team Availability Tracker",
    description="API for managing team member availability",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Startup Event ───────────────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    """Initialize the database when the server starts."""
    init_db()


# ── Pydantic Models ─────────────────────────────────────────────────────────
class AvailabilityUpdate(BaseModel):
    is_available: bool


class TeamMember(BaseModel):
    id: int
    name: str
    role: str
    is_available: bool
    profile_image: str | None
    last_active: str | None


class StatsResponse(BaseModel):
    total: int
    available: int
    busy: int


# ── API Endpoints ───────────────────────────────────────────────────────────
@app.get("/api/team", response_model=list[TeamMember])
def fetch_team(
    search: str | None = Query(None, description="Search by name or role"),
    filter: str | None = Query(None, description="Filter: 'available' or 'busy'"),
):
    """Fetch all team members with optional search and filter."""
    members = get_all_members(search=search, filter_status=filter)
    return members


@app.put("/api/availability/{member_id}", response_model=TeamMember)
def toggle_availability(member_id: int, body: AvailabilityUpdate):
    """Update a team member's availability status."""
    updated = update_availability(member_id, body.is_available)
    if updated is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return updated


@app.get("/api/stats", response_model=StatsResponse)
def fetch_stats():
    """Get dashboard statistics (total, available, busy counts)."""
    return get_stats()


# ── Static Files ────────────────────────────────────────────────────────────
static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")


@app.get("/")
def serve_index():
    """Serve the main dashboard page."""
    return FileResponse(os.path.join(static_dir, "index.html"))


# Mount static files AFTER explicit routes so they don't shadow API paths
app.mount("/static", StaticFiles(directory=static_dir), name="static")
