from datetime import datetime
from typing import Any, Dict, List, Optional, Literal
from pydantic import BaseModel, Field, field_validator

ROLES = ("Project Coordinator", "Team Member")
WEEK_DAYS = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
PROFICIENCY_LEVELS = ("Beginner", "Intermediate", "Advanced")
OVERLOAD_THRESHOLD = 85


def normalize_deadline_date(value: str) -> str:
    """Accepts dd-mm-yy, dd-mm-yyyy, dd/mm/yy, dd/mm/yyyy, or yyyy-mm-dd and normalizes to YYYY-MM-DD."""
    raw = str(value or "").strip()
    if not raw:
        raise ValueError("Project deadline is required in dd-mm-yy format (e.g. 25-12-26).")
    for fmt in ("%d-%m-%y", "%d-%m-%Y", "%Y-%m-%d", "%d/%m/%y", "%d/%m/%Y"):
        try:
            dt = datetime.strptime(raw[:10] if fmt == "%Y-%m-%d" else raw, fmt)
            return dt.strftime("%Y-%m-%d")
        except ValueError:
            continue
    raise ValueError("Please enter a valid deadline in dd-mm-yy format (e.g. 25-12-26).")


def default_week() -> Dict[str, str]:
    return {d: ("Free" if d in WEEK_DAYS[:5] else "-") for d in WEEK_DAYS}


class UserSignupSchema(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    usn: Optional[str] = Field(default="", max_length=40)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["Project Coordinator", "Team Member"] = "Project Coordinator"

    @field_validator("email")
    @classmethod
    def valid_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1] or " " in v:
            raise ValueError("Please enter a valid email address.")
        return v

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Full name is required.")
        return v


class UserLoginSchema(BaseModel):
    email: str
    password: str
    role: Optional[Literal["Project Coordinator", "Team Member"]] = None
    remember: bool = True


class ForgotPasswordSchema(BaseModel):
    email: str


class ResetPasswordSchema(BaseModel):
    email: str
    code: str
    new_password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordSchema(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)


class AvatarSchema(BaseModel):
    image: str = Field(..., min_length=30)


class ProfileUpdateSchema(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    department: Optional[str] = Field(default=None, max_length=120)
    usn: Optional[str] = Field(default=None, max_length=40)
    role: Optional[Literal["Project Coordinator", "Team Member"]] = None
    preferences: Optional[dict] = None


class MeProfilePatchSchema(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    department: Optional[str] = Field(default=None, min_length=2, max_length=120)
    usn: Optional[str] = Field(default=None, max_length=40)
    role: Optional[str] = Field(default=None, max_length=50)
    avatar_url: Optional[str] = None


class EmailChangeRequestSchema(BaseModel):
    email: str = Field(..., min_length=5, max_length=120)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1] or " " in v or v.startswith("@"):
            raise ValueError("Please enter a valid email address (e.g. pearlyn@college.edu).")
        return v


ALLOWED_LLM_PROVIDERS = ("Default", "Gemini 2.5 Flash", "Gemini 2.5 Pro", "Local Rule Engine")
ALLOWED_THEMES = ("Red & Black", "Dark Grey")
ALLOWED_ALLOCATION_MODES = ("Balanced", "Skill-Based", "Load-Based")


class UserSettingsPatchSchema(BaseModel):
    notify_delayed: Optional[bool] = None
    notify_blocked: Optional[bool] = None
    notify_overload: Optional[bool] = None
    notify_weekly: Optional[bool] = None
    ai_clarify: Optional[bool] = None
    ai_show_reasoning: Optional[bool] = None
    ai_auto_suggest: Optional[bool] = None
    llm_provider: Optional[Literal["Default", "Gemini 2.5 Flash", "Gemini 2.5 Pro", "Local Rule Engine"]] = None
    theme: Optional[Literal["Red & Black", "Dark Grey"]] = None


class ProjectSettingsPatchSchema(BaseModel):
    allocation_mode: Optional[Literal["Balanced", "Skill-Based", "Load-Based"]] = None
    mode: Optional[Literal["Balanced", "Skill-Based", "Load-Based"]] = None
    workload_threshold: Optional[int] = Field(default=None, ge=50, le=100)
    dependency_checks: Optional[bool] = None
    enable_dependency_checks: Optional[bool] = None
    require_approval: Optional[bool] = None
    require_coordinator_approval: Optional[bool] = None


class TeamMemberSchema(BaseModel):
    id: Optional[str] = None
    name: str = Field(..., min_length=1, max_length=80)
    role: str = Field(default="Specialist", max_length=80)
    skills: List[str] = Field(default_factory=list)
    skill_proficiencies: Dict[str, str] = Field(default_factory=dict)
    availability: str = Field(default="Available", max_length=60)
    availability_percent: int = Field(default=80, ge=0, le=100)
    current_workload: int = Field(default=40, ge=0, le=100)
    current_tasks: List[str] = Field(default_factory=list)
    weekly_capacity_hours: float = Field(default=10.0, ge=1.0, le=80.0)
    assigned_hours: Optional[float] = None
    max_tasks: int = Field(default=4, ge=1, le=20)
    email: Optional[str] = ""
    away_note: Optional[str] = ""
    weekly_availability: Dict[str, str] = Field(default_factory=default_week)

    @field_validator("availability")
    @classmethod
    def valid_availability(cls, v: str) -> str:
        val = (v or "Available").strip()
        if val in ("Available", "Busy", "Unavailable", "Overloaded", "Partly Unavailable", "Away"):
            return val
        return "Available"

    @field_validator("skill_proficiencies")
    @classmethod
    def valid_proficiencies(cls, v: Dict[str, str]) -> Dict[str, str]:
        if not isinstance(v, dict):
            return {}
        out = {}
        for sk, lvl in v.items():
            if sk and lvl in PROFICIENCY_LEVELS:
                out[str(sk).strip()] = lvl
            elif sk:
                out[str(sk).strip()] = "Intermediate"
        return out

    @field_validator("weekly_availability")
    @classmethod
    def valid_week(cls, v: Dict[str, str]) -> Dict[str, str]:
        out = default_week()
        if isinstance(v, dict):
            for day, state in v.items():
                if day in WEEK_DAYS and state in ("Free", "Part", "Off", "-"):
                    out[day] = state
        return out


class EquipmentItemSchema(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    status: str = Field(default="Available", max_length=60)


class ResourceInformationSchema(BaseModel):
    software_tools: List[str] = Field(default_factory=list)
    hardware_components: List[str] = Field(default_factory=list)
    equipment: List[EquipmentItemSchema] = Field(default_factory=list)
    equipment_availability: str = "Available"
    budget_constraints: Optional[str] = ""
    constraints_notes: Optional[str] = ""


class TaskDependencySchema(BaseModel):
    task_id: str
    depends_on_task_id: str


class AddDependencySchema(BaseModel):
    dependsOnId: Optional[str] = None
    depends_on_id: Optional[str] = None
    depends_on_task_id: Optional[str] = None


class TaskItemSchema(BaseModel):
    id: Optional[str] = None
    project_id: Optional[str] = None
    title: str = Field(..., min_length=2)
    description: str = Field(default="")
    priority: Literal["High", "Medium", "Low", "Critical"] = "Medium"
    estimated_duration: str = Field(default="3 Days")
    estimated_days: int = Field(default=3, ge=1, le=90)
    duration_days: int = Field(default=3, ge=1, le=90)
    dependencies: List[str] = Field(default_factory=list)
    dependency_ids: List[str] = Field(default_factory=list)
    expected_deliverable: str = Field(default="Verified Deliverable")
    deliverable: str = Field(default="Verified Deliverable")
    required_skills: List[str] = Field(default_factory=list)
    category: str = Field(default="General")
    status: Literal["Pending", "In Progress", "Completed", "Delayed", "Blocked"] = "Pending"
    progress_pct: int = Field(default=0, ge=0, le=100)
    blocked_reason: Optional[str] = ""
    actual_start: Optional[str] = None
    actual_end: Optional[str] = None
    due_date: Optional[str] = None
    due_display: Optional[str] = None
    comments: List[dict] = Field(default_factory=list)
    activity_history: List[dict] = Field(default_factory=list)
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    suggested_member_id: Optional[str] = None
    suggested_member_name: Optional[str] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    assignment_reasons: List[str] = Field(default_factory=list)
    delegation_decision: Literal["Pending", "Accepted", "Changed", "Rejected", "Reviewing", "Conflict"] = "Pending"
    delegation_status: Literal["pending", "reviewing", "accepted", "conflict", "rejected"] = "pending"
    fit_label: str = "Strong fit"
    alternatives: List[dict] = Field(default_factory=list)
    rule_results: dict = Field(default_factory=dict)
    skill_matches: List[dict] = Field(default_factory=list)
    current_workload_pct: int = 45
    after_workload_pct: int = 58
    availability_line: str = "Available Mon–Fri during the required period"
    deadline_display: str = "17 Nov"
    candidate_failures: List[dict] = Field(default_factory=list)
    rejected_member_ids: List[str] = Field(default_factory=list)
    source: Literal["ai", "manual", "override"] = "ai"
    override_reason: Optional[str] = None
    decided_by: Optional[str] = None
    decided_at: Optional[str] = None
    approved: bool = False
    start_day: int = 0
    end_day: int = 3
    slack: int = 0
    is_critical: bool = False


class CreateProjectSchema(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5)
    project_type: Literal["Software", "Hardware", "Hybrid", "Research / Other"]
    deadline: str = Field(..., min_length=4)
    estimated_duration: str = Field(default="4 Weeks")
    team_size: int = Field(default=4, ge=1, le=50)
    team_availability_days: List[str] = Field(default_factory=lambda: ["Mon", "Tue", "Wed", "Thu", "Fri"])
    general_notes: Optional[str] = ""
    allocation_mode: Literal["Balanced", "Skill-Based", "Load-Based"]
    enable_dependency_checks: bool = True
    require_approval: bool = True
    team_members: List[TeamMemberSchema] = Field(default_factory=list)
    resources: ResourceInformationSchema = Field(default_factory=ResourceInformationSchema)

    @field_validator("title", "description")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty or whitespace.")
        return v.strip()

    @field_validator("deadline")
    @classmethod
    def valid_deadline(cls, v: str) -> str:
        return normalize_deadline_date(v)


class UpdateTaskSchema(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[Literal["High", "Medium", "Low", "Critical"]] = None
    estimated_duration: Optional[str] = None
    estimated_days: Optional[int] = None
    duration_days: Optional[int] = None
    dependencies: Optional[List[str]] = None
    dependency_ids: Optional[List[str]] = None
    expected_deliverable: Optional[str] = None
    deliverable: Optional[str] = None
    required_skills: Optional[List[str]] = None
    status: Optional[Literal["Pending", "In Progress", "Completed", "Delayed", "Blocked"]] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    delegation_decision: Optional[Literal["Pending", "Accepted", "Changed", "Rejected", "Reviewing", "Conflict"]] = None
    delegation_status: Optional[Literal["pending", "reviewing", "accepted", "conflict", "rejected"]] = None
    assignment_reasons: Optional[List[str]] = None
    override_reason: Optional[str] = None
    approved: Optional[bool] = None
    due_date: Optional[str] = None
    due_display: Optional[str] = None
    progress_pct: Optional[int] = Field(default=None, ge=0, le=100)
    blocked_reason: Optional[str] = None
    actual_start: Optional[str] = None
    actual_end: Optional[str] = None


class TaskStatusPatchSchema(BaseModel):
    status: Optional[str] = None
    reason: Optional[str] = None
    blocked_reason: Optional[str] = None
    progress_pct: Optional[int] = Field(default=None, ge=0, le=100)
    comment: Optional[str] = None


class IssueApproveSchema(BaseModel):
    action_type: Optional[str] = None
    recommended_action: Optional[str] = None
    candidate_member_id: Optional[str] = None
    new_deadline: Optional[str] = None
    task_id: Optional[str] = None
    note: Optional[str] = ""


class IssueDismissSchema(BaseModel):
    reason: Optional[str] = ""


class ProjectAssistantQuerySchema(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    mode: Optional[str] = "monitor"


class DelegationRejectSchema(BaseModel):
    reason: Optional[str] = ""


class DelegationReassignSchema(BaseModel):
    memberId: Optional[str] = None
    member_id: Optional[str] = None
    overrideReason: Optional[str] = ""
    override_reason: Optional[str] = ""


class DelegationValidateSchema(BaseModel):
    memberId: Optional[str] = None
    member_id: Optional[str] = None


class AssistantChatSchema(BaseModel):
    project_id: Optional[str] = None
    mode: Literal["clarify", "plan", "delegate", "monitor"] = "clarify"
    prompt: str = Field(..., min_length=1, max_length=2000)


class NotificationReadSchema(BaseModel):
    ids: List[str] = Field(default_factory=list)
    all: bool = False


class EvaluationRunRequestSchema(BaseModel):
    caseIds: Optional[List[str]] = None
    case_ids: Optional[List[str]] = None
    min_sample_size: Optional[int] = Field(default=None, ge=1, le=50)


class MetricRecordSchema(BaseModel):
    project_id: Optional[str] = "proj_isums"
    method: Optional[Literal["auto", "manual"]] = "auto"
    value: Optional[str] = None
    sample_size: Optional[int] = Field(default=None, ge=1)
    run_id: Optional[str] = None
    tasks_attempted: Optional[int] = Field(default=None, ge=1)
    tasks_completed: Optional[int] = Field(default=None, ge=0)
    satisfaction_score: Optional[float] = Field(default=None, ge=1.0, le=5.0)
    participant_count: Optional[int] = Field(default=None, ge=1)
    notes: Optional[str] = ""
    target: Optional[float] = None


class TestCaseCreateSchema(BaseModel):
    project_id: Optional[str] = "proj_isums"
    scenario: str = Field(..., min_length=2, max_length=300)
    expected: str = Field(..., min_length=2, max_length=300)
    metric: str = Field(default="input_validation")
    fixture: Optional[Any] = Field(default_factory=dict)
    assertion: str = Field(default="assert_custom_fixture")


class TestCaseUpdateSchema(BaseModel):
    scenario: Optional[str] = Field(default=None, min_length=2, max_length=300)
    expected: Optional[str] = Field(default=None, min_length=2, max_length=300)
    metric: Optional[str] = None
    fixture: Optional[Any] = None
    assertion: Optional[str] = None


class EvaluationConfigPatchSchema(BaseModel):
    min_sample_size: Optional[int] = Field(default=None, ge=1, le=50)
    targets: Optional[dict] = None

