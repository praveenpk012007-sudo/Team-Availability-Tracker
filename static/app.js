/**
 * Team Availability Tracker — Frontend Logic
 * Handles API communication, toggle sync, search/filter, dark mode, and UI rendering.
 */

(() => {
    "use strict";

    // ── Constants & State ──────────────────────────────────────────
    const API_BASE = "/api";
    const DEBOUNCE_MS = 300;
    const TOAST_DURATION = 3000;

    const AVATAR_GRADIENTS = [
        "linear-gradient(135deg, #6366f1, #8b5cf6)",
        "linear-gradient(135deg, #ec4899, #f43f5e)",
        "linear-gradient(135deg, #14b8a6, #06b6d4)",
        "linear-gradient(135deg, #f59e0b, #ef4444)",
        "linear-gradient(135deg, #8b5cf6, #d946ef)",
        "linear-gradient(135deg, #059669, #10b981)",
    ];

    let currentFilter = "all";
    let currentSearch = "";
    let debounceTimer = null;

    // ── DOM References ─────────────────────────────────────────────
    const $grid = document.getElementById("teamGrid");
    const $emptyState = document.getElementById("emptyState");
    const $searchInput = document.getElementById("searchInput");
    const $searchClear = document.getElementById("searchClear");
    const $filterPills = document.querySelectorAll(".filter-pill");
    const $darkModeToggle = document.getElementById("darkModeToggle");
    const $toastContainer = document.getElementById("toastContainer");
    const $statTotal = document.getElementById("statTotal");
    const $statAvailable = document.getElementById("statAvailable");
    const $statBusy = document.getElementById("statBusy");

    // ── API Helpers ────────────────────────────────────────────────
    async function apiFetch(url, options = {}) {
        const res = await fetch(`${API_BASE}${url}`, {
            headers: { "Content-Type": "application/json" },
            ...options,
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || `API error ${res.status}`);
        }
        return res.json();
    }

    // ── Fetch & Render ─────────────────────────────────────────────
    async function loadTeam() {
        showSkeletons();

        const params = new URLSearchParams();
        if (currentSearch) params.set("search", currentSearch);
        if (currentFilter !== "all") params.set("filter", currentFilter);

        const query = params.toString();
        const url = `/team${query ? "?" + query : ""}`;

        try {
            const members = await apiFetch(url);
            renderCards(members);
            loadStats();
        } catch (err) {
            showToast("Failed to load team data", "error");
            console.error(err);
        }
    }

    async function loadStats() {
        try {
            const stats = await apiFetch("/stats");
            animateValue($statTotal, stats.total);
            animateValue($statAvailable, stats.available);
            animateValue($statBusy, stats.busy);
        } catch (err) {
            console.error("Stats error:", err);
        }
    }

    // ── Render Cards ───────────────────────────────────────────────
    function renderCards(members) {
        if (members.length === 0) {
            $grid.innerHTML = "";
            $emptyState.style.display = "block";
            return;
        }

        $emptyState.style.display = "none";
        $grid.innerHTML = members.map((m, i) => createCardHTML(m, i)).join("");

        // Attach toggle listeners
        $grid.querySelectorAll(".toggle-switch").forEach((toggle) => {
            toggle.addEventListener("change", handleToggle);
        });
    }

    function createCardHTML(member, index) {
        const initials = getInitials(member.name);
        const gradient = AVATAR_GRADIENTS[member.id % AVATAR_GRADIENTS.length];
        const isAvailable = member.is_available;
        const badgeClass = isAvailable ? "status-badge--available" : "status-badge--busy";
        const badgeText = isAvailable ? "Available" : "Busy";
        const timeAgo = formatTimeAgo(member.last_active);

        return `
        <div class="member-card" data-id="${member.id}" data-available="${isAvailable}" style="animation-delay: ${index * 0.06}s">
            <div class="member-avatar" style="background: ${gradient}">
                ${initials}
            </div>
            <div class="member-info">
                <div class="member-name">${escapeHTML(member.name)}</div>
                <div class="member-role">${escapeHTML(member.role)}</div>
                <div class="member-meta">
                    <span class="status-badge ${badgeClass}">
                        <span class="status-dot"></span>
                        ${badgeText}
                    </span>
                    <span class="last-active" title="${member.last_active || ""}">
                        ${timeAgo}
                    </span>
                </div>
            </div>
            <div class="toggle-wrapper" id="toggle-wrapper-${member.id}">
                <input
                    type="checkbox"
                    class="toggle-switch"
                    id="toggle-${member.id}"
                    data-member-id="${member.id}"
                    ${isAvailable ? "checked" : ""}
                    aria-label="Toggle availability for ${escapeHTML(member.name)}"
                />
                <div class="toggle-loader">
                    <div class="toggle-loader-spinner"></div>
                </div>
            </div>
        </div>`;
    }

    // ── Toggle Handler ─────────────────────────────────────────────
    async function handleToggle(e) {
        const toggle = e.target;
        const memberId = parseInt(toggle.dataset.memberId, 10);
        const newValue = toggle.checked;
        const wrapper = document.getElementById(`toggle-wrapper-${memberId}`);
        const card = toggle.closest(".member-card");

        // Show loading state
        wrapper.classList.add("loading");
        toggle.disabled = true;

        try {
            const updated = await apiFetch(`/availability/${memberId}`, {
                method: "PUT",
                body: JSON.stringify({ is_available: newValue }),
            });

            // Update card UI
            updateCardUI(card, updated);
            loadStats();

            const statusText = updated.is_available ? "Available" : "Busy";
            showToast(`${updated.name} is now ${statusText}`, "success");
        } catch (err) {
            // Rollback toggle
            toggle.checked = !newValue;
            showToast("Failed to update availability", "error");
            console.error(err);
        } finally {
            wrapper.classList.remove("loading");
            toggle.disabled = false;
        }
    }

    function updateCardUI(card, member) {
        card.dataset.available = String(member.is_available);

        const badge = card.querySelector(".status-badge");
        const lastActive = card.querySelector(".last-active");

        if (member.is_available) {
            badge.className = "status-badge status-badge--available";
            badge.innerHTML = '<span class="status-dot"></span>Available';
        } else {
            badge.className = "status-badge status-badge--busy";
            badge.innerHTML = '<span class="status-dot"></span>Busy';
        }

        lastActive.textContent = formatTimeAgo(member.last_active);
        lastActive.title = member.last_active || "";
    }

    // ── Search ─────────────────────────────────────────────────────
    $searchInput.addEventListener("input", (e) => {
        currentSearch = e.target.value.trim();
        $searchClear.style.display = currentSearch ? "flex" : "none";

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => loadTeam(), DEBOUNCE_MS);
    });

    $searchClear.addEventListener("click", () => {
        $searchInput.value = "";
        currentSearch = "";
        $searchClear.style.display = "none";
        loadTeam();
        $searchInput.focus();
    });

    // ── Filters ────────────────────────────────────────────────────
    $filterPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const filter = pill.dataset.filter;
            if (filter === currentFilter) return;

            currentFilter = filter;
            $filterPills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");
            loadTeam();
        });
    });

    // ── Dark Mode ──────────────────────────────────────────────────
    function initDarkMode() {
        const saved = localStorage.getItem("theme");
        if (saved === "dark") {
            document.documentElement.setAttribute("data-theme", "dark");
        }
    }

    $darkModeToggle.addEventListener("click", () => {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        if (isDark) {
            document.documentElement.removeAttribute("data-theme");
            localStorage.setItem("theme", "light");
        } else {
            document.documentElement.setAttribute("data-theme", "dark");
            localStorage.setItem("theme", "dark");
        }
    });

    // ── Skeletons ──────────────────────────────────────────────────
    function showSkeletons() {
        const count = 6;
        let html = "";
        for (let i = 0; i < count; i++) {
            html += `
            <div class="skeleton-card" style="animation-delay: ${i * 0.08}s">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-lines">
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line skeleton-line--short"></div>
                    <div class="skeleton-line skeleton-line--shorter"></div>
                </div>
                <div class="skeleton-toggle"></div>
            </div>`;
        }
        $grid.innerHTML = html;
        $emptyState.style.display = "none";
    }

    // ── Toast Notifications ────────────────────────────────────────
    function showToast(message, type = "success") {
        const toast = document.createElement("div");
        toast.className = `toast toast--${type}`;

        const icon = type === "success"
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;

        toast.innerHTML = `${icon}<span>${escapeHTML(message)}</span>`;
        $toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add("toast-out");
            toast.addEventListener("animationend", () => toast.remove());
        }, TOAST_DURATION);
    }

    // ── Utilities ──────────────────────────────────────────────────
    function getInitials(name) {
        return name
            .split(" ")
            .map((w) => w[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    }

    function escapeHTML(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function formatTimeAgo(dateStr) {
        if (!dateStr) return "";
        const date = new Date(dateStr.replace(" ", "T"));
        const now = new Date();
        const diffMs = now - date;
        const diffMin = Math.floor(diffMs / 60000);

        if (diffMin < 1) return "Just now";
        if (diffMin < 60) return `${diffMin}m ago`;
        const diffHrs = Math.floor(diffMin / 60);
        if (diffHrs < 24) return `${diffHrs}h ago`;
        const diffDays = Math.floor(diffHrs / 24);
        return `${diffDays}d ago`;
    }

    function animateValue(el, target) {
        const current = parseInt(el.textContent, 10) || 0;
        if (current === target) {
            el.textContent = target;
            return;
        }
        const duration = 400;
        const start = performance.now();

        function step(ts) {
            const progress = Math.min((ts - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            el.textContent = Math.round(current + (target - current) * eased);
            if (progress < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    // ── Init ───────────────────────────────────────────────────────
    initDarkMode();
    loadTeam();
})();
