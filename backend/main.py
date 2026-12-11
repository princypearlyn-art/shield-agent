import os
import re
import base64
import random
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Depends, Security, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response, StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

import workflow
import evaluation
from database import db_collections, initialize_and_verify_database, check_database_health
from auth import hash_password, verify_password, create_access_token, decode_access_token
from schemas import (
    UserSignupSchema,
    UserLoginSchema,
    ForgotPasswordSchema,
    ResetPasswordSchema,
    ChangePasswordSchema,
    AvatarSchema,
    ProfileUpdateSchema,
    CreateProjectSchema,
    UpdateTaskSchema,
    TaskItemSchema,
    AddDependencySchema,
    DelegationRejectSchema,
    DelegationReassignSchema,
    DelegationValidateSchema,
    TaskStatusPatchSchema,
    IssueApproveSchema,
    IssueDismissSchema,
    ProjectAssistantQuerySchema,
    TeamMemberSchema,
    AssistantChatSchema,
    NotificationReadSchema,
    EvaluationRunRequestSchema,
    MetricRecordSchema,
    TestCaseCreateSchema,
    TestCaseUpdateSchema,
    EvaluationConfigPatchSchema,
    MeProfilePatchSchema,
    EmailChangeRequestSchema,
    UserSettingsPatchSchema,
    ProjectSettingsPatchSchema,
    normalize_deadline_date,
)
from seed import seed_initial_data, default_preferences, default_user_settings
from evaluation import run_evaluation_suite
from ai_orchestrator import orchestrator_agent

COORDINATOR = "Project Coordinator"
DEV_MODE = os.getenv("SHIELD_DEV_MODE", "true").lower() == "true"

@asynccontextmanager
async def lifespan(_app: FastAPI):
    db_status = initialize_and_verify_database()
    if not db_status.get("reachable"):
        raise RuntimeError(f"Database is not reachable on startup: {db_status}")
    seed_initial_data(db_collections)
    yield


app = FastAPI(
    title="S.H.I.E.L.D. — Task Delegating Orchestrator Agent API",
    version="3.0.0",
    description="Single Orchestrator Agent with 4 Role-Modes (Clarify, Plan, Delegate, Monitor) built on FastAPI, Pydantic, Gemini API, and MongoDB.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

users_col = db_collections["users"]
projects_col = db_collections["projects"]
chats_col = db_collections["chats"]

security = HTTPBearer(auto_error=False)


# ============================================================================
# AUTH HELPERS
# ============================================================================
def public_user(user: dict) -> dict:
    base_settings = default_user_settings()
    stored_settings = user.get("user_settings") or {}
    prefs = {**default_preferences(), **(user.get("preferences") or {})}
    merged_settings = {
        **base_settings,
        **{k: prefs[k] for k in base_settings if k in prefs},
        **stored_settings,
    }
    theme = user.get("theme") or merged_settings.get("theme") or "Red & Black"
    merged_settings["theme"] = theme
    display_email = user.get("display_email") or (
        "pearlyn@college.edu" if user.get("email") == "pearlyn@shield.ai" else user.get("email", "")
    )
    return {
        "id": user["id"],
        "name": user["name"],
        "email": display_email,
        "auth_email": user["email"],
        "display_email": display_email,
        "email_verified": bool(user.get("email_verified", True)),
        "pending_email": user.get("pending_email"),
        "usn": user.get("usn", ""),
        "department": user.get("department") or "Dept. of CSE (AI & ML)",
        "role": user.get("role", COORDINATOR),
        "avatar": user.get("avatar", ""),
        "avatar_url": user.get("avatar", ""),
        "theme": theme,
        "settings": merged_settings,
        "user_settings": merged_settings,
        "preferences": {**prefs, **merged_settings},
    }


def current_user(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Please log in to continue.")
    payload = decode_access_token(credentials.credentials)
    user = users_col.find_one({"id": payload.get("sub")})
    if not user:
        raise HTTPException(status_code=401, detail="Account no longer exists. Please sign up again.")
    return user


def coordinator_only(user: dict = Depends(current_user)) -> dict:
    if "coordinator" not in (user.get("role") or "").lower():
        raise HTTPException(status_code=403, detail="Only Project Coordinators can do this. Members can update their own task status.")
    return user


def can_access(project: dict, user: dict) -> bool:
    if not project:
        return False
    if project.get("owner_id") == user.get("id"):
        return True
    email = (user.get("email") or "").lower()
    uname = (user.get("name") or "").strip().lower().split(" ")[0]
    for m in project.get("team_members", []):
        if (m.get("email") or "").lower() == email:
            return True
        mname = (m.get("name") or "").replace("(You)", "").strip().lower().split(" ")[0]
        if uname and mname and uname == mname:
            return True
    return False


def is_project_member(project: dict, user: dict) -> bool:
    return can_access(project, user)


def require_project_member(project: dict, user: dict) -> None:
    if not is_project_member(project, user):
        raise HTTPException(status_code=403, detail="Only project members can edit this project's task plan.")


def visible_projects(user: dict) -> list:
    all_projs = list(projects_col.find())
    return [p for p in all_projs if can_access(p, user)]


def enrich(project: dict) -> dict:
    """Attaches avatars of registered users, derived states, current tasks, schedule, critical path, and SHIELD team analysis."""
    avatars = {u["email"].lower(): u.get("avatar", "") for u in users_col.find() if u.get("avatar")}
    out = dict(project)
    out.pop("_id", None)
    workflow.compute_project_schedule(out, validate_strict=False)
    members = []
    for m in project.get("team_members", []):
        m = dict(m)
        m["avatar"] = avatars.get((m.get("email") or "").lower(), "")
        m["state"] = workflow.member_state(m)
        m["current_tasks"] = workflow.derive_current_tasks(m, out)
        m["dynamic_workload"] = workflow.calculate_dynamic_workload(m, out)
        if not isinstance(m.get("skill_proficiencies"), dict):
            m["skill_proficiencies"] = {}
        members.append(m)
    out["team_members"] = members
    workflow.build_project_delegation_response(out)
    out["team_analysis"] = workflow.compute_team_analysis(out)
    out["dashboard"] = workflow.compute_project_dashboard(out)
    out["project_completed"] = workflow.is_project_completed(out)
    out["is_active"] = not out["project_completed"]
    if out["project_completed"] and not out.get("completed_at"):
        out["completed_at"] = datetime.now(timezone.utc).strftime("%d-%m-%y")
    return out


def get_project_for(project_id: str, user: dict) -> dict:
    proj = projects_col.find_one({"id": project_id})
    if not proj or not can_access(proj, user):
        raise HTTPException(status_code=404, detail="Project not found.")
    return proj


def find_project_by_task(task_id: str, user: dict, project_id: Optional[str] = None) -> tuple[dict, dict]:
    if project_id:
        proj = get_project_for(project_id, user)
        task = workflow.find_task(proj, task_id)
        if task is None:
            raise HTTPException(status_code=404, detail="Task not found in the specified project.")
        return proj, task
    for proj in projects_col.find():
        task = workflow.find_task(proj, task_id)
        if task is not None:
            if not can_access(proj, user):
                raise HTTPException(status_code=403, detail="You do not have access to this project.")
            return proj, task
    raise HTTPException(status_code=404, detail="Task not found.")


def save_project(project: dict, fields: list) -> dict:
    saved = projects_col.update_one({"id": project["id"]}, {k: project[k] for k in fields if k in project})
    return enrich(saved or project)


# ============================================================================
# AUTH ENDPOINTS (Splash → Login / Sign up)
# ============================================================================
@app.get("/api/health")
def health(response: Response):
    db_health = check_database_health()
    ready = bool(db_health.get("reachable"))
    if not ready:
        response.status_code = 503
    return {
        "status": "ok" if ready else "degraded",
        "ready": ready,
        "service": "shield-agent-backend",
        "database": db_health,
        "ai": orchestrator_agent.get_ai_status(),
        "time": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/auth/signup")
def signup(payload: UserSignupSchema):
    if users_col.find_one({"email": payload.email}):
        raise HTTPException(status_code=400, detail="An account with this email already exists. Try logging in.")
    user_doc = {
        "id": f"usr_{uuid.uuid4().hex[:8]}",
        "name": payload.name,
        "email": payload.email,
        "usn": (payload.usn or "").strip().upper(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "avatar": "",
        "preferences": default_preferences(),
    }
    users_col.insert_one(user_doc)
    return {"token": create_access_token(user_doc, remember=True), "user": public_user(user_doc)}


@app.post("/api/auth/login")
def login(payload: UserLoginSchema):
    raw_email = payload.email.lower().strip()
    user = users_col.find_one({"email": raw_email})
    if not user:
        for candidate in users_col.find():
            if (candidate.get("display_email") or "").lower().strip() == raw_email:
                user = candidate
                break
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if payload.role and payload.role != user.get("role"):
        raise HTTPException(
            status_code=403,
            detail=f"This account is registered as a {user.get('role')}. Pick that role to log in.",
        )
    return {"token": create_access_token(user, remember=payload.remember), "user": public_user(user)}


@app.post("/api/auth/forgot-password")
def forgot_password(payload: ForgotPasswordSchema):
    user = users_col.find_one({"email": payload.email.lower().strip()})
    response = {"message": "If that email is registered, a 6-digit reset code has been issued."}
    if user:
        code = f"{random.randint(0, 999999):06d}"
        users_col.update_one({"id": user["id"]}, {
            "reset_code_hash": hash_password(code),
            "reset_expires": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
        })
        print(f"[SHIELD AUTH] Password reset code for {user['email']}: {code}")
        if DEV_MODE:
            # No mail server is configured locally, so the code is returned for development use.
            response["dev_code"] = code
    return response


@app.post("/api/auth/reset-password")
def reset_password(payload: ResetPasswordSchema):
    user = users_col.find_one({"email": payload.email.lower().strip()})
    bad = HTTPException(status_code=400, detail="Reset code is invalid or has expired.")
    if not user or not user.get("reset_code_hash") or not user.get("reset_expires"):
        raise bad
    if datetime.fromisoformat(user["reset_expires"]) < datetime.now(timezone.utc):
        raise bad
    if not verify_password(payload.code.strip(), user["reset_code_hash"]):
        raise bad
    users_col.update_one({"id": user["id"]}, {
        "password_hash": hash_password(payload.new_password),
        "reset_code_hash": "",
        "reset_expires": "",
    })
    return {"message": "Password updated. You can log in now."}


@app.get("/api/auth/me")
def get_me(user: dict = Depends(current_user)):
    return public_user(user)


@app.put("/api/auth/profile")
def update_profile(payload: ProfileUpdateSchema, user: dict = Depends(current_user)):
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.usn is not None:
        updates["usn"] = payload.usn.strip().upper()
    if payload.role is not None:
        updates["role"] = payload.role
    if payload.preferences is not None:
        allowed = default_preferences()
        merged = {**allowed, **(user.get("preferences") or {})}
        for k, v in payload.preferences.items():
            if k in allowed and type(v) is type(allowed[k]):
                merged[k] = v
        updates["preferences"] = merged
    updated = users_col.update_one({"id": user["id"]}, updates) if updates else user

    if "name" in updates:  # keep team rosters in sync with the renamed account
        for proj in projects_col.find():
            changed = False
            for m in proj.get("team_members", []):
                if (m.get("email") or "").lower() == user["email"].lower():
                    m["name"] = updates["name"]
                    changed = True
            if changed:
                for t in proj.get("tasks", []):
                    for m in proj["team_members"]:
                        if t.get("assigned_member_id") == m["id"]:
                            t["assigned_member_name"] = m["name"]
                        if t.get("suggested_member_id") == m["id"]:
                            t["suggested_member_name"] = m["name"]
                projects_col.update_one({"id": proj["id"]}, {"team_members": proj["team_members"], "tasks": proj["tasks"]})
    return public_user(updated)


_IMG_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)$")
_MAGIC = (b"\x89PNG", b"\xff\xd8\xff", b"RIFF", b"GIF8")


@app.post("/api/auth/avatar")
def upload_avatar(payload: AvatarSchema, user: dict = Depends(current_user)):
    match = _IMG_RE.match(payload.image.strip())
    if not match:
        raise HTTPException(status_code=400, detail="Please upload a PNG, JPG, WEBP or GIF image.")
    try:
        raw = base64.b64decode(match.group(2), validate=False)
    except Exception:
        raise HTTPException(status_code=400, detail="That image could not be read.")
    if len(raw) > 900_000:
        raise HTTPException(status_code=413, detail="Image is too large (max ~900 KB after resize).")
    if not raw.startswith(_MAGIC):
        raise HTTPException(status_code=400, detail="That file does not look like a valid image.")
    updated = users_col.update_one({"id": user["id"]}, {"avatar": payload.image.strip()})
    return public_user(updated)


@app.delete("/api/auth/avatar")
def remove_avatar(user: dict = Depends(current_user)):
    return public_user(users_col.update_one({"id": user["id"]}, {"avatar": ""}))


@app.put("/api/auth/password")
def change_password(payload: ChangePasswordSchema, user: dict = Depends(current_user)):
    if not verify_password(payload.current_password, user.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    users_col.update_one({"id": user["id"]}, {"password_hash": hash_password(payload.new_password)})
    return {"message": "Password changed."}


# ============================================================================
# DASHBOARD + NOTIFICATIONS
# ============================================================================
@app.get("/api/dashboard")
def dashboard(user: dict = Depends(current_user)):
    projects = visible_projects(user)
    active_projects = [p for p in projects if not workflow.is_project_completed(p)]
    completed_projects = [p for p in projects if workflow.is_project_completed(p)]
    tasks = [t for p in active_projects for t in p.get("tasks", [])]
    return {
        "active_projects": len(active_projects),
        "completed_projects": len(completed_projects),
        "tasks_in_progress": sum(1 for t in tasks if t.get("status") == "In Progress"),
        "completed_tasks": sum(1 for t in tasks if t.get("status") == "Completed"),
        "needs_attention": sum(1 for t in tasks if t.get("status") in ("Delayed", "Blocked")),
    }


def _build_notifications(user: dict) -> list:
    out = []
    for proj in visible_projects(user):
        if user.get("role") == COORDINATOR and not proj.get("plan_approved") and proj.get("tasks"):
            out.append({
                "id": f"approve_{proj['id']}", "type": "approval", "severity": "Medium",
                "title": "Plan awaiting your approval",
                "message": f"'{proj['title']}' has {len(proj['tasks'])} tasks ready for review.",
                "project_id": proj["id"], "project_title": proj["title"], "link": "assignment-review",
            })
        for issue in orchestrator_agent.run_monitor_mode(proj).get("issues_detected", []):
            out.append({
                "id": issue["id"], "type": "conflict", "severity": issue.get("severity", "Medium"),
                "title": f"{issue['category']}: {issue['task_title']}",
                "message": issue["explanation"],
                "project_id": proj["id"], "project_title": proj["title"], "link": "monitoring",
            })
    read = set(user.get("read_notifications") or [])
    order = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}
    out.sort(key=lambda n: order.get(n["severity"], 4))
    for n in out:
        n["read"] = n["id"] in read
    return out


@app.get("/api/notifications")
def notifications(user: dict = Depends(current_user)):
    items = _build_notifications(user)
    return {"items": items, "unread": sum(1 for n in items if not n["read"])}


@app.post("/api/notifications/read")
def mark_notifications_read(payload: NotificationReadSchema, user: dict = Depends(current_user)):
    items = _build_notifications(user)
    ids = [n["id"] for n in items] if payload.all else payload.ids
    read = list(dict.fromkeys((user.get("read_notifications") or []) + ids))
    users_col.update_one({"id": user["id"]}, {"read_notifications": read})
    return {"ok": True}


# ============================================================================
# PROJECTS & TEAM
# ============================================================================
@app.get("/api/projects")
def list_projects(active_only: bool = Query(default=False), user: dict = Depends(current_user)):
    projs = visible_projects(user)
    if active_only:
        projs = [p for p in projs if not workflow.is_project_completed(p)]
    return [enrich(p) for p in projs]


@app.get("/api/projects/{project_id}")
def get_project(project_id: str, user: dict = Depends(current_user)):
    return enrich(get_project_for(project_id, user))


@app.post("/api/projects/assistant/analyze-draft")
def analyze_project_draft(data: dict, user: dict = Depends(current_user)):
    draft = data.get("draft") if isinstance(data.get("draft"), dict) else data
    prompt_text = str(data.get("prompt") or "")
    return orchestrator_agent.analyze_project_draft(draft, prompt_text=prompt_text)


@app.post("/api/projects")
def create_project(payload: CreateProjectSchema, user: dict = Depends(coordinator_only)):
    proj_id = f"proj_{uuid.uuid4().hex[:8]}"
    members = []
    for idx, m in enumerate(payload.team_members):
        md = m.model_dump()
        # Always mint a project-unique member ID so two live projects never share member IDs
        md["id"] = f"mem_{proj_id}_{idx + 1}_{uuid.uuid4().hex[:4]}"
        md["project_id"] = proj_id
        members.append(md)

    proj_doc = {
        "id": proj_id,
        "owner_id": user["id"],
        "title": payload.title,
        "description": payload.description,
        "project_type": payload.project_type,
        "deadline": payload.deadline,
        "estimated_duration": payload.estimated_duration,
        "team_size": payload.team_size or len(members),
        "team_availability_days": payload.team_availability_days,
        "general_notes": payload.general_notes,
        "allocation_mode": payload.allocation_mode,
        "enable_dependency_checks": payload.enable_dependency_checks,
        "require_approval": payload.require_approval,
        "current_mode": "clarify",
        "plan_approved": False,
        "team_members": members,
        "resources": payload.resources.model_dump(),
        "tasks": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    # Auto-run Plan + Hybrid Delegation so tasks are distributed by allocation_mode across the team.
    proj_doc["tasks"] = orchestrator_agent.run_plan_mode(proj_doc)["tasks"]
    if proj_doc.get("team_members"):
        workflow.run_hybrid_delegation_pipeline(proj_doc, orchestrator=orchestrator_agent, preserve_decisions=False)
    else:
        proj_doc["tasks"] = orchestrator_agent.run_delegate_mode(proj_doc)["tasks"]
    proj_doc["current_mode"] = "plan"
    if not payload.require_approval:
        workflow.approve_final_plan(proj_doc)

    projects_col.insert_one(proj_doc)
    return enrich(proj_doc)


@app.put("/api/projects/{project_id}")
def update_project(project_id: str, data: dict, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    allowed = {
        "title", "description", "project_type", "deadline", "estimated_duration",
        "team_size", "team_members", "team_availability_days", "general_notes",
        "allocation_mode", "enable_dependency_checks", "require_approval",
        "current_mode", "resources", "project_completed", "completed_at", "status",
    }
    fields = {k: v for k, v in data.items() if k in allowed}
    if "title" in fields and not str(fields["title"]).strip():
        raise HTTPException(status_code=422, detail="Project title cannot be empty.")
    if "deadline" in fields and fields["deadline"] is not None:
        try:
            fields["deadline"] = normalize_deadline_date(str(fields["deadline"]))
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc))
    if "team_members" in fields and isinstance(fields["team_members"], list):
        validated_members = []
        for idx, m in enumerate(fields["team_members"]):
            md = _validated_member(m) if isinstance(m, dict) else m
            if not md.get("id"):
                md["id"] = f"mem_{proj['id']}_{idx + 1}_{uuid.uuid4().hex[:4]}"
            md["project_id"] = proj["id"]
            validated_members.append(md)
        fields["team_members"] = validated_members
        if "team_size" not in fields:
            fields["team_size"] = len(validated_members)

    mode_changed = "allocation_mode" in fields and fields["allocation_mode"] != proj.get("allocation_mode")
    updated = projects_col.update_one({"id": proj["id"]}, fields)
    if data.get("replan"):
        tasks = orchestrator_agent.run_plan_mode(updated)["tasks"]
        updated["tasks"] = tasks
        if updated.get("team_members"):
            workflow.run_hybrid_delegation_pipeline(updated, orchestrator=orchestrator_agent, preserve_decisions=False)
        else:
            updated["tasks"] = orchestrator_agent.run_delegate_mode(updated)["tasks"]
        updated = projects_col.update_one(
            {"id": proj["id"]},
            {"tasks": updated["tasks"], "assignments": updated.get("assignments", []), "current_mode": "plan"},
        )
    elif mode_changed and updated.get("tasks") and updated.get("team_members"):
        workflow.run_hybrid_delegation_pipeline(updated, orchestrator=orchestrator_agent, preserve_decisions=False)
        updated = projects_col.update_one(
            {"id": proj["id"]},
            {"tasks": updated["tasks"], "assignments": updated.get("assignments", [])},
        )
    return enrich(updated)


@app.post("/api/projects/{project_id}/complete")
@app.post("/projects/{project_id}/complete")
def complete_project_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    require_project_member(proj, user)
    now_iso = datetime.now(timezone.utc).isoformat()
    completed_at = datetime.now(timezone.utc).strftime("%d-%m-%y")
    tasks = proj.get("tasks", [])
    for t in tasks:
        t["status"] = "Completed"
        t["progress_pct"] = 100
        t["blocked_reason"] = ""
        if not t.get("actual_end"):
            t["actual_end"] = now_iso[:10]

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": tasks,
            "project_completed": True,
            "completed_at": completed_at,
            "status": "completed",
            "current_mode": "completed",
        },
    )
    return enrich(updated or proj)


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: str, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    if proj.get("owner_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Only the project owner can delete it.")
    projects_col.delete_one({"id": proj["id"]})
    return {"message": "Project deleted."}


# --- Team Management ---
def _validated_member(data: dict) -> dict:
    try:
        return TeamMemberSchema(**data).model_dump()
    except ValidationError as exc:
        first = exc.errors()[0]
        raise HTTPException(status_code=422, detail=f"{'.'.join(str(x) for x in first['loc'])}: {first['msg']}")


@app.get("/api/projects/{project_id}/team-analysis")
def get_project_team_analysis(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return workflow.compute_team_analysis(proj)


@app.post("/api/projects/{project_id}/members")
def add_team_member(project_id: str, data: dict, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    if isinstance(data.get("current_tasks"), str):
        data["current_tasks"] = [s.strip() for s in data["current_tasks"].replace("·", ",").split(",") if s.strip()]
    md = _validated_member({**data, "id": None})
    md["id"] = f"mem_{proj['id']}_{uuid.uuid4().hex[:6]}"
    md["project_id"] = proj["id"]
    members = proj.get("team_members", []) + [md]
    return enrich(projects_col.update_one({"id": proj["id"]}, {"team_members": members, "team_size": len(members)}))


@app.put("/api/projects/{project_id}/members/{member_id}")
def update_team_member(project_id: str, member_id: str, data: dict, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    members = proj.get("team_members", [])
    idx = next((i for i, m in enumerate(members) if m.get("id") == member_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Team member not found.")

    target = members[idx]
    is_self = (
        (target.get("email") or "").lower() == user["email"].lower()
        or user.get("name", "").strip().lower().split(" ")[0] in (target.get("name") or "").lower()
    )
    if user.get("role") != COORDINATOR and not is_self:
        raise HTTPException(
            status_code=403,
            detail="Team members can only update their own availability and profile details.",
        )

    clean = {k: v for k, v in data.items() if k not in ("id", "avatar", "state", "dynamic_workload")}
    if isinstance(clean.get("current_tasks"), str):
        clean["current_tasks"] = [s.strip() for s in clean["current_tasks"].replace("·", ",").split(",") if s.strip()]

    merged = _validated_member({**target, **clean})
    merged["id"] = member_id
    members[idx] = merged
    tasks = proj.get("tasks", [])
    for t in tasks:
        if t.get("assigned_member_id") == member_id:
            t["assigned_member_name"] = merged["name"]
        if t.get("suggested_member_id") == member_id:
            t["suggested_member_name"] = merged["name"]
    return enrich(projects_col.update_one({"id": proj["id"]}, {"team_members": members, "tasks": tasks}))


@app.delete("/api/projects/{project_id}/members/{member_id}")
def remove_team_member(
    project_id: str,
    member_id: str,
    reassign_to: Optional[str] = None,
    user: dict = Depends(coordinator_only),
):
    proj = get_project_for(project_id, user)
    members = proj.get("team_members", [])
    target = next((m for m in members if m.get("id") == member_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Team member not found.")
    if (target.get("email") or "").lower() == user["email"].lower():
        raise HTTPException(status_code=400, detail="You cannot remove yourself from your own project.")

    remaining_members = [m for m in members if m.get("id") != member_id]
    replacement = next((m for m in remaining_members if m.get("id") == reassign_to), None) if reassign_to else None

    tasks = proj.get("tasks", [])
    reassigned_titles = []
    for t in tasks:
        if t.get("assigned_member_id") == member_id or t.get("suggested_member_id") == member_id:
            if replacement:
                t["assigned_member_id"] = replacement["id"]
                t["assigned_member_name"] = replacement["name"]
                t["suggested_member_id"] = replacement["id"]
                t["suggested_member_name"] = replacement["name"]
                t["delegation_decision"] = "Changed"
                t["assignment_reasons"] = [
                    f"Reassigned from {target['name']} to {replacement['name']} upon member removal.",
                ] + (t.get("assignment_reasons") or [])[:2]
                if t.get("status") != "Completed" and t.get("title"):
                    reassigned_titles.append(t["title"])
            else:
                t["assigned_member_id"] = t["assigned_member_name"] = None
                t["suggested_member_id"] = t["suggested_member_name"] = None
                t["delegation_decision"] = "Pending"
                t["approved"] = False
                t["assignment_reasons"] = [f"{target['name']} left the team — re-run Hybrid Delegation to reassign."]

    if replacement:
        target_ct = workflow.derive_current_tasks(target, proj)
        rep_ct = workflow.derive_current_tasks(replacement, proj)
        for ct_title in (reassigned_titles or target_ct):
            if ct_title and ct_title not in rep_ct:
                rep_ct.append(ct_title)
        replacement["current_tasks"] = rep_ct
        replacement["current_workload"] = min(100, int(replacement.get("current_workload", 45)) + 15)

    return enrich(projects_col.update_one(
        {"id": proj["id"]}, {"team_members": remaining_members, "team_size": len(remaining_members), "tasks": tasks}
    ))


@app.post("/api/projects/{project_id}/members/recalculate-workloads")
def recalculate_member_workloads(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    members = proj.get("team_members", [])
    for m in members:
        dyn = workflow.calculate_dynamic_workload(m, proj)
        m["current_workload"] = dyn["workload_percent"]
        m["assigned_hours"] = dyn["assigned_hours"]
        m["weekly_capacity_hours"] = dyn["capacity_hours"]
        if dyn["active_task_titles"]:
            m["current_tasks"] = dyn["active_task_titles"][:3]
    return enrich(projects_col.update_one({"id": proj["id"]}, {"team_members": members}))


@app.post("/api/projects/{project_id}/members/redistribute")
def redistribute_member_workload(project_id: str, data: dict, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    from_id = data.get("from_member_id")
    to_id = data.get("to_member_id")
    task_title = (data.get("task_title") or "").strip()

    members = proj.get("team_members", [])
    from_m = next((m for m in members if m.get("id") == from_id), None)
    to_m = next((m for m in members if m.get("id") == to_id), None)
    if not from_m or not to_m:
        raise HTTPException(status_code=404, detail="Source or target team member not found.")

    from_ct = workflow.derive_current_tasks(from_m, proj)
    to_ct = workflow.derive_current_tasks(to_m, proj)
    moved_title = task_title or (from_ct[-1] if from_ct else "Hardware Setup")

    from_m["current_tasks"] = [t for t in from_ct if t.lower() != moved_title.lower()] or from_ct[:-1]
    if moved_title not in to_ct:
        to_ct.append(moved_title)
    to_m["current_tasks"] = to_ct

    from_m["current_workload"] = max(20, int(from_m.get("current_workload", 92)) - 22)
    if from_m["current_workload"] < workflow.OVERLOAD_THRESHOLD and from_m.get("availability") in ("Busy", "Overloaded"):
        from_m["availability"] = "Available"
    to_m["current_workload"] = min(84, int(to_m.get("current_workload", 45)) + 18)

    tasks = proj.get("tasks", [])
    for t in tasks:
        if t.get("title", "").lower() == moved_title.lower() or (
            t.get("assigned_member_id") == from_id and moved_title.lower() in t.get("title", "").lower()
        ):
            t["assigned_member_id"] = to_m["id"]
            t["assigned_member_name"] = to_m["name"]
            t["delegation_decision"] = "Changed"
            t["assignment_reasons"] = [
                f"SHIELD Workload Redistribution: Offloaded from {from_m['name']} to {to_m['name']} to resolve overload.",
            ] + (t.get("assignment_reasons") or [])[:2]

    return enrich(projects_col.update_one({"id": proj["id"]}, {"team_members": members, "tasks": tasks}))


# ============================================================================
# ORCHESTRATOR ROLE-MODES
# ============================================================================
@app.post("/api/projects/{project_id}/orchestrate/clarify")
def orchestrate_clarify(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return orchestrator_agent.run_clarify_mode(proj)


@app.post("/api/projects/{project_id}/orchestrate/plan")
def orchestrate_plan(project_id: str, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    result = orchestrator_agent.run_plan_mode(proj)
    proj["tasks"] = result["tasks"]
    if proj.get("team_members"):
        workflow.run_hybrid_delegation_pipeline(proj, orchestrator=orchestrator_agent, preserve_decisions=False)
    else:
        proj["tasks"] = orchestrator_agent.run_delegate_mode(proj)["tasks"]
    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "current_mode": "plan",
            "plan_approved": False,
        },
    )
    return {"mode": "plan", "tasks": proj["tasks"], "latency_ms": result["latency_ms"], "project": enrich(updated)}


@app.post("/api/projects/{project_id}/orchestrate/delegate")
def orchestrate_delegate(
    project_id: str,
    data: Optional[dict] = None,
    user: dict = Depends(coordinator_only),
):
    t0 = time.perf_counter()
    proj = get_project_for(project_id, user)
    if isinstance(data, dict):
        req_mode = (data.get("allocation_mode") or data.get("mode") or "").strip()
        if req_mode in ("Balanced", "Skill-Based", "Load-Based"):
            proj["allocation_mode"] = req_mode

    for t in proj.get("tasks", []):  # a fresh run replaces earlier suggestions so work distributes by allocation mode
        if t.get("status") != "Completed":
            t["assigned_member_id"] = t["assigned_member_name"] = None
            t["delegation_status"] = "pending"
            t["delegation_decision"] = "Pending"
            t["rejected_member_ids"] = []
        t["approved"] = False

    if proj.get("team_members"):
        workflow.run_hybrid_delegation_pipeline(proj, orchestrator=orchestrator_agent, preserve_decisions=False)
        tasks_out = proj["tasks"]
        passing = sum(1 for t in tasks_out if (t.get("rule_results") or {}).get("passed_all", True))
        rule_rate = round((passing / max(len(tasks_out), 1)) * 100, 1)
    else:
        del_res = orchestrator_agent.run_delegate_mode(proj)
        tasks_out = del_res["tasks"]
        rule_rate = del_res.get("rule_compliance_rate", 0)

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "allocation_mode": proj.get("allocation_mode", "Balanced"),
            "tasks": tasks_out,
            "assignments": proj.get("assignments", []),
            "current_mode": "delegate",
            "plan_approved": False,
        },
    )
    return {
        "mode": "delegate",
        "allocation_mode": proj.get("allocation_mode", "Balanced"),
        "tasks": tasks_out,
        "rule_compliance_rate": rule_rate,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        "project": enrich(updated),
    }


@app.get("/api/projects/{project_id}/orchestrate/monitor")
def orchestrate_monitor(project_id: str, user: dict = Depends(current_user)):
    return orchestrator_agent.run_monitor_mode(get_project_for(project_id, user))


# ============================================================================
# TASK PLANNING, SCHEDULE, DEPENDENCIES, DELEGATION DECISIONS & HUMAN APPROVAL
# ============================================================================
def _schedule_response(proj: dict, extra: Optional[dict] = None) -> dict:
    enriched = enrich(proj)
    sched = enriched.get("schedule", {})
    out = {
        **enriched,
        "project_id": enriched["id"],
        "project_status": enriched.get("status", "planning"),
        "tasks": enriched.get("tasks", []),
        "dependencies": enriched.get("task_dependencies", []),
        "schedule": sched,
        "critical_path": sched.get("critical_path", []),
        "critical_path_short": sched.get("critical_path_short", []),
        "critical_path_ids": sched.get("critical_path_ids", []),
        "total_duration_days": sched.get("total_duration_days", 0),
        "project": enriched,
    }
    if extra:
        out.update(extra)
    return out


@app.get("/api/projects/{project_id}/tasks")
@app.get("/projects/{project_id}/tasks")
def get_project_tasks(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return _schedule_response(proj)


@app.post("/api/projects/{project_id}/tasks")
@app.post("/projects/{project_id}/tasks")
def add_manual_task(project_id: str, data: dict, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    require_project_member(proj, user)

    title = str(data.get("title") or "").strip()
    if len(title) < 2:
        raise HTTPException(status_code=422, detail="Task title must be at least 2 characters.")

    raw_days = data.get("duration_days") if data.get("duration_days") is not None else data.get("estimated_days")
    if raw_days is None and data.get("estimated_duration"):
        raw_days = workflow._parse_days(data.get("estimated_duration"), 3)
    try:
        days = int(raw_days if raw_days is not None else 3)
    except (ValueError, TypeError):
        raise HTTPException(status_code=422, detail="Duration must be a valid number of days.")
    if not 1 <= days <= 90:
        raise HTTPException(status_code=422, detail="Duration must be between 1 and 90 days.")

    priority = str(data.get("priority") or "Medium").strip()
    if priority not in ("High", "Medium", "Low", "Critical"):
        raise HTTPException(status_code=422, detail="Priority must be High, Medium, or Low.")

    deliv = str(data.get("deliverable") or data.get("expected_deliverable") or "").strip()
    if not deliv:
        raise HTTPException(status_code=422, detail="Expected Deliverable is required.")

    raw_deps = data.get("dependency_ids") if data.get("dependency_ids") is not None else data.get("dependencies", [])
    if isinstance(raw_deps, str):
        raw_deps = [s.strip() for s in raw_deps.split(",") if s.strip() and s.strip() not in ("—", "-")]

    try:
        draft = TaskItemSchema(
            id=f"tsk_{uuid.uuid4().hex[:6]}",
            project_id=proj["id"],
            title=title,
            description=str(data.get("description") or "").strip(),
            priority=priority,
            estimated_days=days,
            duration_days=days,
            estimated_duration=f"{days} Day" if days == 1 else f"{days} Days",
            dependencies=list(raw_deps or []),
            expected_deliverable=deliv,
            deliverable=deliv,
            required_skills=data.get("required_skills", []) or ["General"],
            category=data.get("category", "Engineering"),
            status=data.get("status", "Pending"),
            due_date=data.get("due_date") or proj.get("deadline"),
        )
    except (ValidationError, ValueError, TypeError) as exc:
        detail = exc.errors()[0]["msg"] if isinstance(exc, ValidationError) else "Invalid task details."
        raise HTTPException(status_code=422, detail=detail)

    task = draft.model_dump()
    member = workflow.find_member(proj, data.get("assigned_member_id") or data.get("assignee_id"))
    if member:
        task.update({
            "assignee_id": member["id"], "assignee_name": member["name"].split(" ")[0],
            "assigned_member_id": member["id"], "assigned_member_name": member["name"],
            "suggested_member_id": member["id"], "suggested_member_name": member["name"],
            "delegation_decision": "Accepted",
        })
    task["assignment_reasons"] = ["Manually created during Task Planning."]
    tasks = list(proj.get("tasks", []))
    if not member and proj.get("team_members"):
        # Only the new task is delegated, so earlier human decisions stay untouched.
        task = orchestrator_agent.run_delegate_mode({**proj, "tasks": [task]})["tasks"][0]

    # Validate DAG with the new task before saving
    probe_proj = {**proj, "tasks": tasks + [dict(task)]}
    try:
        workflow.compute_project_schedule(probe_proj, validate_strict=True)
    except workflow.ScheduleError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": probe_proj["tasks"],
            "task_dependencies": probe_proj.get("task_dependencies", []),
            "plan_approved": False,
            "plan_locked": False,
            "status": "planning",
        },
    )
    created_task = workflow.find_task(updated_proj, task["id"]) or task
    return _schedule_response(updated_proj, {"task": created_task})


def _perform_task_update(proj: dict, task_id: str, payload: UpdateTaskSchema, user: dict) -> dict:
    require_project_member(proj, user)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    task = workflow.find_task(proj, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found.")

    if "title" in updates and len(str(updates["title"]).strip()) < 2:
        raise HTTPException(status_code=422, detail="Task title must be at least 2 characters.")
    if "deliverable" in updates and not str(updates["deliverable"]).strip():
        raise HTTPException(status_code=422, detail="Expected Deliverable cannot be empty.")
    if "expected_deliverable" in updates and not str(updates["expected_deliverable"]).strip():
        raise HTTPException(status_code=422, detail="Expected Deliverable cannot be empty.")

    for dur_field in ("duration_days", "estimated_days"):
        if updates.get(dur_field) is not None and not 1 <= int(updates[dur_field]) <= 90:
            raise HTTPException(status_code=422, detail="Duration must be between 1 and 90 days.")

    if {
        "priority", "estimated_days", "duration_days", "estimated_duration",
        "assigned_member_id", "assignee_id", "delegation_decision", "title",
        "dependencies", "dependency_ids", "deliverable", "expected_deliverable",
    } & set(updates):
        proj["plan_approved"] = False
        proj["plan_locked"] = False
        if "approved" not in updates and "delegation_decision" not in updates:
            updates["approved"] = False

    try:
        workflow.apply_task_update(proj, task_id, updates, validate_dag=True)
    except workflow.ScheduleError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    workflow.sync_project_completion_state(proj)
    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "task_dependencies": proj.get("task_dependencies", []),
            "plan_approved": proj.get("plan_approved", False),
            "plan_locked": proj.get("plan_locked", False),
            "project_completed": proj.get("project_completed", False),
            "completed_at": proj.get("completed_at"),
            "status": proj.get("status", "planning"),
        },
    )
    updated_task = workflow.find_task(updated_proj, task_id)
    return _schedule_response(updated_proj, {"task": updated_task})


@app.put("/api/projects/{project_id}/tasks/{task_id}")
@app.patch("/api/projects/{project_id}/tasks/{task_id}")
@app.put("/projects/{project_id}/tasks/{task_id}")
@app.patch("/projects/{project_id}/tasks/{task_id}")
def update_project_task(project_id: str, task_id: str, payload: UpdateTaskSchema, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return _perform_task_update(proj, task_id, payload, user)


@app.patch("/api/tasks/{task_id}")
@app.patch("/tasks/{task_id}")
@app.put("/api/tasks/{task_id}")
@app.put("/tasks/{task_id}")
def patch_task_by_id(task_id: str, payload: UpdateTaskSchema, user: dict = Depends(current_user)):
    proj, _ = find_project_by_task(task_id, user)
    return _perform_task_update(proj, task_id, payload, user)


def _perform_task_delete(proj: dict, task_id: str, user: dict) -> dict:
    require_project_member(proj, user)
    removed = workflow.delete_task_and_cleanup_deps(proj, task_id)
    if removed is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "task_dependencies": proj.get("task_dependencies", []),
            "plan_approved": False,
            "plan_locked": False,
        },
    )
    return _schedule_response(updated_proj, {"deleted_task_id": task_id})


@app.delete("/api/projects/{project_id}/tasks/{task_id}")
@app.delete("/projects/{project_id}/tasks/{task_id}")
def delete_project_task(project_id: str, task_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return _perform_task_delete(proj, task_id, user)


@app.delete("/api/tasks/{task_id}")
@app.delete("/tasks/{task_id}")
def delete_task_by_id(task_id: str, user: dict = Depends(current_user)):
    proj, _ = find_project_by_task(task_id, user)
    return _perform_task_delete(proj, task_id, user)


@app.post("/api/tasks/{task_id}/dependencies")
@app.post("/tasks/{task_id}/dependencies")
def add_dependency_endpoint(task_id: str, payload: AddDependencySchema, user: dict = Depends(current_user)):
    proj, _ = find_project_by_task(task_id, user)
    require_project_member(proj, user)
    dep_ref = (payload.dependsOnId or payload.depends_on_id or payload.depends_on_task_id or "").strip()
    if not dep_ref:
        raise HTTPException(status_code=422, detail="dependsOnId is required.")
    try:
        updated_task = workflow.add_task_dependency(proj, task_id, dep_ref)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except workflow.ScheduleError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "task_dependencies": proj.get("task_dependencies", []),
            "plan_approved": False,
            "plan_locked": False,
        },
    )
    return _schedule_response(updated_proj, {"task": updated_task})


@app.delete("/api/tasks/{task_id}/dependencies/{depends_on_id}")
@app.delete("/tasks/{task_id}/dependencies/{depends_on_id}")
def remove_dependency_endpoint(task_id: str, depends_on_id: str, user: dict = Depends(current_user)):
    proj, _ = find_project_by_task(task_id, user)
    require_project_member(proj, user)
    try:
        updated_task = workflow.remove_task_dependency(proj, task_id, depends_on_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "task_dependencies": proj.get("task_dependencies", []),
            "plan_approved": False,
            "plan_locked": False,
        },
    )
    return _schedule_response(updated_proj, {"task": updated_task})


@app.post("/api/projects/{project_id}/schedule")
@app.post("/projects/{project_id}/schedule")
def recompute_schedule_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    try:
        workflow.compute_project_schedule(proj, validate_strict=True)
    except workflow.ScheduleError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {"tasks": proj["tasks"], "task_dependencies": proj.get("task_dependencies", [])},
    )
    return _schedule_response(updated_proj)


@app.post("/api/projects/{project_id}/confirm-plan")
@app.post("/projects/{project_id}/confirm-plan")
def confirm_task_plan_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    require_project_member(proj, user)
    try:
        workflow.confirm_task_plan(proj)
    except workflow.ScheduleError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    # Ensure AI/hybrid delegation suggestions exist for all tasks entering Step 3
    if proj.get("team_members") and any(not t.get("suggested_member_id") and not t.get("assigned_member_id") for t in proj.get("tasks", [])):
        del_res = orchestrator_agent.run_delegate_mode(proj)
        proj["tasks"] = del_res["tasks"]
        workflow.compute_project_schedule(proj, validate_strict=False)

    updated_proj = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "task_dependencies": proj.get("task_dependencies", []),
            "plan_locked": True,
            "status": "delegation",
            "current_mode": "delegate",
        },
    )
    return _schedule_response(
        updated_proj,
        {"message": f"Task plan locked ({len(proj['tasks'])} tasks) and passed to Step 3: Hybrid Delegation."},
    )


# ============================================================================
# STEP 3: HYBRID DELEGATION REST ENDPOINTS
# ============================================================================
def _delegation_payload_with_project(proj: dict, extra: Optional[dict] = None) -> dict:
    enriched = enrich(proj)
    res = workflow.build_project_delegation_response(enriched, extra)
    res["project"] = enriched
    return res


@app.post("/api/projects/{project_id}/delegation/generate")
@app.post("/projects/{project_id}/delegation/generate")
def generate_project_delegation_endpoint(
    project_id: str,
    data: Optional[dict] = None,
    user: dict = Depends(current_user),
):
    proj = get_project_for(project_id, user)
    require_project_member(proj, user)
    preserve = True
    if isinstance(data, dict):
        req_mode = (data.get("allocation_mode") or data.get("mode") or "").strip()
        if req_mode in ("Balanced", "Skill-Based", "Load-Based"):
            proj["allocation_mode"] = req_mode
            preserve = False
        if data.get("redistribute") or data.get("force"):
            preserve = False
    if not preserve:
        for t in proj.get("tasks", []):
            if t.get("status") != "Completed":
                t["delegation_status"] = "pending"
                t["delegation_decision"] = "Pending"
                t["rejected_member_ids"] = []
                t["approved"] = False
    workflow.run_hybrid_delegation_pipeline(proj, orchestrator=orchestrator_agent, preserve_decisions=preserve)
    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "allocation_mode": proj.get("allocation_mode", "Balanced"),
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "status": "delegation",
            "current_mode": "delegate",
        },
    )
    return _delegation_payload_with_project(updated)


@app.get("/api/projects/{project_id}/delegation")
@app.get("/projects/{project_id}/delegation")
def get_project_delegation_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    # If tasks don't have delegation rule results yet, run pipeline automatically
    if proj.get("tasks") and any(not t.get("rule_results") for t in proj.get("tasks", [])):
        workflow.run_hybrid_delegation_pipeline(proj, orchestrator=orchestrator_agent, preserve_decisions=True)
        proj = projects_col.update_one(
            {"id": proj["id"]},
            {"tasks": proj["tasks"], "assignments": proj.get("assignments", [])},
        )
    return _delegation_payload_with_project(proj)


@app.post("/api/tasks/{task_id}/delegation/accept")
@app.post("/tasks/{task_id}/delegation/accept")
def accept_task_delegation_endpoint(
    task_id: str,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    require_project_member(proj, user)
    try:
        res = workflow.accept_task_delegation(proj, task_id, user_name=user.get("name", "Coordinator"))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    return _delegation_payload_with_project(updated, {"task": res.get("task"), "audit_entry": res.get("audit_entry")})


@app.post("/api/tasks/{task_id}/delegation/reject")
@app.post("/tasks/{task_id}/delegation/reject")
def reject_task_delegation_endpoint(
    task_id: str,
    payload: Optional[DelegationRejectSchema] = None,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    require_project_member(proj, user)
    reason = (payload.reason if payload else "") or ""
    try:
        res = workflow.reject_task_delegation(proj, task_id, reason=reason, user_name=user.get("name", "Coordinator"))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    return _delegation_payload_with_project(updated, {"task": res.get("task"), "audit_entry": res.get("audit_entry")})


@app.post("/api/tasks/{task_id}/delegation/reassign")
@app.post("/tasks/{task_id}/delegation/reassign")
def reassign_task_delegation_endpoint(
    task_id: str,
    payload: DelegationReassignSchema,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    require_project_member(proj, user)
    member_id = (payload.memberId or payload.member_id or "").strip()
    override_reason = (payload.overrideReason or payload.override_reason or "").strip()
    if not member_id:
        raise HTTPException(status_code=422, detail="memberId is required.")
    try:
        res = workflow.reassign_task_delegation(
            proj,
            task_id,
            member_id=member_id,
            override_reason=override_reason,
            user_name=user.get("name", "Coordinator"),
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    return _delegation_payload_with_project(updated, {"task": res.get("task"), "audit_entry": res.get("audit_entry")})


@app.post("/api/tasks/{task_id}/delegation/validate")
@app.post("/tasks/{task_id}/delegation/validate")
def validate_task_delegation_endpoint(
    task_id: str,
    payload: Optional[DelegationValidateSchema] = None,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    member_id = ((payload.memberId or payload.member_id) if payload else None) or None
    try:
        return workflow.validate_task_delegation_dry_run(proj, task_id, member_id=member_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/projects/{project_id}/delegation/confirm")
@app.post("/projects/{project_id}/delegation/confirm")
def confirm_project_delegation_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    require_project_member(proj, user)
    try:
        res = workflow.confirm_project_delegation(proj, user_name=user.get("name", "Coordinator"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "assignments": proj.get("assignments", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
            "delegation_locked": True,
            "plan_approved": True,
            "status": "review",
            "current_mode": "review",
        },
    )
    return _delegation_payload_with_project(
        updated,
        {"message": res.get("message"), "audit_entry": res.get("audit_entry")},
    )


@app.post("/api/projects/{project_id}/approve-final-plan")
def approve_final_plan(project_id: str, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    try:
        workflow.approve_final_plan(proj)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    updated = projects_col.update_one(
        {"id": proj["id"]},
        {"tasks": proj["tasks"], "plan_approved": True, "current_mode": "monitor", "status": "delegation"},
    )
    return {
        "message": f"Final plan approved — {len(proj['tasks'])} tasks locked and now tracked by Monitoring.",
        "project": enrich(updated),
    }


@app.post("/api/projects/{project_id}/apply-reassignment")
def apply_monitor_reassignment(project_id: str, data: dict, user: dict = Depends(coordinator_only)):
    proj = get_project_for(project_id, user)
    if workflow.apply_reassignment(proj, data) is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    return enrich(projects_col.update_one({"id": proj["id"]}, {"tasks": proj["tasks"]}))


# ============================================================================
# PROJECT DASHBOARD & LIVE MONITORING ENDPOINTS
# ============================================================================
def _find_project_by_issue(issue_id: str, user: dict, project_id: Optional[str] = None) -> dict:
    if project_id:
        return get_project_for(project_id, user)
    for proj in projects_col.find():
        if not can_access(proj, user):
            continue
        dash = workflow.compute_project_dashboard(proj)
        if any(i["id"] == issue_id or f"iss_{i['type']}" == issue_id for i in dash["issues"]):
            return proj
        if any(g["id"] == issue_id or g["issue_id"] == issue_id for g in dash["issue_groups"]):
            return proj
    raise HTTPException(status_code=404, detail="Issue not found in your projects.")


@app.get("/api/projects/{project_id}/dashboard")
@app.get("/projects/{project_id}/dashboard")
def get_project_dashboard_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    dash = workflow.compute_project_dashboard(proj, orchestrator=orchestrator_agent)
    dash["project"] = enrich(proj)
    return dash


@app.get("/api/projects/{project_id}/events")
@app.get("/projects/{project_id}/events")
def stream_project_events_endpoint(
    project_id: str,
    token: Optional[str] = Query(default=None),
    credentials: HTTPAuthorizationCredentials = Security(security),
):
    import json

    raw_token = (credentials.credentials if credentials else None) or token
    if not raw_token:
        raise HTTPException(status_code=401, detail="Authentication token required for event stream.")
    payload = decode_access_token(raw_token)
    user = users_col.find_one({"id": payload.get("sub")})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid user session.")
    proj = get_project_for(project_id, user)

    def _event_generator():
        dash = workflow.compute_project_dashboard(proj)
        yield f"event: dashboard_update\ndata: {json.dumps(dash, default=str)}\n\n"

    return StreamingResponse(
        _event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/tasks/{task_id}")
@app.get("/tasks/{task_id}")
def get_task_drawer_endpoint(
    task_id: str,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    try:
        return workflow.get_task_drawer_details(proj, task_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.patch("/api/tasks/{task_id}/status")
@app.patch("/tasks/{task_id}/status")
def patch_task_status_endpoint(
    task_id: str,
    payload: TaskStatusPatchSchema,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj, _ = find_project_by_task(task_id, user, project_id=project_id)
    require_project_member(proj, user)
    try:
        dash = workflow.update_task_status_and_progress(
            proj,
            task_id,
            status=payload.status,
            reason=payload.reason or payload.blocked_reason,
            progress_pct=payload.progress_pct,
            comment=payload.comment,
            user=user,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "notifications": proj.get("notifications", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
            "project_completed": proj.get("project_completed", False),
            "completed_at": proj.get("completed_at"),
            "status": proj.get("status", "monitoring"),
        },
    )
    dash["project"] = enrich(updated or proj)
    dash["drawer"] = workflow.get_task_drawer_details(updated or proj, task_id)
    return dash


@app.get("/api/projects/{project_id}/issues")
@app.get("/projects/{project_id}/issues")
def get_project_issues_endpoint(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    return workflow.detect_project_issues(proj, orchestrator=orchestrator_agent)


@app.post("/api/issues/{issue_id}/approve")
@app.post("/issues/{issue_id}/approve")
def approve_issue_endpoint(
    issue_id: str,
    payload: Optional[IssueApproveSchema] = None,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj = _find_project_by_issue(issue_id, user, project_id=project_id)
    try:
        dash = workflow.approve_detected_issue(
            proj,
            issue_id,
            payload=payload.model_dump(exclude_none=True) if payload else {},
            user=user,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "tasks": proj["tasks"],
            "team_members": proj["team_members"],
            "dismissed_issue_ids": proj.get("dismissed_issue_ids", []),
            "issues_history": proj.get("issues_history", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    dash["project"] = enrich(updated or proj)
    return dash


@app.post("/api/issues/{issue_id}/dismiss")
@app.post("/issues/{issue_id}/dismiss")
def dismiss_issue_endpoint(
    issue_id: str,
    payload: Optional[IssueDismissSchema] = None,
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    proj = _find_project_by_issue(issue_id, user, project_id=project_id)
    require_project_member(proj, user)
    dash = workflow.dismiss_detected_issue(
        proj,
        issue_id,
        reason=(payload.reason if payload else "") or "",
        user=user,
    )
    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "dismissed_issue_ids": proj.get("dismissed_issue_ids", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    dash["project"] = enrich(updated or proj)
    return dash


@app.post("/api/projects/{project_id}/assistant")
@app.post("/projects/{project_id}/assistant")
def project_assistant_endpoint(
    project_id: str,
    payload: ProjectAssistantQuerySchema,
    user: dict = Depends(current_user),
):
    proj = get_project_for(project_id, user)
    chats_col.insert_one({
        "id": f"msg_{uuid.uuid4().hex[:8]}",
        "user_id": user["id"],
        "project_id": proj.get("id"),
        "sender": "user",
        "mode": payload.mode or "monitor",
        "text": payload.prompt,
    })
    fallback_result = workflow.answer_grounded_project_assistant(proj, payload.prompt)
    llm_pref = (user.get("user_settings") or {}).get("llm_provider")
    result = orchestrator_agent.answer_assistant_llm(
        proj,
        payload.prompt,
        mode=fallback_result.get("mode") or payload.mode or "monitor",
        fallback_text=fallback_result.get("response", ""),
        llm_provider=llm_pref,
    )
    chats_col.insert_one({
        "id": f"msg_{uuid.uuid4().hex[:8]}",
        "user_id": user["id"],
        "project_id": proj.get("id"),
        "sender": "agent",
        "mode": result["mode"],
        "text": result["response"],
    })
    return result


# ============================================================================
# AI ASSISTANT
# ============================================================================
def _assistant_reply(proj: dict, mode: str, prompt: str) -> dict:
    q = prompt.lower()
    if not proj:
        return {
            "mode": "clarify",
            "response": "S.H.I.E.L.D.: You don't have a project yet. Open Create Project and describe your idea — I'll ask for anything missing, then plan it.",
        }

    if "conflict" in q or "delay" in q or "block" in q or "unavailable" in q or "adjust" in q or mode == "monitor":
        mon = orchestrator_agent.run_monitor_mode(proj)
        issues = mon.get("issues_detected", [])
        if not issues:
            reply = f"S.H.I.E.L.D. [MONITOR]: All {mon['counts']['total']} tasks in '{proj.get('title')}' are running smoothly with 0 conflicts."
        else:
            bullets = "\n".join(
                f"• [{i['category']}] {i['task_title']} (Assigned: {i['current_assignee']}) → {i['recommended_action']}"
                for i in issues
            )
            reply = f"S.H.I.E.L.D. [MONITOR] detected {len(issues)} active issues in '{proj.get('title')}':\n{bullets}"
        return {"mode": "monitor", "response": reply}

    if "allocat" in q or "assign" in q or "delegate" in q or "team" in q or mode == "delegate":
        tasks = [t for t in proj.get("tasks", []) if t.get("status") != "Completed"]
        if not tasks:
            return {"mode": "delegate", "response": f"S.H.I.E.L.D. [DELEGATE]: '{proj.get('title')}' has no open tasks to allocate."}
        bullets = "\n".join(
            f"• {t['title']} ({t['priority']}) → {t.get('assigned_member_name') or 'Unassigned'}"
            f" | {(t.get('assignment_reasons') or [''])[0]}"
            for t in tasks
        )
        return {"mode": "delegate", "response": f"S.H.I.E.L.D. [DELEGATE] allocation for '{proj.get('title')}' based on skills & workload:\n{bullets}"}

    if "break" in q or "task" in q or "plan" in q or "decompos" in q or mode == "plan":
        tasks = proj.get("tasks", [])
        bullets = "\n".join(
            f"• {t['title']} [{t['priority']} | {t['estimated_duration']}] → {t['expected_deliverable']}" for t in tasks
        )
        return {"mode": "plan", "response": f"S.H.I.E.L.D. [PLAN]: '{proj.get('title')}' is split into {len(tasks)} tasks:\n{bullets}\nOpen AI Task Planning to edit them."}

    clarify = orchestrator_agent.run_clarify_mode(proj)
    questions = "\n".join(f"• {cq}" for cq in clarify.get("clarifying_questions", []))
    return {
        "mode": "clarify",
        "response": f"S.H.I.E.L.D. [CLARIFY] readiness {clarify['readiness_score']}%.\n{clarify['resource_feasibility']}\nQuestions:\n{questions}",
    }


@app.post("/api/assistant/chat")
def assistant_chat(payload: AssistantChatSchema, user: dict = Depends(current_user)):
    proj = None
    if payload.project_id:
        proj = get_project_for(payload.project_id, user)
    if not proj:
        mine = visible_projects(user)
        proj = mine[0] if mine else {}

    chats_col.insert_one({"id": f"msg_{uuid.uuid4().hex[:8]}", "user_id": user["id"], "project_id": proj.get("id"),
                          "sender": "user", "mode": payload.mode, "text": payload.prompt})
    fallback_result = _assistant_reply(proj, payload.mode, payload.prompt)
    llm_pref = (user.get("user_settings") or {}).get("llm_provider")
    result = orchestrator_agent.answer_assistant_llm(
        proj,
        payload.prompt,
        mode=fallback_result.get("mode") or payload.mode,
        fallback_text=fallback_result.get("response", ""),
        llm_provider=llm_pref,
    )
    chats_col.insert_one({"id": f"msg_{uuid.uuid4().hex[:8]}", "user_id": user["id"], "project_id": proj.get("id"),
                          "sender": "agent", "mode": result["mode"], "text": result["response"]})
    return result


@app.get("/api/assistant/history")
def assistant_history(
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    query = {"user_id": user["id"]}
    if project_id:
        query["project_id"] = project_id
    items = chats_col.find(query)
    items.sort(key=lambda m: m.get("created_at", ""))
    return [{k: m[k] for k in ("id", "sender", "mode", "text", "created_at", "project_id") if k in m} for m in items[-60:]]


@app.delete("/api/assistant/history")
def clear_assistant_history(
    project_id: Optional[str] = Query(default=None),
    user: dict = Depends(current_user),
):
    query = {"user_id": user["id"]}
    if project_id:
        query["project_id"] = project_id
    return {"removed": chats_col.delete_many(query)}


# ============================================================================
# TESTING & EVALUATION
# ============================================================================
def _save_project_eval_state(proj: dict) -> dict:
    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "evaluation_state": proj.get("evaluation_state", {}),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    return updated or proj


def _find_project_by_run(run_id: str, user: dict) -> tuple[dict, dict]:
    for proj in projects_col.find():
        if not can_access(proj, user):
            continue
        st = proj.get("evaluation_state") or {}
        for r in st.get("runs") or []:
            if r.get("id") == run_id:
                return proj, r
    raise HTTPException(status_code=404, detail=f"Evaluation run '{run_id}' not found.")


def _find_project_by_case(case_id: str, user: dict) -> dict:
    for proj in projects_col.find():
        if not can_access(proj, user):
            continue
        st = evaluation._ensure_project_eval_state(proj)
        if any(c.get("id") == case_id or c.get("code") == case_id for c in st.get("cases") or []):
            return proj
    vis = visible_projects(user)
    if vis:
        return vis[0]
    raise HTTPException(status_code=404, detail=f"Test case '{case_id}' not found.")


@app.get("/api/projects/{project_id}/evaluation")
@app.get("/projects/{project_id}/evaluation")
def get_project_evaluation_endpoint(
    project_id: str,
    min_sample_size: Optional[int] = Query(default=None, ge=1, le=50),
    user: dict = Depends(current_user),
):
    proj = get_project_for(project_id, user)
    st = evaluation._ensure_project_eval_state(proj)
    if min_sample_size is not None:
        st["config"]["min_sample_size"] = min_sample_size
    dash = evaluation.compute_evaluation_dashboard(proj)
    _save_project_eval_state(proj)
    return dash


@app.post("/api/projects/{project_id}/evaluation/run")
@app.post("/projects/{project_id}/evaluation/run")
def run_project_evaluation_endpoint(
    project_id: str,
    payload: Optional[EvaluationRunRequestSchema] = None,
    user: dict = Depends(coordinator_only),
):
    proj = get_project_for(project_id, user)
    case_ids = None
    min_samples = None
    if payload:
        case_ids = payload.caseIds if payload.caseIds is not None else payload.case_ids
        min_samples = payload.min_sample_size
    try:
        dash = evaluation.start_and_execute_evaluation_run(
            proj,
            orchestrator=orchestrator_agent,
            user=user,
            case_ids=case_ids,
            min_sample_size=min_samples,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    _save_project_eval_state(proj)
    dash["runId"] = dash["run"]["id"]
    return dash


@app.get("/api/evaluation/runs/{run_id}")
@app.get("/evaluation/runs/{run_id}")
def get_evaluation_run_endpoint(
    run_id: str,
    stream: bool = Query(default=False),
    token: Optional[str] = Query(default=None),
    request: Request = None,
    credentials: HTTPAuthorizationCredentials = Security(security),
):
    import json

    raw_token = (credentials.credentials if credentials else None) or token
    if raw_token:
        payload = decode_access_token(raw_token)
        user = users_col.find_one({"id": payload.get("sub")})
    elif DEV_MODE:
        user = users_col.find_one({"email": "pearlyn@shield.edu"}) or (users_col.find() or [None])[0]
    else:
        user = None
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")

    proj, run_doc = _find_project_by_run(run_id, user)
    accept_hdr = (request.headers.get("accept") or "") if request else ""
    if stream or "text/event-stream" in accept_hdr:
        def _stream_gen():
            for res in run_doc.get("results") or []:
                yield f"event: case_result\ndata: {json.dumps(res, default=str)}\n\n"
            yield f"event: run_complete\ndata: {json.dumps(run_doc, default=str)}\n\n"

        return StreamingResponse(
            _stream_gen(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
        )

    dash = evaluation.compute_evaluation_dashboard(proj)
    return {
        "runId": run_doc["id"],
        "status": run_doc["status"],
        "run": run_doc,
        "results": run_doc.get("results", []),
        "evaluation": dash,
    }


@app.post("/api/evaluation/runs/{run_id}/cancel")
@app.post("/evaluation/runs/{run_id}/cancel")
def cancel_evaluation_run_endpoint(run_id: str, user: dict = Depends(coordinator_only)):
    proj, _ = _find_project_by_run(run_id, user)
    dash = evaluation.cancel_evaluation_run(proj, run_id, user)
    _save_project_eval_state(proj)
    return dash


@app.post("/api/evaluation/metrics/{metric_key}/record")
@app.post("/evaluation/metrics/{metric_key}/record")
def record_evaluation_metric_endpoint(
    metric_key: str,
    payload: MetricRecordSchema,
    user: dict = Depends(coordinator_only),
):
    pid = payload.project_id
    if not pid:
        vis = visible_projects(user)
        if not vis:
            raise HTTPException(status_code=400, detail="No active project found.")
        pid = vis[0]["id"]
    proj = get_project_for(pid, user)
    try:
        dash = evaluation.record_metric_result(
            proj,
            metric_key,
            payload.model_dump(exclude_none=True),
            user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    _save_project_eval_state(proj)
    return dash


@app.post("/api/evaluation/cases")
@app.post("/evaluation/cases")
def create_evaluation_case_endpoint(
    payload: TestCaseCreateSchema,
    user: dict = Depends(coordinator_only),
):
    pid = payload.project_id
    if not pid:
        vis = visible_projects(user)
        if not vis:
            raise HTTPException(status_code=400, detail="No active project found.")
        pid = vis[0]["id"]
    proj = get_project_for(pid, user)
    try:
        dash = evaluation.add_evaluation_test_case(
            proj,
            payload.model_dump(exclude_none=True),
            user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    _save_project_eval_state(proj)
    return dash


@app.patch("/api/evaluation/cases/{case_id}")
@app.patch("/evaluation/cases/{case_id}")
def update_evaluation_case_endpoint(
    case_id: str,
    payload: TestCaseUpdateSchema,
    user: dict = Depends(coordinator_only),
):
    proj = _find_project_by_case(case_id, user)
    try:
        dash = evaluation.update_evaluation_test_case(
            proj,
            case_id,
            payload.model_dump(exclude_none=True),
            user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    _save_project_eval_state(proj)
    return dash


@app.delete("/api/evaluation/cases/{case_id}")
@app.delete("/evaluation/cases/{case_id}")
def delete_evaluation_case_endpoint(
    case_id: str,
    user: dict = Depends(coordinator_only),
):
    proj = _find_project_by_case(case_id, user)
    try:
        dash = evaluation.delete_evaluation_test_case(proj, case_id, user)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    _save_project_eval_state(proj)
    return dash


@app.patch("/api/projects/{project_id}/evaluation/config")
@app.patch("/projects/{project_id}/evaluation/config")
def update_evaluation_config_endpoint(
    project_id: str,
    payload: EvaluationConfigPatchSchema,
    user: dict = Depends(coordinator_only),
):
    proj = get_project_for(project_id, user)
    st = evaluation._ensure_project_eval_state(proj)
    if payload.min_sample_size is not None:
        st["config"]["min_sample_size"] = payload.min_sample_size
    if payload.targets:
        for k, v in payload.targets.items():
            st["config"]["targets"][k] = float(v)
    dash = evaluation.compute_evaluation_dashboard(proj)
    _save_project_eval_state(proj)
    return dash


@app.get("/api/projects/{project_id}/evaluation/export")
@app.get("/projects/{project_id}/evaluation/export")
def export_project_evaluation_endpoint(
    project_id: str,
    format: str = Query(default="csv"),
    user: dict = Depends(current_user),
):
    proj = get_project_for(project_id, user)
    content_bytes, media_type, filename = evaluation.export_evaluation_report(proj, fmt=format)
    return Response(
        content=content_bytes,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/evaluation/latest")
def get_latest_evaluation(user: dict = Depends(current_user)):
    evals = db_collections["evaluations"].find()
    evals.sort(key=lambda e: e.get("timestamp", ""))
    if not evals:
        return {"executed": False, "message": "No test run yet. Run the evaluation to measure real results."}
    return {k: v for k, v in evals[-1].items() if k != "_id"}


@app.post("/api/evaluation/run")
def run_live_evaluation_suite(user: dict = Depends(coordinator_only)):
    report = run_evaluation_suite(orchestrator_agent, db_collections)
    return {k: v for k, v in report.items() if k != "_id"}


# ============================================================================
# PROFILE & SETTINGS ENDPOINTS (/me, /projects/:id/settings, /me/password, /auth/logout)
# ============================================================================
_PASSWORD_RATE_LIMIT: dict[str, list[float]] = {}
_REVOKED_TOKENS: set[str] = set()


def _append_user_audit(user_id: str, who: str, action: str, before: dict, after: dict) -> dict:
    entry = {
        "id": f"aud_usr_{uuid.uuid4().hex[:8]}",
        "who": who,
        "user_id": user_id,
        "action": action,
        "when": datetime.now(timezone.utc).isoformat(),
        "before": before,
        "after": after,
    }
    u = users_col.find_one({"id": user_id}) or {}
    log = list(u.get("audit_log") or [])
    log.append(entry)
    users_col.update_one({"id": user_id}, {"audit_log": log[-50:]})
    return entry


@app.get("/api/me")
@app.get("/me")
def get_me_profile_and_settings(user: dict = Depends(current_user)):
    pub = public_user(user)
    vis = visible_projects(user)
    user_project = vis[0] if vis else None
    proj_settings = workflow.get_project_settings(user_project) if user_project else {
        "project_id": None,
        "mode": None,
        "allocation_mode": None,
        "workload_threshold": 85,
        "dependency_checks": True,
        "enable_dependency_checks": True,
        "require_approval": True,
    }
    pub["project_settings"] = proj_settings
    pub["can_edit_allocation_rules"] = "coordinator" in (user.get("role") or "").lower()
    return pub


@app.patch("/api/me")
@app.patch("/me")
def patch_me_profile(payload: MeProfilePatchSchema, user: dict = Depends(current_user)):
    before = {
        "name": user.get("name"),
        "department": user.get("department") or "Dept. of CSE (AI & ML)",
        "avatar_url": user.get("avatar", ""),
    }
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.department is not None:
        updates["department"] = payload.department.strip()
    if payload.role is not None and payload.role.strip():
        updates["role"] = payload.role.strip()
    if payload.avatar_url is not None:
        updates["avatar"] = payload.avatar_url.strip()

    updated = users_col.update_one({"id": user["id"]}, updates) if updates else user

    u_email = (user.get("email") or "").strip().lower()
    u_disp = (user.get("display_email") or "").strip().lower()
    valid_user_emails = {e for e in (u_email, u_disp) if e}

    if "name" in updates or "role" in updates:
        for proj in projects_col.find():
            changed = False
            for m in proj.get("team_members", []):
                m_email = (m.get("email") or "").strip().lower()
                is_me = (
                    (bool(m_email) and m_email in valid_user_emails)
                    or (m.get("id") == "mem_pearlyn" and user.get("id") == "usr_pearlyn")
                    or (bool(m.get("user_id")) and m.get("user_id") == user.get("id"))
                )
                if is_me:
                    if "name" in updates:
                        m["name"] = updates["name"]
                    if "role" in updates:
                        m["role"] = updates["role"]
                    changed = True
            if changed:
                for t in proj.get("tasks", []):
                    for m in proj["team_members"]:
                        if t.get("assigned_member_id") == m["id"]:
                            t["assigned_member_name"] = m["name"]
                        if t.get("suggested_member_id") == m["id"]:
                            t["suggested_member_name"] = m["name"]
                projects_col.update_one(
                    {"id": proj["id"]},
                    {"team_members": proj["team_members"], "tasks": proj["tasks"]},
                )

    after = {
        "name": (updated or user).get("name"),
        "department": (updated or user).get("department") or "Dept. of CSE (AI & ML)",
        "avatar_url": (updated or user).get("avatar", ""),
    }
    audit = _append_user_audit(user["id"], after["name"], "update_profile", before, after)
    pub = public_user(updated or user)
    pub["latest_audit"] = audit
    return pub


@app.post("/api/me/email/change")
@app.post("/me/email/change")
def request_email_change(payload: EmailChangeRequestSchema, user: dict = Depends(current_user)):
    new_email = payload.new_email.lower().strip()
    current_disp = (user.get("display_email") or user.get("email") or "").lower().strip()
    if new_email == current_disp:
        return {
            "status": "unchanged",
            "message": "This is already your active email address.",
            "user": public_user(user),
        }
    for existing in users_col.find():
        if existing.get("id") != user["id"] and (
            (existing.get("email") or "").lower().strip() == new_email
            or (existing.get("display_email") or "").lower().strip() == new_email
        ):
            raise HTTPException(status_code=400, detail="Another account already uses this email address.")

    verify_token = f"{random.randint(100000, 999999)}"
    before = {"display_email": current_disp, "email_verified": user.get("email_verified", True)}
    updated = users_col.update_one(
        {"id": user["id"]},
        {
            "pending_email": new_email,
            "email_verify_code": verify_token,
            "email_verified": False,
        },
    )
    after = {"display_email": current_disp, "pending_email": new_email, "email_verified": False}
    _append_user_audit(user["id"], user.get("name", "User"), "request_email_change", before, after)
    return {
        "status": "verification_sent",
        "message": f"Verification link sent to {new_email}. Confirm to activate your new email.",
        "pending_email": new_email,
        "verification_code": verify_token if DEV_MODE else None,
        "user": public_user(updated or user),
    }


@app.post("/api/me/email/verify")
@app.post("/me/email/verify")
def verify_email_change(user: dict = Depends(current_user)):
    pending = user.get("pending_email")
    if not pending:
        return {"status": "verified", "user": public_user(user)}
    before = {"display_email": user.get("display_email"), "pending_email": pending}
    updated = users_col.update_one(
        {"id": user["id"]},
        {
            "display_email": pending,
            "pending_email": None,
            "email_verify_code": None,
            "email_verified": True,
        },
    )
    after = {"display_email": pending, "pending_email": None, "email_verified": True}
    _append_user_audit(user["id"], user.get("name", "User"), "verify_email_change", before, after)
    return {
        "status": "verified",
        "message": f"Email verified and updated to {pending}.",
        "user": public_user(updated or user),
    }


@app.patch("/api/me/settings")
@app.patch("/me/settings")
def patch_me_settings(payload: UserSettingsPatchSchema, user: dict = Depends(current_user)):
    current_pub = public_user(user)
    before_settings = dict(current_pub["settings"])
    patch_data = payload.model_dump(exclude_none=True)
    merged_settings = {**before_settings, **patch_data}

    prefs = {**default_preferences(), **(user.get("preferences") or {}), **merged_settings}
    theme = merged_settings.get("theme") or user.get("theme") or "Red & Black"
    merged_settings["theme"] = theme

    updated = users_col.update_one(
        {"id": user["id"]},
        {
            "user_settings": merged_settings,
            "preferences": prefs,
            "theme": theme,
        },
    )
    audit = _append_user_audit(
        user["id"],
        user.get("name", "Pearlyn Princy"),
        "update_user_settings",
        before_settings,
        merged_settings,
    )
    pub = public_user(updated or user)
    pub["latest_audit"] = audit
    return pub


@app.get("/api/projects/{project_id}/settings")
@app.get("/projects/{project_id}/settings")
def get_project_allocation_settings(project_id: str, user: dict = Depends(current_user)):
    proj = get_project_for(project_id, user)
    cfg = workflow.get_project_settings(proj)
    cfg["can_edit"] = "coordinator" in (user.get("role") or "").lower()
    return cfg


@app.patch("/api/projects/{project_id}/settings")
@app.patch("/projects/{project_id}/settings")
def patch_project_allocation_settings(
    project_id: str,
    payload: ProjectSettingsPatchSchema,
    user: dict = Depends(coordinator_only),
):
    proj = get_project_for(project_id, user)
    try:
        result = workflow.update_project_settings(
            proj,
            payload.model_dump(exclude_none=True),
            user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    updated = projects_col.update_one(
        {"id": proj["id"]},
        {
            "allocation_mode": proj["allocation_mode"],
            "workload_threshold": proj["workload_threshold"],
            "dependency_checks": proj["dependency_checks"],
            "enable_dependency_checks": proj["enable_dependency_checks"],
            "require_approval": True,
            "tasks": proj.get("tasks", []),
            "assignments": proj.get("assignments", []),
            "audit_log": proj.get("audit_log", []),
            "delegation_audit_log": proj.get("delegation_audit_log", []),
        },
    )
    result["can_edit"] = True
    result["project"] = enrich(updated or proj)
    return result


@app.post("/api/me/password")
@app.post("/me/password")
def change_my_password_endpoint(payload: ChangePasswordSchema, user: dict = Depends(current_user)):
    uid = user["id"]
    now_ts = time.time()
    recent_attempts = [t for t in _PASSWORD_RATE_LIMIT.get(uid, []) if now_ts - t < 300]
    if len(recent_attempts) >= 5:
        raise HTTPException(
            status_code=429,
            detail="Too many failed password attempts. Please wait 5 minutes before trying again.",
        )

    if not verify_password(payload.current_password, user.get("password_hash", "")):
        recent_attempts.append(now_ts)
        _PASSWORD_RATE_LIMIT[uid] = recent_attempts
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    if verify_password(payload.new_password, user.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="New password must be different from your current password.")

    _PASSWORD_RATE_LIMIT.pop(uid, None)
    new_session_ver = int(user.get("session_version") or 1) + 1
    updated = users_col.update_one(
        {"id": uid},
        {
            "password_hash": hash_password(payload.new_password),
            "session_version": new_session_ver,
            "password_changed_at": datetime.now(timezone.utc).isoformat(),
        },
    )
    _append_user_audit(
        uid,
        user.get("name", "Pearlyn Princy"),
        "change_password_and_revoke_sessions",
        {"session_version": new_session_ver - 1},
        {"session_version": new_session_ver, "other_sessions_revoked": True},
    )
    fresh_token = create_access_token(updated or user, remember=True)
    return {
        "status": "ok",
        "message": "Password changed successfully. All other active sessions have been signed out.",
        "other_sessions_signed_out": True,
        "token": fresh_token,
    }


@app.post("/api/auth/logout")
@app.post("/auth/logout")
def logout_session_endpoint(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
):
    if credentials and credentials.credentials:
        _REVOKED_TOKENS.add(credentials.credentials)
    return {
        "status": "logged_out",
        "message": "Session cleared and signed out.",
    }


# ============================================================================
# STATIC FRONTEND SERVING (So http://127.0.0.1:8010 also opens the full web UI)
# ============================================================================
_FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
_FRONTEND_ASSETS = os.path.join(_FRONTEND_DIST, "assets")
if os.path.isdir(_FRONTEND_ASSETS):
    app.mount("/assets", StaticFiles(directory=_FRONTEND_ASSETS), name="assets")


@app.get("/")
def serve_frontend_root():
    index_file = os.path.join(_FRONTEND_DIST, "index.html")
    if os.path.isfile(index_file):
        return FileResponse(index_file)
    return {"status": "ok", "message": "S.H.I.E.L.D. API is running. Build frontend or open Vite on port 5173."}


def _is_port_in_use(port: int, host: str = "127.0.0.1") -> bool:
    import socket
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.6)
        return sock.connect_ex((host, port)) == 0


def _is_shield_running_on(port: int) -> bool:
    import json
    import urllib.request
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1.5) as resp:
            if resp.status == 200:
                payload = json.loads(resp.read().decode("utf-8"))
                return payload.get("service") == "shield-agent-backend" or payload.get("status") == "ok"
    except Exception:
        pass
    return False


def _find_free_port(start_port: int, max_attempts: int = 20) -> int:
    for candidate in range(start_port + 1, start_port + max_attempts + 1):
        if not _is_port_in_use(candidate):
            return candidate
    raise RuntimeError(f"No free port available near {start_port}.")


if __name__ == "__main__":
    import sys
    import uvicorn

    port = int(os.getenv("PORT", "8010"))
    if _is_port_in_use(port):
        if _is_shield_running_on(port):
            print(f"[SHIELD] Backend is already running on http://127.0.0.1:{port} — reusing existing server.")
            sys.exit(0)
        auto_port = os.getenv("SHIELD_AUTO_PORT", "true").lower() == "true"
        if auto_port:
            fallback_port = _find_free_port(port)
            print(f"[SHIELD] Port {port} is occupied by another process; starting backend on port {fallback_port} instead.")
            port = fallback_port
        else:
            print(f"[SHIELD] Port {port} is already in use by another process. Set PORT=<free_port> and retry.")
            sys.exit(1)

    uvicorn.run(app, host="0.0.0.0", port=port, reload=False)
