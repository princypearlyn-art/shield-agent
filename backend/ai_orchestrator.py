import os
import json
import re
import uuid
import time
import urllib.request
import urllib.error
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from dotenv import load_dotenv

load_dotenv()


def _parse_deadline_date(deadline_str: str):
    raw = str(deadline_str or "").strip()
    if not raw:
        return None
    for fmt in ("%d-%m-%y", "%d-%m-%Y", "%Y-%m-%d", "%d/%m/%y", "%d/%m/%Y"):
        try:
            return datetime.strptime(raw[:10] if fmt == "%Y-%m-%d" else raw, fmt)
        except ValueError:
            continue
    return None


def _short_description(text: str, max_words: int = 12) -> str:
    """Keep task descriptions concise: strip appended notes, keep first sentence, and cap words."""
    if not text:
        return ""
    s = str(text).split(" | ")[0]
    s = re.sub(r"\s*\((Scheduled around|Accounts for)[^)]*\)", "", s, flags=re.IGNORECASE)
    s = s.split(". ")[0].strip().rstrip(".")
    words = [w for w in s.split() if w]
    return " ".join(words[:max_words]) + "…" if len(words) > max_words else s


DEFAULT_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
GEMINI_FALLBACK_MODELS = (
    DEFAULT_GEMINI_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-lite-latest",
)
LLM_PROVIDER_MODEL_MAP = {
    "Default": DEFAULT_GEMINI_MODEL,
    "Gemini 2.5 Flash": "gemini-3.5-flash-lite",
    "Gemini 2.5 Pro": "gemini-3.1-pro-preview",
    "Local Rule Engine": None,
}

# ============================================================================
# PROMPT TEMPLATES FOR THE SINGLE ORCHESTRATOR AGENT (4 ROLE-MODES)
# ============================================================================
PROMPT_TEMPLATES = {
    "clarify": """You are S.H.I.E.L.D., a single intelligent Project Orchestrator Agent operating in ROLE-MODE 1: CLARIFY.
Analyze the submitted project, team skills, availability, and hardware/software/UIUX resources.
Project Title: {title}
Project Type: {project_type}
Description & Goals: {description}
Deadline: {deadline}
Team Members: {team_summary}
Resources: {resource_summary}

Return ONLY valid JSON with:
{{
  "is_ready": true,
  "readiness_score": 92,
  "missing_inputs": [],
  "clarifying_questions": ["question 1", "question 2"],
  "resource_feasibility": "Assessment of software tools, hardware components, and equipment availability",
  "summary": "Concise orchestrator assessment"
}}""",

    "plan": """You are S.H.I.E.L.D., a single intelligent Project Orchestrator Agent operating in ROLE-MODE 2: PLAN.
Break this {project_type} project into 6 to 8 structured, actionable tasks (including UI/UX, domain engineering, integration, and validation).
IMPORTANT: Priority belongs to individual tasks ("High", "Medium", "Low"), NOT the overall project.
Keep each "description" to ONE short sentence (max 12 words). Keep task titles short (2-4 words).

Project Title: {title}
Project Type: {project_type}
Description: {description}
Deadline: {deadline}
Resources: {resource_summary}

Return ONLY a JSON array of task objects matching this exact schema:
[
  {{
    "title": "UI Design",
    "description": "Design the application interface and interactive user flows",
    "priority": "High",
    "estimated_duration": "3 Days",
    "estimated_days": 3,
    "dependencies": ["Requirement Analysis"],
    "expected_deliverable": "Figma Prototype",
    "required_skills": ["UI/UX", "Design", "Figma"],
    "category": "UI/UX Design"
  }}
]""",

    "delegate": """You are S.H.I.E.L.D., a single intelligent Project Orchestrator Agent operating in ROLE-MODE 3: DELEGATE.
Combine AI reasoning with explicit hybrid delegation rules (Skill Match, Existing Workload, Availability, Task Priority, Deadline) to suggest the best team member for each task.

Tasks:
{tasks_json}

Team Members:
{team_json}

Return ONLY a JSON array where each element has:
[
  {{
    "task_id": "t_1",
    "suggested_member_id": "m_1",
    "suggested_member_name": "Pearlyn",
    "assignment_reasons": [
      "Has UI/UX and Figma skills.",
      "Currently has a manageable workload.",
      "Available during the required period.",
      "Suitable for the task requirements."
    ]
  }}
]""",

    "monitor": """You are S.H.I.E.L.D., a single intelligent Project Orchestrator Agent operating in ROLE-MODE 4: MONITOR.
Inspect task statuses, dependencies, member workloads, and availability to detect:
1. Delayed tasks
2. Blocked tasks
3. Overloaded team members
4. Unavailable members
5. Tasks affected by dependencies

Project Tasks:
{tasks_json}

Team Members:
{team_json}

Return ONLY valid JSON:
{{
  "overall_health": "On Track | At Risk | Critical",
  "progress_percent": 78,
  "issues_detected": [
    {{
      "category": "Delayed Task | Blocked Task | Overloaded Member | Unavailable Member | Dependency Conflict",
      "task_id": "t_id",
      "task_title": "Testing",
      "current_assignee": "Mike",
      "suggested_assignee": "Sarah",
      "suggested_member_id": "m_2",
      "severity": "High",
      "explanation": "Why this conflict occurred and why the alternative member or schedule adjustment is recommended.",
      "recommended_action": "Reassign to Sarah (60% workload, Available) and extend schedule by 2 days."
    }}
  ],
  "summary": "Executive progress summary"
}}"""
}


class ShieldOrchestratorAgent:
    """
    Single Orchestrator Agent with four role-modes:
      1. CLARIFY  - Validates project inputs, team skills, and HW/SW resources
      2. PLAN     - Decomposes project goal into tasks with Priority, Duration, Dependencies, Expected Deliverable
      3. DELEGATE - Hybrid task allocation combining AI reasoning + explicit rules with bulleted explanations
      4. MONITOR  - Detects delayed/blocked tasks, overloaded/unavailable members, dependency cascades & proposes reassignments
    """

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        raw_flag = os.getenv("SHIELD_USE_GEMINI", "").strip().lower()
        # Auto-enable Gemini whenever GEMINI_API_KEY is configured, unless explicitly disabled
        self.use_llm = bool(self.api_key) and raw_flag != "false"
        self.model_name = DEFAULT_GEMINI_MODEL
        self.model = self.model_name if self.use_llm else None
        self._delegation_cache: Dict[str, Dict[str, Any]] = {}
        self._last_llm_call_ts: float = 0.0
        self._last_error: Optional[str] = None
        if self.use_llm:
            print(f"[SHIELD AI] Live Gemini enabled (model: {self.model_name}).")
        else:
            print("[SHIELD AI] Running in local rule-engine mode (set GEMINI_API_KEY + SHIELD_USE_GEMINI=true for live Gemini).")

    def is_live_enabled(self, llm_provider: Optional[str] = None) -> bool:
        if llm_provider == "Local Rule Engine":
            return False
        raw_flag = os.getenv("SHIELD_USE_GEMINI", "").strip().lower()
        api_key = os.getenv("GEMINI_API_KEY", "").strip() or self.api_key
        if not api_key or raw_flag == "false":
            return False
        return self.model is not None

    def get_ai_status(self) -> Dict[str, Any]:
        live = self.is_live_enabled()
        return {
            "provider": "gemini" if live else "rule_engine",
            "live_gemini": live,
            "model": self.model_name if live else "local-rule-engine",
            "last_error": self._last_error,
        }

    def _resolve_model_candidates(self, llm_provider: Optional[str] = None) -> List[str]:
        if llm_provider == "Local Rule Engine":
            return []
        preferred = LLM_PROVIDER_MODEL_MAP.get(llm_provider or "Default") or self.model_name
        seen = []
        for m in (preferred, *GEMINI_FALLBACK_MODELS):
            if m and m not in seen:
                seen.append(m)
        return seen

    def _generate_text(
        self,
        prompt: str,
        llm_provider: Optional[str] = None,
        temperature: float = 0.35,
        timeout_sec: int = 18,
    ) -> Optional[str]:
        """Calls live Google Gemini API (v1beta generateContent) with automatic model fallback and no secret leaks."""
        if not self.is_live_enabled(llm_provider):
            return None
        api_key = os.getenv("GEMINI_API_KEY", "").strip() or self.api_key
        if not api_key:
            return None

        payload_bytes = json.dumps({
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 1200,
            },
        }).encode("utf-8")

        for model_id in self._resolve_model_candidates(llm_provider):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent?key={api_key}"
            req = urllib.request.Request(
                url,
                data=payload_bytes,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                self._last_llm_call_ts = time.monotonic()
                with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                candidates = body.get("candidates") or []
                if candidates:
                    parts = (candidates[0].get("content") or {}).get("parts") or []
                    text = "".join(str(p.get("text") or "") for p in parts).strip()
                    if text:
                        self.model_name = model_id
                        self._last_error = None
                        return text
            except urllib.error.HTTPError as exc:
                self._last_error = f"HTTP {exc.code} ({model_id})"
                # Retry fallback model on 404/429/503; stop on 400/401/403 (bad key)
                if exc.code in (400, 401, 403):
                    break
                continue
            except Exception as exc:
                self._last_error = f"{type(exc).__name__} ({model_id})"
                break
        return None

    def answer_assistant_llm(
        self,
        project: Optional[Dict[str, Any]],
        prompt: str,
        mode: str = "monitor",
        fallback_text: str = "",
        llm_provider: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Generates a live, grounded Gemini response for the S.H.I.E.L.D. AI assistant (never sends emails/USNs)."""
        if not self.is_live_enabled(llm_provider):
            return {"mode": mode, "response": fallback_text, "source": "rule_engine"}

        sanitized_project = None
        if project and isinstance(project, dict) and project.get("title"):
            sanitized_project = {
                "title": project.get("title"),
                "type": project.get("project_type"),
                "deadline": project.get("deadline"),
                "allocation_mode": project.get("allocation_mode", "Balanced"),
                "team_members": [
                    {
                        "name": str(m.get("name") or "").split(" ")[0],
                        "role": m.get("role"),
                        "skills": (m.get("skills") or [])[:6],
                        "workload_pct": m.get("current_workload", 40),
                        "availability": m.get("availability", "Available"),
                    }
                    for m in (project.get("team_members") or [])[:12]
                ],
                "tasks": [
                    {
                        "title": t.get("title"),
                        "priority": t.get("priority"),
                        "status": t.get("status", "Pending"),
                        "progress_pct": t.get("progress_pct", 0),
                        "duration": t.get("estimated_duration"),
                        "assignee": str(t.get("assigned_member_name") or t.get("suggested_member_name") or "Unassigned").split(" ")[0],
                        "dependencies": (t.get("dependencies") or [])[:4],
                        "blocked_reason": t.get("blocked_reason") or "",
                    }
                    for t in (project.get("tasks") or [])[:16]
                ],
            }

        llm_prompt = (
            "You are S.H.I.E.L.D. AI, a concise, practical Project Orchestrator Assistant.\n"
            f"Active Role-Mode: {mode.upper()}\n"
            f"Project Context (JSON): {json.dumps(sanitized_project)}\n"
            f"User Question: {prompt}\n\n"
            "Instructions:\n"
            "- Answer directly using the real project tasks, statuses, skills, and workloads above.\n"
            "- Keep the response clear, structured with short bullet points (max 6 bullets), and actionable.\n"
            "- Never invent team members or tasks not present in the context."
        )
        reply = self._generate_text(llm_prompt, llm_provider=llm_provider, temperature=0.4, timeout_sec=16)
        if reply:
            return {"mode": mode, "response": reply, "source": "gemini", "model": self.model_name}
        return {"mode": mode, "response": fallback_text, "source": "rule_engine"}

    def select_from_shortlist_llm(self, task: Dict[str, Any], shortlist: List[Dict[str, Any]]) -> Dict[str, Any] | None:
        """
        Sends sanitized task + shortlist + rule results to Gemini (no private user data like emails/USNs),
        validates structured JSON output ({recommended_member_id, fit_label, reasons[], alternatives[]}),
        and retries once on malformed output. Cached & rate-limited.
        """
        if not self.is_live_enabled() or not shortlist:
            return None

        pid = task.get("project_id") or ""
        cache_key = f"{pid}:{task.get('id')}:{task.get('title')}:{','.join(c['member_id'] for c in shortlist)}"
        if cache_key in self._delegation_cache:
            return self._delegation_cache[cache_key]

        now = time.monotonic()
        if now - self._last_llm_call_ts < 0.25:
            return None

        sanitized_task = {
            "id": task.get("id"),
            "title": task.get("title"),
            "priority": task.get("priority"),
            "duration_days": task.get("duration_days") or task.get("estimated_days"),
            "required_skills": task.get("required_skills", []),
        }
        sanitized_shortlist = [
            {
                "member_id": c["member_id"],
                "role": c.get("role"),
                "skills": c.get("skills", []),
                "current_workload_pct": c.get("current_workload_pct"),
                "after_workload_pct": c.get("after_workload_pct"),
                "score": c.get("score"),
            }
            for c in shortlist
        ]
        prompt = (
            "Select the best team member from the rule-verified shortlist for this task.\n"
            f"Task: {json.dumps(sanitized_task)}\n"
            f"Shortlist: {json.dumps(sanitized_shortlist)}\n"
            "Return ONLY valid JSON matching:\n"
            '{"recommended_member_id": "...", "fit_label": "Strong fit | Partial fit | Weak fit", '
            '"reasons": ["..."], "alternatives": [{"member_id": "...", "note": "..."}]}'
        )

        valid_ids = {c["member_id"] for c in shortlist}
        for _attempt in range(2):
            try:
                raw_text = self._generate_text(prompt, temperature=0.2, timeout_sec=12)
                if not raw_text:
                    break
                parsed = self._extract_json(raw_text)
                if (
                    isinstance(parsed, dict)
                    and parsed.get("recommended_member_id") in valid_ids
                    and isinstance(parsed.get("reasons"), list)
                ):
                    self._delegation_cache[cache_key] = parsed
                    return parsed
            except Exception:
                continue
        return None

    def draft_issue_fix_llm(self, issue_facts: Dict[str, Any], shortlist: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """
        Drafts a structured JSON fix for a detected issue:
          {issue_id, recommended_action, reasons[], candidate_member_id?, new_deadline?}
        Strictly strips private user data, validates output schema, and retries once on malformed output.
        Cached & rate-limited.
        """
        if not self.is_live_enabled():
            return None

        issue_id = str(issue_facts.get("issue_id") or "")
        pid = str(issue_facts.get("project_id") or "")
        cache_key = f"{pid}:issue:{issue_id}:{issue_facts.get('type')}:{issue_facts.get('detail')}"
        if cache_key in self._delegation_cache:
            return self._delegation_cache[cache_key]

        now = time.monotonic()
        if now - self._last_llm_call_ts < 0.25:
            return None

        sanitized_facts = {
            "issue_id": issue_id,
            "type": issue_facts.get("type"),
            "title": issue_facts.get("title"),
            "detail": issue_facts.get("detail"),
            "affected_tasks": issue_facts.get("affected_task_titles", []),
        }
        sanitized_candidates = [
            {
                "member_id": c.get("member_id"),
                "role": c.get("role"),
                "skills": c.get("skills", []),
                "current_workload_pct": c.get("current_workload_pct"),
                "after_workload_pct": c.get("after_workload_pct"),
                "passed_all": c.get("passed_all"),
            }
            for c in (shortlist or [])[:4]
        ]
        prompt = (
            "Given the rule-detected project issue facts and candidate evaluations, draft a grounded fix.\n"
            f"Issue: {json.dumps(sanitized_facts)}\n"
            f"Candidates: {json.dumps(sanitized_candidates)}\n"
            "Return ONLY valid JSON matching:\n"
            '{"issue_id": "...", "recommended_action": "...", "reasons": ["..."], '
            '"candidate_member_id": "...", "new_deadline": "..."}'
        )

        for _attempt in range(2):
            try:
                raw_text = self._generate_text(prompt, temperature=0.25, timeout_sec=12)
                if not raw_text:
                    break
                parsed = self._extract_json(raw_text)
                if (
                    isinstance(parsed, dict)
                    and isinstance(parsed.get("recommended_action"), str)
                    and parsed["recommended_action"].strip()
                    and isinstance(parsed.get("reasons"), list)
                    and len(parsed["reasons"]) >= 1
                ):
                    parsed["issue_id"] = issue_id
                    self._delegation_cache[cache_key] = parsed
                    return parsed
            except Exception:
                continue
        return None

    def _extract_json(self, raw_text: str):
        for pattern in [r"```json\s*([\s\S]*?)\s*```", r"```\s*([\s\S]*?)\s*```"]:
            match = re.search(pattern, raw_text)
            if match:
                try:
                    return json.loads(match.group(1))
                except Exception:
                    pass
        try:
            return json.loads(raw_text)
        except Exception:
            for pattern in [r"(\[[\s\S]*\])", r"(\{[\s\S]*\})"]:
                match = re.search(pattern, raw_text)
                if match:
                    try:
                        return json.loads(match.group(1))
                    except Exception:
                        pass
        return None

    # ========================================================================
    # LIVE DRAFT ANALYZER FOR CREATE PROJECT AI ASSISTANT
    # ========================================================================
    def analyze_project_draft(self, draft: Dict[str, Any], prompt_text: str = "") -> Dict[str, Any]:
        title = (draft.get("title") or "").strip()
        desc = (draft.get("description") or "").strip()
        idea = (prompt_text or "").strip()
        combined = f"{title} {desc} {idea}".lower()

        hw_keywords = [
            "sensor", "esp32", "arduino", "raspberry", "iot", "hardware", "pcb", "gps",
            "ultrasonic", "rover", "robot", "wearable", "ecg", "stm32", "microcontroller",
            "actuator", "relay", "moisture", "drone", "3d print", "soldering", "motor", "lidar",
        ]
        sw_keywords = [
            "web", "app", "dashboard", "react", "node", "api", "database", "mysql", "mongodb",
            "figma", "ui", "ux", "portal", "frontend", "backend", "mobile", "cloud", "booking",
        ]
        res_keywords = [
            "research", "survey", "literature", "study", "thesis", "paper", "benchmark",
            "dataset", "ablation",
        ]

        has_hw = any(k in combined for k in hw_keywords)
        has_sw = any(k in combined for k in sw_keywords)
        has_res = any(k in combined for k in res_keywords)

        current_type = draft.get("project_type") or "Hybrid"
        if combined:
            if has_hw and has_sw:
                detected_type = "Hybrid"
            elif has_hw and not has_sw:
                detected_type = "Hardware"
            elif has_res and not has_hw and not has_sw:
                detected_type = "Research / Other"
            elif has_sw:
                detected_type = "Software"
            else:
                detected_type = current_type
        else:
            detected_type = current_type

        resources = draft.get("resources") or {}
        sw_tools = list(resources.get("software_tools") or [])
        hw_items = list(resources.get("hardware_components") or [])
        equipment = list(resources.get("equipment") or [])

        # Suggest relevant tools/components based on description/idea
        suggested_sw = []
        suggested_hw = []
        if "health" in combined or "doctor" in combined or "patient" in combined or "hospital" in combined:
            suggested_sw = ["Figma · UI design", "React", "Node.js + Express", "MySQL", "Python (ML)"]
        elif "agri" in combined or "soil" in combined or "moisture" in combined or "greenhouse" in combined:
            suggested_sw = ["Python (ML)", "React", "MySQL", "Figma · UI design"]
            suggested_hw = ["ESP32 board ×2", "Soil moisture sensor ×4", "DHT22 temperature sensor ×2", "GPS module ×1"]
        elif "bus" in combined or "mobility" in combined or "traffic" in combined or "parking" in combined or "tracker" in combined:
            suggested_sw = ["Figma · UI design", "Node.js + Express", "MySQL", "React", "Python (ML)"]
            suggested_hw = ["ESP32 board ×4", "Ultrasonic sensor ×6", "GPS module ×2", "Breadboard + wiring ×4"]
        elif detected_type == "Hardware":
            suggested_sw = ["Altium Designer", "STM32CubeIDE", "Git"]
            suggested_hw = ["ESP32 board ×4", "Ultrasonic sensor ×4", "Breadboard + wiring ×4"]
        elif detected_type == "Research / Other":
            suggested_sw = ["Python (ML)", "JupyterLab", "LaTeX / Overleaf", "Figma · UI design"]

        # Duration vs Deadline realism check
        deadline_str = (draft.get("deadline") or "").strip()
        duration_str = (draft.get("estimated_duration") or "4 Weeks").strip()
        duration_days_map = {
            "1 Week": 7, "2 Weeks": 14, "4 Weeks": 28, "6 Weeks": 42,
            "2 Months": 60, "3 Months": 90,
        }
        expected_days = duration_days_map.get(duration_str, 28)
        schedule_warning = None
        available_days = None
        if deadline_str:
            dl_parsed = _parse_deadline_date(deadline_str)
            if dl_parsed:
                dl_dt = dl_parsed.date()
                today = datetime.now().date()
                available_days = (dl_dt - today).days
                if available_days < 0:
                    schedule_warning = f"Deadline ({deadline_str}) is in the past. Please pick a future date."
                elif available_days < expected_days:
                    schedule_warning = (
                        f"Scheduling concern: Expected duration is {duration_str} (~{expected_days} days), "
                        f"but only {available_days} days remain until the deadline ({deadline_str})."
                    )

        # Missing fields & warnings
        missing = []
        if not title:
            missing.append("Project Title")
        if not desc:
            missing.append("Project Description")
        if not deadline_str:
            missing.append("Project Deadline")
        if detected_type in ("Hardware", "Hybrid") and not hw_items:
            missing.append("Hardware Components (required for Hardware/Hybrid)")

        # Team workload & availability warnings
        team = draft.get("team_members") or []
        overloaded = [m.get("name") for m in team if int(m.get("current_workload", 0)) >= 85 or m.get("availability") == "Busy"]
        limited_equip = [e.get("name") for e in equipment if e.get("status") in ("Limited", "Unavailable")]

        # Build status banner message matching screenshot style
        if detected_type == "Hybrid":
            status_banner = "Hybrid detected → hardware resources section enabled."
        elif detected_type == "Hardware":
            status_banner = "Hardware project detected → physical components & lab equipment enabled."
        elif detected_type == "Research / Other":
            status_banner = "Research project detected → literature, dataset & evaluation workflow enabled."
        else:
            status_banner = "Software project detected → full-stack UI/UX, API & database pipeline enabled."

        # Contextual follow-up question from SHIELD
        if idea and ("bus" in idea.lower() or "sensor" in idea.lower() or "tracker" in idea.lower()):
            follow_up = (
                "SHIELD identified a Hybrid IoT + Web platform (GPS + Ultrasonic sensors + React dashboard). "
                "Should telemetry updates stream in real time via REST/WebSockets?"
            )
        elif not title and not desc:
            follow_up = 'What kind of project are you planning?\nE.g. "Smart bus tracker with sensors"'
        elif not deadline_str:
            follow_up = f"Great scope for '{title or 'your project'}'! Please select a target Project Deadline so I can pace the {duration_str} schedule."
        elif schedule_warning:
            follow_up = schedule_warning
        elif overloaded:
            follow_up = (
                f"Note: {', '.join(overloaded)} currently has high workload/Busy status. "
                f"Using '{draft.get('allocation_mode', 'Balanced')}' mode, I will avoid overloading them."
            )
        else:
            follow_up = (
                f"Scope looks solid ({len(sw_tools)} software tools, {len(hw_items)} hardware items, "
                f"{len(team)} members). Ready to decompose into tasks!"
            )

        follow_up_list = [follow_up]
        if limited_equip:
            follow_up_list.append(
                f"Equipment constraint noted ({', '.join(limited_equip)}). Tasks requiring this equipment will be scheduled early."
            )
        if overloaded:
            follow_up_list.append(
                f"Workload alert: {', '.join(overloaded)} is at high capacity; {draft.get('allocation_mode', 'Balanced')} mode will balance assignments."
            )

        readiness = 100
        readiness -= len(missing) * 18
        if schedule_warning:
            readiness -= 15
        readiness = max(25, min(100, readiness))

        return {
            "detected_type": detected_type,
            "status_banner": status_banner,
            "detection_banner": status_banner,
            "follow_up_question": follow_up,
            "follow_up_questions": follow_up_list,
            "readiness_score": readiness,
            "missing_fields": missing,
            "schedule_warning": schedule_warning,
            "available_days": available_days,
            "expected_days": expected_days,
            "overloaded_members": overloaded,
            "limited_equipment": limited_equip,
            "suggested_software": [s for s in suggested_sw if s not in sw_tools],
            "suggested_hardware": [h for h in suggested_hw if h not in hw_items],
            "is_valid": len(missing) == 0,
        }

    # ========================================================================
    # MODE 1: CLARIFY
    # ========================================================================
    def run_clarify_mode(self, project: Dict[str, Any]) -> Dict[str, Any]:
        t0 = time.perf_counter()
        analysis = self.analyze_project_draft(project)
        missing = [f"{m} is required." for m in analysis["missing_fields"]]
        questions = []

        if analysis["schedule_warning"]:
            questions.append(analysis["schedule_warning"])
        if analysis["overloaded_members"]:
            questions.append(
                f"Team member(s) {', '.join(analysis['overloaded_members'])} are marked Busy / high workload (≥85%). "
                "Should SHIELD redistribute critical-path tasks to Available members?"
            )
        if analysis["limited_equipment"]:
            questions.append(
                f"Equipment constraint detected ({', '.join(analysis['limited_equipment'])}). "
                "Hardware assembly tasks will be scheduled around lab availability windows."
            )

        resources = project.get("resources", {})
        ptype = project.get("project_type", "Hybrid")
        team = project.get("team_members", [])

        for m in team:
            if not m.get("skills"):
                questions.append(f"Team member '{m.get('name')}' has no individual skills listed. What are their core competencies?")

        if not questions:
            questions = [
                f"Are there specific milestone checkpoints before the final deadline ({project.get('deadline')})?",
                "Should critical-path tasks be restricted strictly to members with 'Available' status?",
            ]

        is_ready = len(missing) == 0
        equip_list = resources.get("equipment") or []
        equip_summary = ", ".join(f"{e.get('name')} ({e.get('status')})" for e in equip_list) if equip_list else resources.get("equipment_availability", "Available")
        budget_info = resources.get("budget_constraints") or "Standard academic budget"
        constraints_info = resources.get("constraints_notes") or "Standard weekday lab access"

        llm_source = "rule_engine"
        if self.is_live_enabled():
            try:
                team_summary = [
                    {
                        "role": m.get("role"),
                        "skills": m.get("skills", []),
                        "workload_pct": m.get("current_workload", 40),
                        "availability": m.get("availability", "Available"),
                    }
                    for m in team
                ]
                clarify_prompt = PROMPT_TEMPLATES["clarify"].format(
                    title=project.get("title"),
                    project_type=ptype,
                    description=project.get("description"),
                    deadline=project.get("deadline"),
                    team_summary=json.dumps(team_summary),
                    resource_summary=json.dumps(resources),
                )
                raw_clarify = self._generate_text(clarify_prompt, temperature=0.3, timeout_sec=14)
                parsed_c = self._extract_json(raw_clarify) if raw_clarify else None
                if isinstance(parsed_c, dict):
                    llm_q = parsed_c.get("clarifying_questions")
                    if isinstance(llm_q, list) and llm_q:
                        questions = [str(q).strip() for q in llm_q if str(q).strip()][:4]
                    llm_feas = str(parsed_c.get("resource_feasibility") or "").strip()
                    llm_sum = str(parsed_c.get("summary") or "").strip()
                    llm_source = "gemini"
                    return {
                        "mode": "clarify",
                        "source": llm_source,
                        "model": self.model_name,
                        "is_ready": is_ready,
                        "readiness_score": int(parsed_c.get("readiness_score") or (96 if is_ready else 45)) if is_ready else 45,
                        "missing_inputs": missing,
                        "clarifying_questions": questions,
                        "schedule_warning": analysis["schedule_warning"],
                        "resource_feasibility": llm_feas or (
                            f"Software Tools ({len(resources.get('software_tools', []))} registered), "
                            f"Hardware Components ({len(resources.get('hardware_components', []))} registered), "
                            f"Equipment: {equip_summary}. Budget: {budget_info}. Constraints: {constraints_info}."
                        ),
                        "summary": llm_sum or (
                            "All project goals, team skills, workload capacities, and resource constraints validated. Ready for Task Planning."
                            if is_ready
                            else "Please resolve missing mandatory inputs before task decomposition."
                        ),
                        "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
                    }
            except Exception:
                pass

        return {
            "mode": "clarify",
            "source": llm_source,
            "is_ready": is_ready,
            "readiness_score": 96 if (is_ready and not analysis["schedule_warning"]) else (82 if is_ready else 45),
            "missing_inputs": missing,
            "clarifying_questions": questions,
            "schedule_warning": analysis["schedule_warning"],
            "resource_feasibility": (
                f"Software Tools ({len(resources.get('software_tools', []))} registered), "
                f"Hardware Components ({len(resources.get('hardware_components', []))} registered), "
                f"Equipment: {equip_summary}. Budget: {budget_info}. Constraints: {constraints_info}."
            ),
            "summary": (
                "All project goals, team skills, workload capacities, and resource constraints validated. Ready for Task Planning."
                if is_ready
                else "Please resolve missing mandatory inputs before task decomposition."
            ),
            "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        }

    # ========================================================================
    # MODE 2: PLAN (Task Decomposition with Expected Deliverable & Duration)
    # ========================================================================
    def run_plan_mode(self, project: Dict[str, Any]) -> Dict[str, Any]:
        t0 = time.perf_counter()
        ptype = project.get("project_type", "Hybrid")
        deadline_str = project.get("deadline") or (datetime.now() + timedelta(days=28)).strftime("%Y-%m-%d")
        enable_deps = project.get("enable_dependency_checks", True)

        raw_tasks = None
        plan_source = "rule_engine"
        if self.is_live_enabled():
            try:
                prompt = PROMPT_TEMPLATES["plan"].format(
                    title=project.get("title"),
                    project_type=ptype,
                    description=project.get("description"),
                    deadline=deadline_str,
                    resource_summary=json.dumps(project.get("resources", {})),
                )
                raw_text = self._generate_text(prompt, temperature=0.3, timeout_sec=18)
                parsed = self._extract_json(raw_text) if raw_text else None
                if isinstance(parsed, list) and len(parsed) >= 4:
                    raw_tasks = parsed
                    plan_source = "gemini"
            except Exception:
                pass

        if not raw_tasks:
            raw_tasks = self._deterministic_task_decomposition(project)

        # Calculate realistic due dates scaled between today and the project deadline
        base_date = datetime.now()
        dl_date = _parse_deadline_date(deadline_str)
        if dl_date is not None:
            total_span_days = max(7, (dl_date - base_date).days)
        else:
            total_span_days = 28

        structured_tasks = []
        n_tasks = max(len(raw_tasks), 1)
        for idx, t in enumerate(raw_tasks):
            days = int(t.get("estimated_days") or t.get("duration_days") or 3)
            offset_days = max(1, round(((idx + 1) / n_tasks) * total_span_days))
            due_dt = (base_date + timedelta(days=offset_days)).strftime("%Y-%m-%d")
            deps = t.get("dependencies", []) if enable_deps else []
            deliv = t.get("expected_deliverable") or t.get("deliverable") or "Verified Milestone Artifact"
            structured_tasks.append({
                "id": f"task_{idx + 1}_{uuid.uuid4().hex[:8]}",
                "project_id": project.get("id"),
                "title": t.get("title", f"Task {idx + 1}"),
                "description": _short_description(t.get("description", "")),
                "priority": t.get("priority", "High" if idx < 2 else "Medium"),
                "estimated_duration": t.get("estimated_duration", f"{days} Days"),
                "estimated_days": days,
                "duration_days": days,
                "dependencies": deps,
                "expected_deliverable": deliv,
                "deliverable": deliv,
                "required_skills": t.get("required_skills", ["Planning"]),
                "category": t.get("category", "Engineering"),
                "status": "Pending",
                "due_date": due_dt,
                "suggested_member_id": None,
                "suggested_member_name": None,
                "assigned_member_id": None,
                "assigned_member_name": None,
                "assignment_reasons": [],
                "delegation_decision": "Pending",
                "approved": False,
            })

        return {
            "mode": "plan",
            "source": plan_source,
            "model": self.model_name if plan_source == "gemini" else "local-rule-engine",
            "tasks": structured_tasks,
            "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        }

    def _deterministic_task_decomposition(self, project: Any, title_fallback: str = "Project") -> List[Dict[str, Any]]:
        if isinstance(project, str):
            project_type = project
            title = title_fallback
            desc = ""
            resources = {}
        else:
            project_type = project.get("project_type", "Hybrid")
            title = project.get("title", title_fallback)
            desc = project.get("description", "")
            resources = project.get("resources") or {}

        sw_tools = resources.get("software_tools") or []
        hw_items = resources.get("hardware_components") or []
        equip_items = resources.get("equipment") or []
        constraints_notes = (resources.get("constraints_notes") or project.get("general_notes") or "").strip() if isinstance(project, dict) else ""
        budget_notes = (resources.get("budget_constraints") or "").strip()

        sw_label = ", ".join(sw_tools[:3]) if sw_tools else "modern development stack"
        hw_label = ", ".join(hw_items[:3]) if hw_items else "microcontrollers and sensors"
        db_tool = next((s for s in sw_tools if any(k in s.lower() for k in ("mysql", "mongo", "postgres", "sql", "firebase"))), "MySQL / MongoDB")
        fe_tool = next((s for s in sw_tools if any(k in s.lower() for k in ("react", "vue", "angular", "flutter", "next"))), "React")
        be_tool = next((s for s in sw_tools if any(k in s.lower() for k in ("node", "express", "fastapi", "django", "flask"))), "Node.js + Express")
        ml_tool = next((s for s in sw_tools if any(k in s.lower() for k in ("python", "ml", "tensor", "pytorch"))), None)
        limited_eq = [e.get("name") for e in equip_items if e.get("status") in ("Limited", "Unavailable")]

        if project_type == "Hardware":
            return [
                {
                    "title": "Requirement Analysis & Hardware Architecture",
                    "description": f"Define electrical, sensor, and BOM specifications for {title}.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": [],
                    "expected_deliverable": "Hardware Specification & Validated BOM",
                    "required_skills": ["Hardware", "Design", "UI/UX", "Research"],
                    "category": "Requirements",
                },
                {
                    "title": "Circuit Schematic & Sensor Pinout Design",
                    "description": f"Design schematics integrating {hw_label} using {sw_label}.",
                    "priority": "High",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["Requirement Analysis & Hardware Architecture"],
                    "expected_deliverable": "Verified Circuit Schematic",
                    "required_skills": ["Hardware", "IoT", "PCB", "Electronics"],
                    "category": "Hardware Design",
                },
                {
                    "title": "Operator Telemetry UI/UX Prototype",
                    "description": f"Create operator control interface and status displays for {title}.",
                    "priority": "Medium",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Requirement Analysis & Hardware Architecture"],
                    "expected_deliverable": "Figma Prototype",
                    "required_skills": ["UI/UX", "Figma", "Design"],
                    "category": "UI/UX Design",
                },
                {
                    "title": "Prototype Assembly & Soldering",
                    "description": f"Assemble and wire {hw_label} on breadboard/PCB and verify power rails.",
                    "priority": "High",
                    "estimated_duration": "5 Days" if limited_eq else "4 Days",
                    "estimated_days": 5 if limited_eq else 4,
                    "dependencies": ["Circuit Schematic & Sensor Pinout Design"],
                    "expected_deliverable": "Assembled Hardware Nodes",
                    "required_skills": ["Hardware", "IoT", "Soldering"],
                    "category": "Fabrication",
                },
                {
                    "title": "Embedded Firmware & Sensor Calibration",
                    "description": f"Develop microcontroller acquisition firmware and calibrate {hw_label}.",
                    "priority": "High",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["Circuit Schematic & Sensor Pinout Design"],
                    "expected_deliverable": "Calibrated Firmware & Telemetry Stream",
                    "required_skills": ["Python", "IoT", "Backend", "Hardware"],
                    "category": "Firmware",
                },
                {
                    "title": "Hardware-in-the-Loop Testing & Final Report",
                    "description": f"Validate end-to-end sensor accuracy, stability, and documentation for {title}.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Prototype Assembly & Soldering", "Embedded Firmware & Sensor Calibration"],
                    "expected_deliverable": "Lab Validation & Test Report",
                    "required_skills": ["Testing", "Frontend", "Data Science", "Python"],
                    "category": "Testing",
                },
            ]
        elif project_type == "Hybrid":
            return [
                {
                    "title": "Requirement Analysis",
                    "description": "Gather functional and hardware requirements",
                    "priority": "High",
                    "estimated_duration": "2 Days",
                    "estimated_days": 2,
                    "dependencies": [],
                    "expected_deliverable": "SRS Document",
                    "required_skills": ["Frontend", "React", "UI/UX", "Design"],
                    "category": "Requirements",
                },
                {
                    "title": "UI Design",
                    "description": "Design the application interface",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Requirement Analysis"],
                    "expected_deliverable": "Figma Prototype",
                    "required_skills": ["UI/UX", "Figma", "Design"],
                    "category": "UI/UX Design",
                },
                {
                    "title": "Backend Development",
                    "description": "Build APIs and database layer",
                    "priority": "High",
                    "estimated_duration": "5 Days",
                    "estimated_days": 5,
                    "dependencies": ["Requirement Analysis"],
                    "expected_deliverable": "REST API + Database",
                    "required_skills": ["Backend", "Node.js", "APIs"],
                    "category": "Backend",
                },
                {
                    "title": "Frontend Development",
                    "description": "Implement UI screens and views",
                    "priority": "Medium",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["UI Design"],
                    "expected_deliverable": "Web App Build",
                    "required_skills": ["Frontend", "React", "Web Dev"],
                    "category": "Frontend",
                },
                {
                    "title": "Hardware Setup",
                    "description": "Assemble sensor node and microcontroller",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Requirement Analysis"],
                    "expected_deliverable": "Working Sensor Node",
                    "required_skills": ["IoT", "Hardware", "Python", "Data Science"],
                    "category": "Hardware",
                },
                {
                    "title": "Model Training",
                    "description": "Train and validate prediction model",
                    "priority": "Medium",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["Backend Development"],
                    "expected_deliverable": "Trained Model",
                    "required_skills": ["Data Science", "Python", "ML"],
                    "category": "Data / ML",
                },
                {
                    "title": "Integration",
                    "description": "Connect hardware, backend and UI",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Frontend Development", "Backend Development", "Hardware Setup"],
                    "expected_deliverable": "Integrated Build",
                    "required_skills": ["Backend", "Node.js", "APIs", "Frontend"],
                    "category": "Integration",
                },
                {
                    "title": "Testing",
                    "description": "Test workflows and edge cases",
                    "priority": "Medium",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Integration"],
                    "expected_deliverable": "Test Report",
                    "required_skills": ["Frontend", "React", "Testing"],
                    "category": "Testing",
                },
            ]
        elif project_type == "Research / Other":
            return [
                {
                    "title": "Literature Review & Problem Formulation",
                    "description": f"Survey existing methods, datasets, and benchmarks for {title}.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": [],
                    "expected_deliverable": "Annotated Literature Matrix",
                    "required_skills": ["Research", "Design", "UI/UX"],
                    "category": "Research",
                },
                {
                    "title": "Dataset Curation & Preprocessing Pipeline",
                    "description": f"Collect, clean, and structure experimental data using {sw_label}.",
                    "priority": "High",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["Literature Review & Problem Formulation"],
                    "expected_deliverable": "Validated Dataset Pipeline",
                    "required_skills": ["Data Science", "Python", "ML"],
                    "category": "Data",
                },
                {
                    "title": "Visualization & Study Interface Design",
                    "description": "Design interactive research visualization dashboard and findings presentation layout.",
                    "priority": "Medium",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Literature Review & Problem Formulation"],
                    "expected_deliverable": "Figma Prototype & Charts Spec",
                    "required_skills": ["UI/UX", "Figma", "Design", "Frontend"],
                    "category": "UI/UX Design",
                },
                {
                    "title": "Core Algorithm / Model Implementation",
                    "description": f"Implement experimental models, APIs, and evaluation scripts for {title}.",
                    "priority": "High",
                    "estimated_duration": "5 Days",
                    "estimated_days": 5,
                    "dependencies": ["Dataset Curation & Preprocessing Pipeline"],
                    "expected_deliverable": "Reproducible Research Codebase",
                    "required_skills": ["Python", "ML", "Backend", "APIs"],
                    "category": "Development",
                },
                {
                    "title": "Empirical Evaluation & Final Documentation",
                    "description": "Run benchmark comparisons, statistical validation, and compile final research report.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Core Algorithm / Model Implementation", "Visualization & Study Interface Design"],
                    "expected_deliverable": "Evaluation Metrics & Final Paper",
                    "required_skills": ["React", "Frontend", "Design", "Data Science"],
                    "category": "Evaluation",
                },
            ]
        else:  # Software
            return [
                {
                    "title": "Requirement Analysis & System Design",
                    "description": f"Analyze requirements and system architecture for {title}.",
                    "priority": "High",
                    "estimated_duration": "2 Days",
                    "estimated_days": 2,
                    "dependencies": [],
                    "expected_deliverable": "Software Requirements Specification",
                    "required_skills": ["UI/UX", "Design", "Planning"],
                    "category": "Requirements",
                },
                {
                    "title": "UI/UX Design & Interactive Prototype",
                    "description": f"Design high-contrast user interfaces and interactive flows in Figma for {title}.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Requirement Analysis & System Design"],
                    "expected_deliverable": "Figma Prototype",
                    "required_skills": ["UI/UX", "Figma", "Design"],
                    "category": "UI/UX Design",
                },
                {
                    "title": "Database Design & Backend API Development",
                    "description": f"Develop {db_tool} database schema and {be_tool} REST APIs with authentication.",
                    "priority": "High",
                    "estimated_duration": "5 Days",
                    "estimated_days": 5,
                    "dependencies": ["Requirement Analysis & System Design"],
                    "expected_deliverable": f"{be_tool} Service + {db_tool} Database",
                    "required_skills": ["Backend", "Node.js", "APIs"],
                    "category": "Backend",
                },
                {
                    "title": "Frontend Application Development",
                    "description": f"Implement responsive {fe_tool} views, state management, and API integration.",
                    "priority": "High",
                    "estimated_duration": "4 Days",
                    "estimated_days": 4,
                    "dependencies": ["UI/UX Design & Interactive Prototype", "Database Design & Backend API Development"],
                    "expected_deliverable": f"{fe_tool} Frontend Application",
                    "required_skills": ["Frontend", "React", "Web Dev"],
                    "category": "Frontend",
                },
                {
                    "title": "AI / Analytics & Business Logic Integration",
                    "description": f"Integrate intelligent modules and data pipelines using {ml_tool or 'Python / APIs'}.",
                    "priority": "Medium",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Database Design & Backend API Development"],
                    "expected_deliverable": "Integrated Intelligence Module",
                    "required_skills": ["Data Science", "Python", "ML", "Backend"],
                    "category": "AI Integration",
                },
                {
                    "title": "Final System Testing & Documentation",
                    "description": "Execute unit, integration, and usability tests and prepare final deployment documentation.",
                    "priority": "High",
                    "estimated_duration": "3 Days",
                    "estimated_days": 3,
                    "dependencies": ["Frontend Application Development", "AI / Analytics & Business Logic Integration"],
                    "expected_deliverable": "Verified Test Report & Documentation",
                    "required_skills": ["Frontend", "React", "UI/UX", "Testing"],
                    "category": "Testing",
                },
            ]

    # ========================================================================
    # MODE 3: DELEGATE (Hybrid AI + Explicit Rules with Explainable Reasons)
    # ========================================================================
    def run_delegate_mode(self, project: Dict[str, Any]) -> Dict[str, Any]:
        t0 = time.perf_counter()
        tasks = project.get("tasks", [])
        members = project.get("team_members", [])
        allocation_mode = project.get("allocation_mode", "Balanced")
        resources = project.get("resources") or {}
        equip_list = resources.get("equipment") or []
        limited_equip = [f"{e.get('name')} ({e.get('status')})" for e in equip_list if e.get("status") != "Available"]

        if not members:
            return {"mode": "delegate", "tasks": tasks, "rule_compliance_rate": 0, "latency_ms": 0}

        # Track simulated workload, task counts, and sequential task assignees so work distributes across the team
        simulated_load = {m["id"]: int(m.get("current_workload", 40)) for m in members}
        task_counts = {m["id"]: 0 for m in members}
        task_assignee_map: Dict[str, str] = {}
        last_assigned_mid = None
        compliant_assignments = 0

        for task in tasks:
            req_skills = [s.lower() for s in task.get("required_skills", [])]
            title_lower = task.get("title", "").lower()
            cat_lower = task.get("category", "").lower()
            pred_member_ids = set()
            for dep in (task.get("dependencies") or []):
                dep_mid = task_assignee_map.get(str(dep).strip().lower())
                if dep_mid:
                    pred_member_ids.add(dep_mid)

            best_member = None
            best_score = -9999
            best_reasons = []

            for m in members:
                mid = m["id"]
                avail_status = m.get("availability", "Available")
                avail_pct = int(m.get("availability_percent", 80))
                curr_load = simulated_load.get(mid, 40)
                m_skills = [s.strip() for s in m.get("skills", [])]

                # Explicit Rule 1: Skip Unavailable members unless no one else exists
                if avail_status == "Unavailable" or avail_pct == 0:
                    continue

                # Explicit Rule 2: Skill matching + Skill Proficiency (Beginner / Intermediate / Advanced)
                matched_skills = [
                    s for s in m_skills
                    if s.lower() in req_skills
                    or any(rs in s.lower() or s.lower() in rs for rs in req_skills)
                    or s.lower() in title_lower
                    or s.lower() in cat_lower
                ]
                proficiencies = m.get("skill_proficiencies") or {}
                prof_bonus = 0
                prof_labels = []
                for ms in matched_skills:
                    lvl = proficiencies.get(ms, "Intermediate")
                    prof_labels.append(f"{ms} ({lvl})" if ms in proficiencies else ms)
                    if lvl == "Advanced":
                        prof_bonus += 12
                    elif lvl == "Intermediate":
                        prof_bonus += 5
                skill_score = (len(matched_skills) * 32) + prof_bonus

                # Explicit Rule 3: Allocation-mode-aware scoring (Balanced, Skill-Based, Load-Based)
                workload_headroom = max(0, 100 - curr_load)
                overload_penalty = 55 if (curr_load >= 85 and allocation_mode != "Skill-Based") else (25 if curr_load >= 85 else 0)
                is_seq_repeat = len(members) > 1 and (mid in pred_member_ids or mid == last_assigned_mid)
                if allocation_mode == "Load-Based":
                    workload_score = (workload_headroom * 1.55) - overload_penalty
                    skill_score *= 0.40
                    count_penalty = task_counts[mid] * 30
                    seq_penalty = 22 if is_seq_repeat else 0
                elif allocation_mode == "Skill-Based":
                    workload_score = (workload_headroom * 0.30) - overload_penalty
                    skill_score *= 1.80
                    count_penalty = task_counts[mid] * 14
                    seq_penalty = 10 if is_seq_repeat else 0
                else:  # Balanced
                    workload_score = (workload_headroom * 0.90) - overload_penalty
                    count_penalty = task_counts[mid] * 24
                    seq_penalty = 18 if is_seq_repeat else 0

                # Explicit Rule 4: Availability & Weekly Schedule score (Available vs Busy vs Away/Off days)
                week = m.get("weekly_availability") or {}
                off_weekdays = [d for d in ("Mon", "Tue", "Wed", "Thu", "Fri") if week.get(d) == "Off"]
                part_weekdays = [d for d in ("Mon", "Tue", "Wed", "Thu", "Fri") if week.get(d) == "Part"]
                away_note = (m.get("away_note") or "").strip()
                task_days = int(task.get("estimated_days") or 3)

                avail_bonus = 28 if avail_status == "Available" else -18
                schedule_penalty = 0
                if off_weekdays and task_days >= 3:
                    schedule_penalty += len(off_weekdays) * 6
                if away_note:
                    schedule_penalty += 10
                avail_score = avail_bonus + (avail_pct * 0.15) - schedule_penalty

                # Explicit Rule 5: High Priority task bonus for top skill match
                priority_bonus = 18 if (task.get("priority") in ("High", "Critical") and matched_skills) else 0

                total_score = skill_score + workload_score + avail_score + priority_bonus - count_penalty - seq_penalty

                if total_score > best_score:
                    best_score = total_score
                    best_member = m
                    skill_display = ", ".join(prof_labels) if prof_labels else (", ".join(m_skills[:2]) or "general project")
                    avail_note_str = f"{avail_status} ({avail_pct}% availability)"
                    if away_note:
                        avail_note_str += f" — scheduled outside '{away_note}'"
                    elif off_weekdays:
                        avail_note_str += f" — scheduled on Free weekdays (off {', '.join(off_weekdays)})"
                    elif part_weekdays:
                        avail_note_str += f" — accounts for partial availability on {', '.join(part_weekdays)}"
                    best_reasons = [
                        f"[{allocation_mode} Mode] Matches required skills ({skill_display}) for '{task.get('title')}'.",
                        f"Workload check: {curr_load}% current capacity ({100 - curr_load}% available headroom; overload threshold 85%).",
                        f"Availability & schedule: {avail_note_str} before target due date {task.get('due_date') or project.get('deadline')}.",
                        f"Priority & Deliverable fit: {task.get('priority', 'Medium')} priority → '{task.get('expected_deliverable', 'Deliverable')}'.",
                    ]
                    if "hardware" in cat_lower or "fabrication" in cat_lower or "firmware" in cat_lower:
                        if limited_equip:
                            best_reasons.append(f"Resource-aware schedule: accounts for {', '.join(limited_equip)}.")

            if best_member is None:
                best_member = min(members, key=lambda x: (simulated_load.get(x["id"], 50), task_counts.get(x["id"], 0)))
                best_reasons = [
                    f"Fallback assignment to {best_member['name']} based on lowest relative workload.",
                    "All primary specialists are currently at capacity or marked unavailable.",
                ]

            mid = best_member["id"]
            task_days = max(1, int(task.get("estimated_days") or task.get("duration_days") or 3))
            simulated_load[mid] = min(100, simulated_load[mid] + max(8, round(task_days * 4.5)))
            task_counts[mid] += 1
            task_assignee_map[title_lower] = mid
            if task.get("id"):
                task_assignee_map[str(task["id"]).lower()] = mid
            last_assigned_mid = mid
            compliant_assignments += 1

            task["suggested_member_id"] = mid
            task["suggested_member_name"] = best_member["name"]
            if task.get("delegation_status") != "accepted" and task.get("status") != "Completed":
                task["assigned_member_id"] = mid
                task["assigned_member_name"] = best_member["name"]
                task["assignee_id"] = mid
                task["assignee_name"] = best_member["name"].split(" ")[0]
            task["assignment_reasons"] = best_reasons
            if task.get("delegation_decision") == "Pending":
                task["delegation_decision"] = "Pending"

        return {
            "mode": "delegate",
            "tasks": tasks,
            "rule_compliance_rate": round((compliant_assignments / max(len(tasks), 1)) * 100, 1),
            "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        }

    # ========================================================================
    # MODE 4: MONITOR (Progress, Conflict Detection & Reassignment Suggestions)
    # ========================================================================
    def run_monitor_mode(self, project: Dict[str, Any]) -> Dict[str, Any]:
        t0 = time.perf_counter()
        tasks = project.get("tasks", [])
        members = project.get("team_members", [])

        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("status") == "Completed")
        in_progress = sum(1 for t in tasks if t.get("status") == "In Progress")
        delayed = sum(1 for t in tasks if t.get("status") == "Delayed")
        blocked = sum(1 for t in tasks if t.get("status") == "Blocked")
        pending = sum(1 for t in tasks if t.get("status") == "Pending")

        progress_pct = round(((completed + (in_progress * 0.5)) / max(total, 1)) * 100)

        # Find healthy alternative candidate
        available_candidates = [
            m for m in members
            if m.get("availability") == "Available" and int(m.get("current_workload", 50)) < 80
        ]
        fallback_candidate = available_candidates[0] if available_candidates else (members[0] if members else {"id": "", "name": "Coordinator"})

        issues_detected = []
        completed_titles = {t.get("title") for t in tasks if t.get("status") == "Completed"}
        blocked_or_delayed_titles = {t.get("title") for t in tasks if t.get("status") in ("Blocked", "Delayed")}

        # 1 & 2: Delayed and Blocked tasks
        for t in tasks:
            status = t.get("status")
            curr_assignee = t.get("assigned_member_name") or t.get("suggested_member_name") or "Unassigned"
            alt = next(
                (m for m in available_candidates if m["name"] != curr_assignee),
                fallback_candidate,
            )

            if status == "Delayed":
                issues_detected.append({
                    "id": f"iss_{t['id']}_del",
                    "category": "Delayed Task",
                    "task_id": t["id"],
                    "task_title": t["title"],
                    "current_assignee": curr_assignee,
                    "suggested_assignee": alt["name"],
                    "suggested_member_id": alt["id"],
                    "severity": "High",
                    "explanation": f"Task '{t['title']}' is Delayed past its target checkpoint while assigned to {curr_assignee}.",
                    "recommended_action": f"Reassign '{t['title']}' to {alt['name']} ({alt.get('current_workload', 50)}% workload, Available) or extend duration by +2 Days.",
                })
            elif status == "Blocked":
                issues_detected.append({
                    "id": f"iss_{t['id']}_blk",
                    "category": "Blocked Task",
                    "task_id": t["id"],
                    "task_title": t["title"],
                    "current_assignee": curr_assignee,
                    "suggested_assignee": alt["name"],
                    "suggested_member_id": alt["id"],
                    "severity": "Critical",
                    "explanation": f"Task '{t['title']}' is Blocked due to hardware/resource or dependency constraints.",
                    "recommended_action": f"Reassign '{t['title']}' to {alt['name']} to pair-resolve the blocker and unlock downstream tasks.",
                })

            # 5: Tasks affected by dependencies
            deps = t.get("dependencies", [])
            impacted_by = [d for d in deps if d in blocked_or_delayed_titles]
            if impacted_by and status not in ("Completed",):
                issues_detected.append({
                    "id": f"iss_{t['id']}_dep",
                    "category": "Dependency Conflict",
                    "task_id": t["id"],
                    "task_title": t["title"],
                    "current_assignee": curr_assignee,
                    "suggested_assignee": alt["name"],
                    "suggested_member_id": alt["id"],
                    "severity": "Medium",
                    "explanation": f"Task '{t['title']}' depends on ({', '.join(impacted_by)}) which is currently Delayed/Blocked.",
                    "recommended_action": f"Reschedule '{t['title']}' start window by +2 Days until prerequisite '{impacted_by[0]}' clears.",
                })

        # 3 & 4: Overloaded or Unavailable team members
        for m in members:
            assigned_active = [
                t for t in tasks
                if (t.get("assigned_member_id") == m["id"] or t.get("assigned_member_name") == m["name"])
                and t.get("status") != "Completed"
            ]
            if int(m.get("current_workload", 0)) >= 85 and assigned_active:
                target_task = assigned_active[0]
                alt = next((c for c in available_candidates if c["id"] != m["id"]), fallback_candidate)
                issues_detected.append({
                    "id": f"iss_{m['id']}_ovr",
                    "category": "Overloaded Member",
                    "task_id": target_task["id"],
                    "task_title": target_task["title"],
                    "current_assignee": m["name"],
                    "suggested_assignee": alt["name"],
                    "suggested_member_id": alt["id"],
                    "severity": "High",
                    "explanation": f"{m['name']} is at {m.get('current_workload')}% workload ({m.get('availability')}). Risk of bottleneck on '{target_task['title']}'.",
                    "recommended_action": f"Offload '{target_task['title']}' from {m['name']} to {alt['name']} ({alt.get('current_workload', 50)}% workload).",
                })
            if m.get("availability") in ("Unavailable", "Busy") and int(m.get("availability_percent", 80)) <= 30 and assigned_active:
                target_task = assigned_active[0]
                alt = next((c for c in available_candidates if c["id"] != m["id"]), fallback_candidate)
                issues_detected.append({
                    "id": f"iss_{m['id']}_unav",
                    "category": "Unavailable Member",
                    "task_id": target_task["id"],
                    "task_title": target_task["title"],
                    "current_assignee": m["name"],
                    "suggested_assignee": alt["name"],
                    "suggested_member_id": alt["id"],
                    "severity": "Critical",
                    "explanation": f"{m['name']} is marked {m.get('availability')} ({m.get('availability_percent', 0)}% availability) while holding active task '{target_task['title']}'.",
                    "recommended_action": f"Immediately reassign '{target_task['title']}' to {alt['name']}.",
                })

        health = "On Track"
        if blocked > 0 or len(issues_detected) >= 3:
            health = "Critical"
        elif delayed > 0 or len(issues_detected) > 0:
            health = "At Risk"

        return {
            "mode": "monitor",
            "overall_health": health,
            "progress_percent": progress_pct,
            "counts": {
                "total": total,
                "completed": completed,
                "in_progress": in_progress,
                "pending": pending,
                "delayed": delayed,
                "blocked": blocked,
            },
            "issues_detected": issues_detected,
            "summary": (
                f"{completed} of {total} tasks completed ({progress_pct}% overall progress). "
                f"{len(issues_detected)} active conflict/delay advisories generated by S.H.I.E.L.D. Monitor."
            ),
            "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        }


orchestrator_agent = ShieldOrchestratorAgent()
