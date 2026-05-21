"""
Database module for Team Availability Tracker.
Handles SQLite schema creation, seed data, and CRUD operations.
"""

import sqlite3
import os
from datetime import datetime, timedelta
import random

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "team.db")


def get_connection():
    """Create and return a database connection with row factory."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    """Initialize the database schema and seed data if table doesn't exist."""
    conn = get_connection()
    cursor = conn.cursor()

    # Create table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS team_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            is_available BOOLEAN DEFAULT 1,
            profile_image TEXT,
            last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Check if data already exists
    cursor.execute("SELECT COUNT(*) FROM team_members")
    count = cursor.fetchone()[0]

    if count == 0:
        seed_data = [
            ("Aarav Sharma", "Frontend Developer", True, None),
            ("Priya Patel", "Backend Engineer", True, None),
            ("Rahul Gupta", "UI/UX Designer", False, None),
            ("Sneha Reddy", "Project Manager", True, None),
            ("Vikram Singh", "DevOps Engineer", False, None),
            ("Ananya Iyer", "Data Analyst", True, None),
            ("Karan Mehta", "Full Stack Developer", True, None),
            ("Divya Nair", "QA Engineer", False, None),
            ("Arjun Kumar", "Cloud Architect", True, None),
            ("Meera Joshi", "Product Designer", True, None),
            ("Rohan Das", "Mobile Developer", False, None),
            ("Kavita Rao", "Tech Lead", True, None),
        ]

        # Generate varied last_active timestamps
        now = datetime.now()
        for i, (name, role, is_available, profile_image) in enumerate(seed_data):
            # Available people were active more recently
            if is_available:
                minutes_ago = random.randint(1, 30)
            else:
                minutes_ago = random.randint(30, 180)

            last_active = (now - timedelta(minutes=minutes_ago)).strftime(
                "%Y-%m-%d %H:%M:%S"
            )

            cursor.execute(
                """
                INSERT INTO team_members (name, role, is_available, profile_image, last_active)
                VALUES (?, ?, ?, ?, ?)
            """,
                (name, role, is_available, profile_image, last_active),
            )

    conn.commit()
    conn.close()
    print(f"Database initialized at {DB_PATH}")


def get_all_members(search: str = None, filter_status: str = None) -> list[dict]:
    """
    Fetch all team members with optional search and filter.

    Args:
        search: Search string to filter by name or role
        filter_status: 'available' or 'busy' to filter by status
    """
    conn = get_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM team_members WHERE 1=1"
    params = []

    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(role) LIKE ?)"
        search_term = f"%{search.lower()}%"
        params.extend([search_term, search_term])

    if filter_status == "available":
        query += " AND is_available = 1"
    elif filter_status == "busy":
        query += " AND is_available = 0"

    query += " ORDER BY name ASC"

    cursor.execute(query, params)
    rows = cursor.fetchall()

    members = []
    for row in rows:
        members.append(
            {
                "id": row["id"],
                "name": row["name"],
                "role": row["role"],
                "is_available": bool(row["is_available"]),
                "profile_image": row["profile_image"],
                "last_active": row["last_active"],
            }
        )

    conn.close()
    return members


def update_availability(member_id: int, is_available: bool) -> dict | None:
    """
    Update a team member's availability status.

    Returns the updated member dict, or None if not found.
    """
    conn = get_connection()
    cursor = conn.cursor()

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    cursor.execute(
        """
        UPDATE team_members
        SET is_available = ?, last_active = ?
        WHERE id = ?
    """,
        (is_available, now, member_id),
    )

    if cursor.rowcount == 0:
        conn.close()
        return None

    conn.commit()

    # Fetch the updated row
    cursor.execute("SELECT * FROM team_members WHERE id = ?", (member_id,))
    row = cursor.fetchone()
    conn.close()

    return {
        "id": row["id"],
        "name": row["name"],
        "role": row["role"],
        "is_available": bool(row["is_available"]),
        "profile_image": row["profile_image"],
        "last_active": row["last_active"],
    }


def get_stats() -> dict:
    """Return dashboard statistics."""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM team_members")
    total = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM team_members WHERE is_available = 1")
    available = cursor.fetchone()[0]

    conn.close()

    return {
        "total": total,
        "available": available,
        "busy": total - available,
    }


if __name__ == "__main__":
    init_db()
    print("Members:", get_all_members())
    print("Stats:", get_stats())
