"""Seed data: demo accounts + two projects that mirror the Figma mock-ups."""
from datetime import datetime, timezone
from typing import Dict, List

from auth import hash_password
from schemas import default_week

COORDINATOR_EMAIL = "pearlyn@shield.ai"
DEMO_PASSWORD = "shield123"


def _week(**overrides) -> Dict[str, str]:
    week = default_week()
    week.update(overrides)
    return week


def _members() -> List[dict]:
    return [
        {
            "id": "mem_pearlyn", "name": "Pearlyn Princy", "role": "Project Coordinator",
            "skills": ["UI/UX", "Figma", "Design"],
            "skill_proficiencies": {"UI/UX": "Advanced", "Figma": "Advanced", "Design": "Advanced"},
            "availability": "Available", "availability_percent": 85,
            "current_workload": 45, "current_tasks": ["UI Design", "Prototype review"],
            "weekly_capacity_hours": 10.0, "assigned_hours": 4.5,
            "max_tasks": 4, "email": COORDINATOR_EMAIL, "away_note": "",
            "weekly_availability": _week(),
        },
        {
            "id": "mem_sarah", "name": "Sarah", "role": "Frontend Developer",
            "skills": ["Frontend", "React", "Web Dev"],
            "skill_proficiencies": {"Frontend": "Advanced", "React": "Advanced", "Web Dev": "Intermediate"},
            "availability": "Available", "availability_percent": 80,
            "current_workload": 60, "current_tasks": ["Requirement Analysis", "Frontend"],
            "weekly_capacity_hours": 10.0, "assigned_hours": 6.0,
            "max_tasks": 4, "email": "sarah@shield.ai", "away_note": "",
            "weekly_availability": _week(Thu="Part"),
        },
        {
            "id": "mem_david", "name": "David", "role": "Backend Developer",
            "skills": ["Backend", "Node.js", "APIs"],
            "skill_proficiencies": {"Backend": "Advanced", "Node.js": "Advanced", "APIs": "Intermediate"},
            "availability": "Available", "availability_percent": 60,
            "current_workload": 50, "current_tasks": ["Backend Development"],
            "weekly_capacity_hours": 10.0, "assigned_hours": 5.0,
            "max_tasks": 4, "email": "david@shield.ai", "away_note": "Away 12–14 Nov",
            "weekly_availability": _week(Wed="Off", Thu="Off", Fri="Off"),
        },
        {
            "id": "mem_mike", "name": "Mike", "role": "Data & IoT",
            "skills": ["Data Science", "Python", "ML"],
            "skill_proficiencies": {"Data Science": "Advanced", "Python": "Advanced", "ML": "Intermediate"},
            "availability": "Busy", "availability_percent": 40,
            "current_workload": 92, "current_tasks": ["Model Training", "Hardware Setup"],
            "weekly_capacity_hours": 10.0, "assigned_hours": 9.2,
            "max_tasks": 4, "email": "mike@shield.ai", "away_note": "",
            "weekly_availability": _week(Mon="Part", Tue="Part", Wed="Part", Thu="Part", Fri="Part"),
        },
    ]


def _task(
    tid, title, desc, priority, days, deps, deliverable, skills, category, status, due, member,
    reasons=None, del_status="accepted", progress_pct=None, due_display=None, blocked_reason=""
):
    decision_map = {
        "accepted": "Accepted",
        "reviewing": "Reviewing",
        "conflict": "Conflict",
        "pending": "Pending",
        "rejected": "Rejected",
    }
    if progress_pct is None:
        progress_pct = 100 if status == "Completed" else (50 if status == "In Progress" else 0)
    if not due_display and due:
        try:
            dt = datetime.strptime(due[:10], "%Y-%m-%d")
            due_display = f"{dt.day} {dt.strftime('%b')}"
        except Exception:
            due_display = due
    fname = member["name"].split(" ")[0]
    return {
        "id": tid, "title": title, "description": desc, "priority": priority,
        "estimated_duration": f"{days} Days", "estimated_days": days, "duration_days": days,
        "dependencies": deps,
        "expected_deliverable": deliverable, "deliverable": deliverable,
        "required_skills": skills, "category": category,
        "status": status, "progress_pct": int(progress_pct),
        "blocked_reason": blocked_reason,
        "actual_start": "2026-11-05" if status in ("Completed", "In Progress", "Blocked") else None,
        "actual_end": due if status == "Completed" else None,
        "due_date": due, "due_display": due_display or "17 Nov",
        "assignee_id": member["id"], "assignee_name": fname,
        "suggested_member_id": member["id"], "suggested_member_name": member["name"],
        "assigned_member_id": member["id"], "assigned_member_name": member["name"],
        "assignment_reasons": reasons or [
            f"Has {', '.join(member['skills'][:2])} skills.",
            "Currently has a manageable workload.",
            "Available during the required period.",
            "Suitable for the task requirements.",
        ],
        "delegation_status": del_status,
        "delegation_decision": decision_map.get(del_status, "Pending"),
        "approved": del_status == "accepted",
        "comments": [
            {
                "id": f"cmt_{tid}_1",
                "author": fname,
                "role": member.get("role", "Team Member"),
                "text": (
                    f"Blocked due to {blocked_reason}."
                    if status == "Blocked" and blocked_reason
                    else f"Working on {deliverable} for {title}."
                ),
                "created_at": "2026-11-12T09:30:00+00:00",
            }
        ],
        "activity_history": [
            {
                "id": f"act_{tid}_1",
                "who": "Pearlyn Princy",
                "what": f"Assigned '{title}' to {fname} ({days} Days, due {due_display or due})",
                "when": "2026-11-05T09:00:00+00:00",
            },
            {
                "id": f"act_{tid}_2",
                "who": fname,
                "what": (
                    f"Marked status as {status} ({blocked_reason})"
                    if status == "Blocked" and blocked_reason
                    else f"Status set to {status} ({int(progress_pct)}% complete)"
                ),
                "when": "2026-11-12T10:15:00+00:00",
            },
        ],
    }


def build_isums(owner_id: str) -> dict:
    import workflow

    m = {x["id"]: x for x in _members()}
    P, S, D, M = m["mem_pearlyn"], m["mem_sarah"], m["mem_david"], m["mem_mike"]
    tasks = [
        _task("tsk_101", "Requirement Analysis", "Gather functional and hardware requirements", "High", 2, [],
              "SRS Document", ["Frontend", "React", "Web Dev"], "Requirements", "Completed", "2026-11-07", S,
              del_status="accepted", progress_pct=100, due_display="7 Nov"),
        _task("tsk_102", "UI Design", "Design the application interface", "High", 3, ["Requirement Analysis"],
              "Figma Prototype", ["UI/UX", "Figma", "Design"], "UI/UX Design", "Completed", "2026-11-10", P,
              del_status="reviewing", progress_pct=100, due_display="10 Nov"),
        _task("tsk_103", "Backend Development", "Build APIs and database layer", "High", 5, ["Requirement Analysis"],
              "REST API + Database", ["Backend", "Node.js", "APIs"], "Backend", "In Progress", "2026-11-14", D,
              del_status="accepted", progress_pct=65, due_display="14 Nov"),
        _task("tsk_104", "Frontend Development", "Implement UI screens and views", "Medium", 4, ["UI Design"],
              "Web App Build", ["Frontend", "React", "Web Dev"], "Frontend", "In Progress", "2026-11-18", S,
              del_status="pending", progress_pct=50, due_display="18 Nov"),
        _task("tsk_105", "Hardware Setup", "Assemble sensor node and microcontroller", "High", 3, ["Requirement Analysis"],
              "Working Sensor Node", ["IoT", "Hardware"], "Hardware", "Blocked", "2026-11-12", M,
              del_status="conflict", progress_pct=0, due_display="12 Nov", blocked_reason="equipment limited"),
        _task("tsk_106", "Model Training", "Train and validate prediction model", "Medium", 4, ["Backend Development"],
              "Trained Model", ["Data Science", "Python", "ML"], "Data / ML", "Pending", "2026-11-20", M,
              del_status="pending", progress_pct=0, due_display="20 Nov"),
        _task("tsk_107", "Integration", "Connect hardware, backend and UI", "High", 3,
              ["Frontend Development", "Backend Development", "Hardware Setup"],
              "Integrated Build", ["Backend", "Node.js", "APIs"], "Integration", "Pending", "2026-11-24", D,
              del_status="pending", progress_pct=0, due_display="24 Nov"),
        _task("tsk_108", "Testing", "Test workflows and edge cases", "Medium", 3, ["Integration"],
              "Test Report", ["Frontend", "React", "Web Dev"], "Testing", "Delayed", "2026-11-28", S,
              del_status="pending", progress_pct=0, due_display="28 Nov"),
    ]
    proj = {
        "id": "proj_isums", "owner_id": owner_id,
        "title": "Group Project: ISUMS",
        "description": "Integrated Sustainable Urban Mobility System",
        "project_type": "Hybrid", "deadline": "2026-12-05", "estimated_duration": "4 Weeks",
        "team_size": 4, "team_availability_days": ["Mon", "Tue", "Wed", "Thu", "Fri"], "general_notes": "",
        "allocation_mode": "Balanced", "workload_threshold": 85,
        "dependency_checks": True, "enable_dependency_checks": True, "require_approval": True,
        "audit_log": [],
        "status": "delegation",
        "current_mode": "delegate", "plan_approved": True,
        "team_members": _members(),
        "resources": {
            "software_tools": ["Figma · UI design", "Node.js + Express", "MySQL", "React", "Python (ML)"],
            "hardware_components": ["ESP32 board ×4", "Ultrasonic sensor ×6", "GPS module ×2", "Breadboard + wiring ×4"],
            "equipment": [
                {"name": "3D printer", "status": "Limited"},
                {"name": "Soldering station", "status": "Available"},
                {"name": "Lab access", "status": "Weekdays 10–4"},
            ],
            "equipment_availability": "Limited", "budget_constraints": "", "constraints_notes": "",
        },
        "tasks": tasks,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    workflow.run_hybrid_delegation_pipeline(proj, preserve_decisions=True)
    return proj


def build_campus(owner_id: str) -> dict:
    members = [x for x in _members() if x["id"] in ("mem_pearlyn", "mem_sarah", "mem_david")]
    for x in members:
        x["away_note"] = ""
        x["weekly_availability"] = _week()
        x["current_workload"] = min(x["current_workload"], 55)
    P, S, D = members
    done = [
        ("Requirement Analysis", P, "Requirements"), ("Stakeholder Interviews", P, "Requirements"),
        ("Wireframes", P, "UI/UX Design"), ("UI Design", P, "UI/UX Design"), ("Design System", P, "UI/UX Design"),
        ("Database Schema", D, "Backend"), ("Auth API", D, "Backend"), ("Energy Meter Ingest API", D, "Backend"),
        ("Login & Dashboard Shell", S, "Frontend"), ("Charts Library Setup", S, "Frontend"),
    ]
    tasks = []
    for i, (title, member, cat) in enumerate(done, start=1):
        tasks.append(_task(f"tsk_c{i:02d}", title, f"{title} for the campus energy dashboard.", "Medium", 2, [],
                           "Verified Deliverable", member["skills"][:2], cat, "Completed", f"2026-11-0{min(i, 9)}", member))
    tasks += [
        _task("tsk_c11", "Realtime Charts", "Live energy charts with websockets.", "High", 4, ["Charts Library Setup"],
              "Live Dashboard", ["Frontend", "React"], "Frontend", "In Progress", "2026-11-16", S),
        _task("tsk_c12", "Alerts Service", "Threshold alerts and email digests.", "Medium", 3, ["Auth API"],
              "Alerts Microservice", ["Backend", "APIs"], "Backend", "In Progress", "2026-11-17", D),
        _task("tsk_c13", "Usability Testing", "Run usability sessions with five students.", "Medium", 3, ["Realtime Charts"],
              "Usability Report", ["UI/UX", "Design"], "Testing", "In Progress", "2026-11-19", P),
        _task("tsk_c14", "Final Report", "Compile report and presentation.", "Low", 2, ["Usability Testing"],
              "Final Report", ["Design"], "Documentation", "Pending", "2026-11-30", P),
    ]
    return {
        "id": "proj_campus", "owner_id": owner_id,
        "title": "Smart Campus Energy Dashboard",
        "description": "Web dashboard that visualises real-time building energy usage across campus.",
        "project_type": "Software", "deadline": "2026-11-30", "estimated_duration": "3 Weeks",
        "team_size": 3, "team_availability_days": ["Mon", "Tue", "Wed", "Thu", "Fri"], "general_notes": "",
        "allocation_mode": "Skill-Based", "workload_threshold": 85,
        "dependency_checks": True, "enable_dependency_checks": True, "require_approval": True,
        "audit_log": [],
        "current_mode": "monitor", "plan_approved": True,
        "team_members": members,
        "resources": {
            "software_tools": ["Figma · UI design", "React", "Node.js + Express"],
            "hardware_components": [], "equipment": [],
            "equipment_availability": "Available", "budget_constraints": "", "constraints_notes": "",
        },
        "tasks": tasks,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


def seed_initial_data(db) -> None:
    users, projects = db["users"], db["projects"]

    def user_doc(uid, name, email, role, usn="", department="Dept. of CSE (AI & ML)", display_email=None):
        return {
            "id": uid, "name": name, "email": email,
            "display_email": display_email or email,
            "email_verified": True, "pending_email": None,
            "usn": usn, "department": department,
            "password_hash": hash_password(DEMO_PASSWORD), "role": role, "avatar": "",
            "theme": "Red & Black",
            "user_settings": default_user_settings(),
            "preferences": default_preferences(),
        }

    demo = [
        user_doc("usr_pearlyn", "Pearlyn Princy", COORDINATOR_EMAIL, "Project Coordinator", "1KG22AI001", "Dept. of CSE (AI & ML)", "pearlyn@college.edu"),
        user_doc("usr_sarah", "Sarah", "sarah@shield.ai", "Team Member", "1KG22AI002", "Dept. of CSE (AI & ML)", "sarah@college.edu"),
        user_doc("usr_david", "David", "david@shield.ai", "Team Member", "1KG22AI003", "Dept. of CSE (AI & ML)", "david@college.edu"),
        user_doc("usr_mike", "Mike", "mike@shield.ai", "Team Member", "1KG22AI004", "Dept. of CSE (AI & ML)", "mike@college.edu"),
    ]
    for u in demo:
        existing_u = users.find_one({"email": u["email"]})
        if not existing_u:
            users.insert_one(u)
        else:
            patch_u = {}
            if not existing_u.get("department"):
                patch_u["department"] = u["department"]
            if not existing_u.get("display_email"):
                patch_u["display_email"] = u["display_email"]
            if "email_verified" not in existing_u:
                patch_u["email_verified"] = True
            if not existing_u.get("theme"):
                patch_u["theme"] = "Red & Black"
            if not existing_u.get("user_settings"):
                patch_u["user_settings"] = default_user_settings()
            if patch_u:
                users.update_one({"id": existing_u["id"]}, patch_u)

    existing_isums = projects.find_one({"id": "proj_isums"})
    if not existing_isums and not projects.find({"owner_id": "usr_pearlyn"}):
        projects.insert_one(build_isums("usr_pearlyn"))
        projects.insert_one(build_campus("usr_pearlyn"))
    elif existing_isums:
        tasks = existing_isums.get("tasks", [])
        if (
            any(t.get("title") == "Documentation" and t.get("id") == "tsk_108" for t in tasks)
            or not any(t.get("rule_results") for t in tasks)
            or not any(t.get("due_display") == "7 Nov" for t in tasks)
        ):
            fresh = build_isums(existing_isums.get("owner_id", "usr_pearlyn"))
            projects.update_one(
                {"id": "proj_isums"},
                {
                    "tasks": fresh["tasks"],
                    "assignments": fresh.get("assignments", []),
                    "status": "delegation",
                },
            )


def default_user_settings() -> dict:
    return {
        "notify_delayed": True,
        "notify_blocked": True,
        "notify_overload": True,
        "notify_weekly": False,
        "ai_clarify": True,
        "ai_show_reasoning": True,
        "ai_auto_suggest": True,
        "llm_provider": "Default",
        "theme": "Red & Black",
    }


def default_preferences() -> dict:
    return {
        "allocation_mode": "Balanced",
        "workload_threshold": 85,
        "dependency_checks": True,
        "auto_dependency_checks": True,
        "require_approval": True,
        "notifications": True,
        "email_digest": False,
        "default_project_type": "Hybrid",
        "compact_mode": False,
        **default_user_settings(),
    }
