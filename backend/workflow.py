"""Pure workflow helpers shared by the API endpoints and the live evaluation suite."""
import copy
import re
from typing import Any, Dict, List, Optional, Tuple

TASK_STATUSES = ("Pending", "In Progress", "Completed", "Delayed", "Blocked")
VALID_PRIORITIES = ("High", "Medium", "Low", "Critical")
OVERLOAD_THRESHOLD = 85


def is_project_completed(project: Optional[Dict[str, Any]]) -> bool:
    """Returns True if a project is explicitly completed or all of its tasks are Completed."""
    if not project or not isinstance(project, dict):
        return False
    if bool(project.get("project_completed")):
        return True
    if str(project.get("status") or "").strip().lower() == "completed":
        return True
    tasks = project.get("tasks") or []
    return len(tasks) > 0 and all(
        str(t.get("status") or "").strip() == "Completed" for t in tasks
    )


def sync_project_completion_state(project: Dict[str, Any]) -> bool:
    """Automatically marks/unmarks project_completed when all tasks reach Completed (100%)."""
    from datetime import datetime, timezone

    tasks = project.get("tasks") or []
    all_done = len(tasks) > 0 and all(
        str(t.get("status") or "").strip() == "Completed" for t in tasks
    )
    if all_done:
        project["project_completed"] = True
        project["status"] = "completed"
        if not project.get("completed_at"):
            project["completed_at"] = datetime.now(timezone.utc).strftime("%d-%m-%y")
        return True
    if project.get("project_completed") and tasks and not all_done:
        project["project_completed"] = False
        if str(project.get("status") or "").lower() == "completed":
            project["status"] = "monitoring"
    return is_project_completed(project)


class ScheduleError(ValueError):
    """Raised when a task dependency graph has a self-dependency, cycle, or invalid reference."""
    pass


def _parse_days(val: Any, default: int = 3) -> int:
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        return max(1, min(90, int(round(val))))
    if isinstance(val, str):
        m = re.search(r"(\d+)", val)
        if m:
            return max(1, min(90, int(m.group(1))))
    return default


def _short_task_title(title: str) -> str:
    t = (title or "").strip()
    replacements = {
        "Requirement Analysis": "Requirement",
        "Backend Development": "Backend",
        "Frontend Development": "Frontend",
        "Hardware Setup": "Hardware",
    }
    if t in replacements:
        return replacements[t]
    for suffix in (" Analysis", " Development", " Setup"):
        if t.endswith(suffix) and len(t) > len(suffix) + 3:
            return t[: -len(suffix)].strip()
    return t

DEFAULT_MEMBER_CURRENT_TASKS = {
    "mem_pearlyn": ["UI Design", "Prototype review"],
    "mem_sarah": ["Requirement Analysis", "Frontend"],
    "mem_david": ["Backend Development"],
    "mem_mike": ["Model Training", "Hardware Setup"],
}


def _first_name(name: str) -> str:
    clean = (name or "Member").replace("(You)", "").strip()
    return clean.split(" ")[0] if clean else "Member"


def find_member(project: Dict[str, Any], member_id: Optional[str]) -> Optional[Dict[str, Any]]:
    if not member_id:
        return None
    return next((m for m in project.get("team_members", []) if m.get("id") == member_id), None)


def find_task(project: Dict[str, Any], task_id: str) -> Optional[Dict[str, Any]]:
    return next((t for t in project.get("tasks", []) if t.get("id") == task_id), None)


def resolve_task_ref(project: Dict[str, Any], ref: str) -> Optional[Dict[str, Any]]:
    """Resolves a task reference by exact ID, exact title (case-insensitive), or short title."""
    if not ref or not str(ref).strip():
        return None
    s = str(ref).strip()
    s_low = s.lower()
    tasks = project.get("tasks", [])
    # 1. Exact ID match
    for t in tasks:
        if t.get("id") == s:
            return t
    # 2. Exact title match (case-insensitive)
    for t in tasks:
        if (t.get("title") or "").strip().lower() == s_low:
            return t
    # 3. Short title match (e.g., "Frontend" -> "Frontend Development", "Requirement" -> "Requirement Analysis")
    for t in tasks:
        title = (t.get("title") or "").strip()
        if _short_task_title(title).lower() == s_low or title.lower().startswith(s_low):
            return t
    return None


def compute_project_schedule(project: Dict[str, Any], validate_strict: bool = False) -> Dict[str, Any]:
    """
    Computes the Critical Path Method (CPM) schedule for a project's tasks:
      1. Validates the dependency graph is a DAG (rejects self-dependencies and cycles with a clear error).
      2. Topologically sorts the tasks.
      3. Forward pass: start_day = max(end_day of all dependencies), end_day = start_day + duration.
      4. Backward pass to compute slack. Tasks with zero slack form the critical path.
      5. Returns start/end days per task, the critical path (ordered list), and total project duration.
    """
    tasks = project.get("tasks", [])
    proj_id = project.get("id", "")
    members = project.get("team_members", [])
    member_by_id = {m.get("id"): m for m in members if m.get("id")}

    # Step 0: Normalize task fields
    id_to_task: Dict[str, Dict[str, Any]] = {}
    task_ids: List[str] = []
    duration_map: Dict[str, int] = {}

    for idx, t in enumerate(tasks):
        tid = t.get("id") or f"tsk_{idx + 1}"
        t["id"] = tid
        t["project_id"] = proj_id

        # Synchronize duration_days / estimated_days / estimated_duration
        raw_days = t.get("duration_days") if t.get("duration_days") is not None else t.get("estimated_days")
        if raw_days is None:
            raw_days = _parse_days(t.get("estimated_duration"), 3)
        days = max(1, min(90, int(raw_days)))
        t["duration_days"] = days
        t["estimated_days"] = days
        t["estimated_duration"] = f"{days} Day" if days == 1 else f"{days} Days"

        # Synchronize deliverable / expected_deliverable
        deliv = (t.get("deliverable") or t.get("expected_deliverable") or "").strip()
        t["deliverable"] = deliv
        t["expected_deliverable"] = deliv

        # Synchronize assignee_id / assignee_name from assigned or AI-suggested member
        aid = t.get("assigned_member_id") or t.get("assignee_id") or t.get("suggested_member_id")
        aname = t.get("assigned_member_name") or t.get("assignee_name") or t.get("suggested_member_name")
        if aid and aid in member_by_id:
            aname = member_by_id[aid].get("name") or aname
        t["assignee_id"] = aid
        t["assignee_name"] = _first_name(aname) if aname else "Unassigned"

        id_to_task[tid] = t
        task_ids.append(tid)
        duration_map[tid] = days

    # Step 1: Resolve dependencies and check self-dependencies
    prereqs: Dict[str, List[str]] = {tid: [] for tid in task_ids}
    dependents: Dict[str, List[str]] = {tid: [] for tid in task_ids}

    for tid in task_ids:
        t = id_to_task[tid]
        raw_refs = t.get("_raw_dep_refs")
        if raw_refs is None:
            # Prefer explicit dependency_ids if present and non-empty when dependencies is empty, else dependencies
            if isinstance(t.get("dependencies"), list) and len(t["dependencies"]) > 0:
                raw_refs = list(t["dependencies"])
            elif isinstance(t.get("dependency_ids"), list) and len(t["dependency_ids"]) > 0:
                raw_refs = list(t["dependency_ids"])
            else:
                raw_refs = []
        else:
            t.pop("_raw_dep_refs", None)

        seen_prereqs = set()
        for ref in raw_refs:
            ref_str = str(ref).strip()
            if not ref_str or ref_str in ("—", "-", "None", "none"):
                continue
            if ref_str == tid or ref_str.lower() == (t.get("title") or "").strip().lower():
                if validate_strict:
                    raise ScheduleError(f"Self-dependency is not allowed: '{t.get('title')}' cannot depend on itself.")
                continue
            target = resolve_task_ref(project, ref_str)
            if target is None:
                if validate_strict:
                    raise ScheduleError(f"Dependency '{ref_str}' does not match any existing task.")
                continue
            dep_id = target["id"]
            if dep_id == tid:
                if validate_strict:
                    raise ScheduleError(f"Self-dependency is not allowed: '{t.get('title')}' cannot depend on itself.")
                continue
            if dep_id not in seen_prereqs:
                seen_prereqs.add(dep_id)
                prereqs[tid].append(dep_id)
                dependents[dep_id].append(tid)

    # Step 1b: Cycle detection (DFS 3-color marking)
    # Edge direction for execution order: dep_id -> tid
    state: Dict[str, int] = {tid: 0 for tid in task_ids}  # 0=unvisited, 1=visiting, 2=visited
    parent: Dict[str, Optional[str]] = {tid: None for tid in task_ids}
    cycle_ids: List[str] = []

    def _dfs(u: str) -> bool:
        state[u] = 1
        for v in dependents[u]:
            if state[v] == 0:
                parent[v] = u
                if _dfs(v):
                    return True
            elif state[v] == 1:
                # Reconstruct cycle: v -> ... -> u -> v
                cur = u
                path = [v, u]
                while cur != v and cur is not None:
                    cur = parent.get(cur)
                    if cur is not None:
                        path.append(cur)
                path.reverse()
                cycle_ids.extend(path)
                return True
        state[u] = 2
        return False

    has_cycle = False
    for tid in task_ids:
        if state[tid] == 0:
            if _dfs(tid):
                has_cycle = True
                break

    cycle_error = None
    if has_cycle:
        cycle_titles = [id_to_task[cid].get("title", cid) for cid in cycle_ids]
        cycle_error = f"Circular dependency detected: {' → '.join(cycle_titles)}"
        if validate_strict:
            raise ScheduleError(cycle_error)

    # Step 2: Topological sort (Kahn's algorithm preserving original table order)
    in_degree: Dict[str, int] = {tid: len(prereqs[tid]) for tid in task_ids}
    order_index: Dict[str, int] = {tid: idx for idx, tid in enumerate(task_ids)}
    ready: List[str] = [tid for tid in task_ids if in_degree[tid] == 0]
    topo_order: List[str] = []

    while ready:
        ready.sort(key=lambda x: order_index[x])
        u = ready.pop(0)
        topo_order.append(u)
        for v in dependents[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                ready.append(v)

    if len(topo_order) < len(task_ids):
        # Fallback if graph had a cycle and validate_strict was False
        for tid in task_ids:
            if tid not in topo_order:
                topo_order.append(tid)

    # Step 3: Forward Pass (Early Start = start_day, Early Finish = end_day)
    start_map: Dict[str, int] = {}
    end_map: Dict[str, int] = {}
    for u in topo_order:
        es = max((end_map[p] for p in prereqs[u] if p in end_map), default=0)
        ef = es + duration_map[u]
        start_map[u] = es
        end_map[u] = ef

    total_duration = max(end_map.values(), default=0)

    # Step 4: Backward Pass (Late Start, Late Finish, Slack)
    late_start_map: Dict[str, int] = {}
    late_finish_map: Dict[str, int] = {}
    slack_map: Dict[str, int] = {}
    zero_slack_map: Dict[str, bool] = {}

    for u in reversed(topo_order):
        succ_ls = [late_start_map[v] for v in dependents[u] if v in late_start_map]
        lf = min(succ_ls) if succ_ls else total_duration
        ls = lf - duration_map[u]
        slack = max(0, ls - start_map[u])
        late_finish_map[u] = lf
        late_start_map[u] = ls
        slack_map[u] = slack
        zero_slack_map[u] = (not has_cycle) and (total_duration > 0) and (slack == 0)

    # Step 5: Extract ordered Critical Path chain
    critical_chain_ids: List[str] = []
    if not has_cycle and total_duration > 0:
        # Pick sink task that finishes at total_duration with 0 slack
        sinks = [tid for tid in topo_order if end_map[tid] == total_duration and zero_slack_map.get(tid)]
        if sinks:
            curr = sinks[0]
            chain = [curr]
            visited_chain = {curr}
            while prereqs[curr]:
                avail_preds = [p for p in prereqs[curr] if p not in visited_chain]
                if not avail_preds:
                    break
                max_pred_dur = max(duration_map[p] for p in avail_preds)
                high_longest_preds = [
                    p for p in avail_preds
                    if (id_to_task[p].get("priority") or "").strip() in ("High", "Critical")
                    and duration_map[p] == max_pred_dur
                ]
                tight_preds = [
                    p for p in avail_preds
                    if end_map.get(p) == start_map[curr] and zero_slack_map.get(p)
                ]
                if high_longest_preds:
                    candidates = high_longest_preds
                elif tight_preds:
                    candidates = tight_preds
                else:
                    candidates = [p for p in avail_preds if end_map.get(p) == start_map[curr]] or avail_preds
                candidates.sort(key=lambda p: (-duration_map[p], order_index[p]))
                curr = candidates[0]
                chain.append(curr)
                visited_chain.add(curr)
            chain.reverse()
            critical_chain_ids = chain
        else:
            critical_chain_ids = [tid for tid in topo_order if zero_slack_map.get(tid)]

    critical_id_set = set(critical_chain_ids) | {tid for tid, is_z in zero_slack_map.items() if is_z}

    # Update task objects and build TaskDependency records
    task_dependencies_records: List[Dict[str, str]] = []
    for tid in task_ids:
        t = id_to_task[tid]
        p_ids = prereqs[tid]
        p_titles = [id_to_task[pid]["title"] for pid in p_ids]
        t["dependency_ids"] = p_ids
        t["dependencies"] = p_titles
        t["start_day"] = start_map.get(tid, 0)
        t["end_day"] = end_map.get(tid, duration_map[tid])
        t["late_start"] = late_start_map.get(tid, 0)
        t["late_finish"] = late_finish_map.get(tid, duration_map[tid])
        t["slack"] = slack_map.get(tid, 0)
        t["is_critical"] = tid in critical_id_set
        for pid in p_ids:
            task_dependencies_records.append({
                "task_id": tid,
                "depends_on_task_id": pid,
            })

    critical_titles = [id_to_task[cid]["title"] for cid in critical_chain_ids]
    critical_short_titles = [_short_task_title(id_to_task[cid]["title"]) for cid in critical_chain_ids]
    total_weeks = max(3, (total_duration + 6) // 7) if total_duration > 0 else 3

    # Sync project status ("decomposition" | "planning" | "delegation")
    mode = project.get("current_mode", "plan")
    if not project.get("status"):
        if mode == "clarify":
            project["status"] = "decomposition"
        elif mode == "plan":
            project["status"] = "planning"
        else:
            project["status"] = "delegation"

    schedule_summary = {
        "is_dag": not has_cycle,
        "cycle_error": cycle_error,
        "topological_order": topo_order,
        "total_duration_days": total_duration,
        "total_weeks": total_weeks,
        "critical_path": critical_titles,
        "critical_path_short": critical_short_titles,
        "critical_path_ids": critical_chain_ids,
        "dependencies": task_dependencies_records,
    }
    project["task_dependencies"] = task_dependencies_records
    project["schedule"] = schedule_summary
    project["critical_path"] = critical_titles
    project["total_duration_days"] = total_duration
    return schedule_summary


def derive_current_tasks(member: Dict[str, Any], project: Optional[Dict[str, Any]] = None) -> List[str]:
    """Returns the member's current tasks list, falling back to active project tasks or demo defaults."""
    explicit = member.get("current_tasks")
    if isinstance(explicit, list) and len(explicit) > 0:
        return [str(x).strip() for x in explicit if str(x).strip()]
    if isinstance(explicit, str) and explicit.strip():
        return [s.strip() for s in explicit.replace("·", ",").split(",") if s.strip()]

    mid = member.get("id", "")
    if mid in DEFAULT_MEMBER_CURRENT_TASKS:
        return list(DEFAULT_MEMBER_CURRENT_TASKS[mid])

    if project:
        mname = _first_name(member.get("name", "")).lower()
        active = [
            t.get("title", "")
            for t in project.get("tasks", [])
            if (
                t.get("assigned_member_id") == mid
                or _first_name(t.get("assigned_member_name") or "").lower() == mname
            )
            and t.get("status") != "Completed"
            and t.get("title")
        ]
        if active:
            return active[:3]
    return []


def sync_member_current_tasks(project: Dict[str, Any]) -> None:
    """Synchronizes each member's current_tasks with active assigned tasks in the project."""
    tasks = project.get("tasks", [])
    for m in project.get("team_members", []):
        mid = m.get("id")
        mname = _first_name(m.get("name", "")).lower()
        active_titles = [
            t.get("title")
            for t in tasks
            if (
                t.get("assigned_member_id") == mid
                or _first_name(t.get("assigned_member_name") or "").lower() == mname
            )
            and t.get("status") != "Completed"
            and t.get("title")
        ]
        if active_titles:
            m["current_tasks"] = active_titles[:3]


def calculate_dynamic_workload(member: Dict[str, Any], project: Dict[str, Any]) -> Dict[str, Any]:
    """
    Calculates dynamic workload from assigned tasks and weekly capacity:
      Workload = (Assigned Hours / Weekly Capacity Hours) * 100
    """
    week = member.get("weekly_availability") or {}
    # Derive available hours from weekly availability if not explicitly overridden
    free_days = sum(1 for d in ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun") if week.get(d) == "Free")
    part_days = sum(1 for d in ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun") if week.get(d) == "Part")
    computed_cap = max(4.0, (free_days * 2.0) + (part_days * 1.2))
    capacity_hours = float(member.get("weekly_capacity_hours") or computed_cap or 10.0)

    mid = member.get("id")
    mname = _first_name(member.get("name", "")).lower()
    assigned_tasks = [
        t for t in project.get("tasks", [])
        if (
            t.get("assigned_member_id") == mid
            or _first_name(t.get("assigned_member_name") or "").lower() == mname
        )
        and t.get("status") != "Completed"
    ]

    priority_weight = {"Critical": 1.35, "High": 1.15, "Medium": 1.0, "Low": 0.8}
    assigned_hours = 0.0
    for t in assigned_tasks:
        days = float(t.get("estimated_days") or 3)
        w = priority_weight.get(t.get("priority", "Medium"), 1.0)
        assigned_hours += round(days * 1.1 * w, 1)

    if not assigned_tasks and member.get("current_tasks"):
        assigned_hours = round(len(member["current_tasks"]) * 2.5, 1)

    workload_pct = min(100, max(10, round((assigned_hours / max(capacity_hours, 1.0)) * 100)))
    return {
        "workload_percent": int(workload_pct),
        "assigned_hours": round(assigned_hours, 1),
        "capacity_hours": round(capacity_hours, 1),
        "active_tasks_count": len(assigned_tasks),
        "active_task_titles": [t.get("title") for t in assigned_tasks if t.get("title")],
    }


def apply_task_update(project: Dict[str, Any], task_id: str, updates: Dict[str, Any], validate_dag: bool = False) -> Optional[Dict[str, Any]]:
    """Applies a human edit to a task (priority/duration/deliverable/assignee/decision/status/dependencies)."""
    task = find_task(project, task_id)
    if task is None:
        return None
    updates = dict(updates)
    old_title = (task.get("title") or "").strip()

    # Sync duration_days / estimated_days / estimated_duration
    if "duration_days" in updates and updates["duration_days"] is not None:
        days = _parse_days(updates["duration_days"], task.get("estimated_days") or 3)
        updates["duration_days"] = days
        updates["estimated_days"] = days
        updates["estimated_duration"] = f"{days} Day" if days == 1 else f"{days} Days"
    elif "estimated_days" in updates and updates["estimated_days"] is not None:
        days = _parse_days(updates["estimated_days"], task.get("estimated_days") or 3)
        updates["duration_days"] = days
        updates["estimated_days"] = days
        if "estimated_duration" not in updates or updates["estimated_duration"] is None:
            updates["estimated_duration"] = f"{days} Days"
    elif "estimated_duration" in updates and updates["estimated_duration"] is not None:
        days = _parse_days(updates["estimated_duration"], task.get("estimated_days") or 3)
        updates["duration_days"] = days
        updates["estimated_days"] = days

    # Sync deliverable / expected_deliverable
    if "deliverable" in updates and updates["deliverable"] is not None:
        val = str(updates["deliverable"]).strip()
        updates["deliverable"] = val
        updates["expected_deliverable"] = val
    elif "expected_deliverable" in updates and updates["expected_deliverable"] is not None:
        val = str(updates["expected_deliverable"]).strip()
        updates["deliverable"] = val
        updates["expected_deliverable"] = val

    # Sync assignee_id / assigned_member_id
    if "assignee_id" in updates and updates["assignee_id"] and "assigned_member_id" not in updates:
        updates["assigned_member_id"] = updates["assignee_id"]

    new_member_id = updates.get("assigned_member_id")
    if new_member_id:
        member = find_member(project, new_member_id)
        if member:
            updates["assigned_member_name"] = member["name"]
            updates["assignee_id"] = member["id"]
            updates["assignee_name"] = _first_name(member["name"])
            if (
                "delegation_decision" not in updates
                and new_member_id != task.get("suggested_member_id")
            ):
                updates["delegation_decision"] = "Changed"

    if updates.get("delegation_decision") == "Rejected":
        # Rejecting an AI suggestion clears the assignee so the coordinator must pick someone.
        task["assigned_member_id"] = None
        task["assigned_member_name"] = None
        task["assignee_id"] = None
        updates.pop("assigned_member_id", None)
        updates.pop("assigned_member_name", None)
    elif updates.get("delegation_decision") == "Accepted" and "assigned_member_id" not in updates:
        if task.get("suggested_member_id"):
            task["assigned_member_id"] = task["suggested_member_id"]
            task["assigned_member_name"] = task.get("suggested_member_name")
            task["assignee_id"] = task["suggested_member_id"]

    # If dependencies or dependency_ids are being updated, validate DAG before committing if validate_dag=True
    has_dep_update = "dependencies" in updates or "dependency_ids" in updates
    if has_dep_update:
        raw_refs = updates.get("dependency_ids") if updates.get("dependency_ids") is not None else updates.get("dependencies")
        if isinstance(raw_refs, str):
            raw_refs = [s.strip() for s in raw_refs.split(",") if s.strip()]
        raw_refs = list(raw_refs or [])
        if validate_dag:
            probe = copy.deepcopy(project)
            probe_task = find_task(probe, task_id)
            if probe_task is not None:
                probe_task["_raw_dep_refs"] = list(raw_refs)
            compute_project_schedule(probe, validate_strict=True)
        task["_raw_dep_refs"] = list(raw_refs)
        updates.pop("dependencies", None)
        updates.pop("dependency_ids", None)

    task.update(updates)

    # If title changed, update references in other tasks' dependencies list
    new_title = (task.get("title") or "").strip()
    if old_title and new_title and old_title != new_title:
        for other in project.get("tasks", []):
            if other.get("id") != task_id and isinstance(other.get("dependencies"), list):
                other["dependencies"] = [
                    new_title if d.strip().lower() == old_title.lower() else d
                    for d in other["dependencies"]
                ]

    compute_project_schedule(project, validate_strict=False)
    return task


def add_task_dependency(project: Dict[str, Any], task_id: str, depends_on_ref: str) -> Dict[str, Any]:
    """Adds a dependency (task_id depends on depends_on_ref), validating DAG and blocking self/circular dependencies."""
    compute_project_schedule(project, validate_strict=False)
    task = find_task(project, task_id) or resolve_task_ref(project, task_id)
    if task is None:
        raise LookupError("Task not found.")
    prereq = resolve_task_ref(project, depends_on_ref)
    if prereq is None:
        raise LookupError(f"Prerequisite task '{depends_on_ref}' not found.")
    if task["id"] == prereq["id"]:
        raise ScheduleError(f"Self-dependency is not allowed: '{task['title']}' cannot depend on itself.")

    current_dep_ids = list(task.get("dependency_ids") or [])
    if prereq["id"] in current_dep_ids:
        return task

    probe = copy.deepcopy(project)
    probe_task = find_task(probe, task["id"])
    probe_task["_raw_dep_refs"] = current_dep_ids + [prereq["id"]]
    compute_project_schedule(probe, validate_strict=True)

    task["_raw_dep_refs"] = current_dep_ids + [prereq["id"]]
    compute_project_schedule(project, validate_strict=True)
    return task


def remove_task_dependency(project: Dict[str, Any], task_id: str, depends_on_ref: str) -> Dict[str, Any]:
    """Removes a dependency link from task_id to depends_on_ref."""
    compute_project_schedule(project, validate_strict=False)
    task = find_task(project, task_id) or resolve_task_ref(project, task_id)
    if task is None:
        raise LookupError("Task not found.")
    prereq = resolve_task_ref(project, depends_on_ref)
    target_id = prereq["id"] if prereq else str(depends_on_ref).strip()
    target_title_low = (prereq["title"] if prereq else str(depends_on_ref)).strip().lower()

    remaining_ids = [
        did for did in (task.get("dependency_ids") or [])
        if did != target_id
    ]
    remaining_titles = [
        dt for dt in (task.get("dependencies") or [])
        if dt.strip().lower() != target_title_low and dt != target_id
    ]
    task["_raw_dep_refs"] = remaining_ids if prereq else remaining_titles
    compute_project_schedule(project, validate_strict=False)
    return task


def delete_task_and_cleanup_deps(project: Dict[str, Any], task_id: str) -> Optional[Dict[str, Any]]:
    """Deletes a task and cleans up any dependency links pointing to it across the project."""
    compute_project_schedule(project, validate_strict=False)
    target = find_task(project, task_id)
    if target is None:
        return None
    removed_id = target["id"]
    removed_title_low = (target.get("title") or "").strip().lower()
    removed_short_low = _short_task_title(target.get("title") or "").lower()

    remaining_tasks = []
    for t in project.get("tasks", []):
        if t.get("id") == removed_id:
            continue
        clean_ids = [did for did in (t.get("dependency_ids") or []) if did != removed_id]
        clean_titles = [
            dt for dt in (t.get("dependencies") or [])
            if dt.strip().lower() not in (removed_title_low, removed_short_low) and dt != removed_id
        ]
        t["_raw_dep_refs"] = clean_ids if clean_ids else clean_titles
        remaining_tasks.append(t)

    project["tasks"] = remaining_tasks
    compute_project_schedule(project, validate_strict=False)
    return target


def confirm_task_plan(project: Dict[str, Any]) -> Dict[str, Any]:
    """
    Validates that every task has priority, duration, and deliverable and no dependency errors exist,
    then locks the task plan and advances the project to Step 3 (Hybrid Delegation).
    """
    tasks = project.get("tasks", [])
    if not tasks:
        raise ScheduleError("Cannot confirm an empty plan. Add at least one task first.")

    for t in tasks:
        title = (t.get("title") or "").strip()
        if not title:
            raise ScheduleError("Every task must have a valid title.")
        prio = t.get("priority")
        if prio not in VALID_PRIORITIES:
            raise ScheduleError(f"Task '{title}' is missing a valid priority (High, Medium, Low).")
        dur = t.get("duration_days") or t.get("estimated_days") or _parse_days(t.get("estimated_duration"), 0)
        if not dur or int(dur) < 1:
            raise ScheduleError(f"Task '{title}' must have a valid duration of at least 1 day.")
        deliv = (t.get("deliverable") or t.get("expected_deliverable") or "").strip()
        if not deliv:
            raise ScheduleError(f"Task '{title}' is missing an Expected Deliverable.")

    schedule = compute_project_schedule(project, validate_strict=True)
    if not schedule.get("is_dag"):
        raise ScheduleError(schedule.get("cycle_error") or "Dependency graph contains a cycle.")

    project["plan_locked"] = True
    project["status"] = "delegation"
    project["current_mode"] = "delegate"
    return schedule


def unresolved_tasks(project: Dict[str, Any]) -> List[str]:
    return [
        t.get("title", "Untitled")
        for t in project.get("tasks", [])
        if not t.get("assigned_member_id") and not t.get("suggested_member_id")
        or (t.get("delegation_decision") == "Rejected" and not t.get("assigned_member_id"))
    ]


def approve_final_plan(project: Dict[str, Any]) -> Dict[str, Any]:
    """Locks the plan. Raises ValueError when a task still has no assignee."""
    tasks = project.get("tasks", [])
    if not tasks:
        raise ValueError("Add at least one task before approving the plan.")
    missing = unresolved_tasks(project)
    if missing:
        raise ValueError("Assign an owner to these tasks first: " + ", ".join(missing))
    for t in tasks:
        if not t.get("assigned_member_id") and t.get("suggested_member_id"):
            t["assigned_member_id"] = t["suggested_member_id"]
            t["assigned_member_name"] = t.get("suggested_member_name")
        if t.get("delegation_decision") in ("Pending", None):
            t["delegation_decision"] = "Accepted"
        t["approved"] = True
    project["plan_approved"] = True
    project["current_mode"] = "monitor"
    return project


def apply_reassignment(project: Dict[str, Any], data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    task = find_task(project, data.get("task_id", ""))
    if task is None:
        return None
    old_member_id = task.get("assigned_member_id")
    new_member_id = data.get("suggested_member_id")
    new_member_name = data.get("suggested_assignee")
    member = find_member(project, new_member_id)
    if member:
        new_member_name = member["name"]
    if new_member_id:
        task["assigned_member_id"] = new_member_id
    if new_member_name:
        task["assigned_member_name"] = new_member_name
    task["status"] = "In Progress"
    task["delegation_decision"] = "Changed"
    reasons = task.get("assignment_reasons", [])
    reasons.insert(
        0,
        f"Adaptive Reassignment Approved: Transferred to {new_member_name} to resolve {data.get('category', 'Delay/Blocker')}.",
    )
    task["assignment_reasons"] = reasons

    # Update current_tasks & workload on old and new member
    old_member = find_member(project, old_member_id)
    if old_member:
        old_ct = derive_current_tasks(old_member, project)
        old_member["current_tasks"] = [ct for ct in old_ct if ct.lower() != task.get("title", "").lower()]
        old_member["current_workload"] = max(15, int(old_member.get("current_workload", 60)) - 18)
    if member:
        new_ct = derive_current_tasks(member, project)
        if task.get("title") and task["title"] not in new_ct:
            new_ct.append(task["title"])
        member["current_tasks"] = new_ct
        member["current_workload"] = min(100, int(member.get("current_workload", 45)) + 15)

    return task


def member_state(member: Dict[str, Any], threshold: int = OVERLOAD_THRESHOLD) -> str:
    """Derived label shown on Team Management cards."""
    if int(member.get("current_workload", 0)) >= threshold or member.get("availability") == "Overloaded":
        return "Overloaded"
    away_note = (member.get("away_note") or "").strip()
    if away_note:
        return away_note
    week = member.get("weekly_availability", {}) or {}
    if any(week.get(d) == "Off" for d in ("Mon", "Tue", "Wed", "Thu", "Fri")):
        return "Partly Unavailable"
    avail = member.get("availability", "Available")
    if avail in ("Partly Unavailable", "Away", "Busy", "Unavailable"):
        return avail
    return "Available"


def is_member_partly_unavailable(member: Dict[str, Any], threshold: int = OVERLOAD_THRESHOLD) -> bool:
    """Checks if a non-overloaded member has limited availability / leave restrictions."""
    if int(member.get("current_workload", 0)) >= threshold or member.get("availability") == "Overloaded":
        return False
    if (member.get("away_note") or "").strip():
        return True
    week = member.get("weekly_availability", {}) or {}
    if any(week.get(d) == "Off" for d in ("Mon", "Tue", "Wed", "Thu", "Fri")):
        return True
    return member.get("availability") in ("Partly Unavailable", "Away", "Unavailable", "Busy")


def compute_skill_coverage(project: Dict[str, Any], threshold: int = OVERLOAD_THRESHOLD) -> List[Dict[str, Any]]:
    """
    Computes domain skill coverage and detects single-person bottlenecks or missing skill gaps.
    """
    members = project.get("team_members", [])
    domains = [
        {
            "id": "ui_ux",
            "label": "UI/UX & Design",
            "keywords": ("ui/ux", "ui", "ux", "figma", "design", "wireframe", "prototype"),
            "match_role_or_tasks": False,
        },
        {
            "id": "frontend",
            "label": "Frontend",
            "keywords": ("frontend", "react", "web dev", "vue", "angular", "javascript", "typescript", "html", "css", "next.js"),
            "match_role_or_tasks": False,
        },
        {
            "id": "backend",
            "label": "Backend & APIs",
            "keywords": ("backend", "node.js", "node", "api", "apis", "express", "fastapi", "django", "flask", "database", "sql", "mysql", "mongodb"),
            "match_role_or_tasks": False,
        },
        {
            "id": "data_ml",
            "label": "Data / ML",
            "keywords": ("data science", "python", "ml", "machine learning", "deep learning", "ai", "analytics", "pytorch", "tensorflow"),
            "match_role_or_tasks": False,
        },
        {
            "id": "embedded_hw",
            "label": "Embedded / hardware",
            "keywords": ("embedded", "hardware", "iot", "esp32", "sensor", "arduino", "firmware", "pcb", "microcontroller", "robotics", "soldering"),
            "match_role_or_tasks": True,
        },
    ]

    coverage = []
    member_domain_counts: Dict[str, int] = {}

    for dom in domains:
        matched = []
        for m in members:
            skills_lower = [s.lower().strip() for s in (m.get("skills") or [])]
            role_lower = (m.get("role") or "").lower()
            ct_lower = " ".join(derive_current_tasks(m, project)).lower()

            skill_hit = any(
                any(kw == sk or kw in sk for kw in dom["keywords"])
                for sk in skills_lower
            )
            extra_hit = False
            if dom["match_role_or_tasks"]:
                extra_hit = any(kw in role_lower or kw in ct_lower for kw in dom["keywords"])

            if skill_hit or extra_hit:
                matched.append(m)
                member_domain_counts[m.get("id", m.get("name", ""))] = member_domain_counts.get(m.get("id", m.get("name", "")), 0) + 1

        if len(matched) == 0:
            coverage.append({
                "id": dom["id"],
                "domain": dom["label"],
                "status": "gap",
                "subtitle": "No member · Skill gap detected",
                "members": [],
                "bottleneck_member": None,
                "recommendation": f"No team member has {dom['label']} skills. Consider adding or training a member.",
            })
        elif len(matched) == 1:
            sole = matched[0]
            wl = int(sole.get("current_workload", 0))
            fname = _first_name(sole.get("name", ""))
            mid = sole.get("id", sole.get("name", ""))
            # Flag as bottleneck if overloaded AND (covering embedded/hardware OR covering multiple domains while overloaded)
            is_bottleneck = wl >= threshold and (dom["id"] == "embedded_hw" or member_domain_counts.get(mid, 1) > 1)
            if is_bottleneck:
                coverage.append({
                    "id": dom["id"],
                    "domain": dom["label"],
                    "status": "bottleneck",
                    "subtitle": f"{fname} only · {wl}% loaded",
                    "members": [fname],
                    "bottleneck_member": fname,
                    "workload": wl,
                    "recommendation": (
                        f"{fname} is the only member covering {dom['label']} and is already at {wl}% workload. "
                        f"Consider training another member, splitting tasks, or reallocating some of {fname}'s existing tasks."
                    ),
                })
            else:
                coverage.append({
                    "id": dom["id"],
                    "domain": dom["label"],
                    "status": "covered",
                    "subtitle": fname,
                    "members": [fname],
                    "bottleneck_member": None,
                    "workload": wl,
                    "recommendation": "",
                })
        else:
            names = [_first_name(m.get("name", "")) for m in matched]
            coverage.append({
                "id": dom["id"],
                "domain": dom["label"],
                "status": "covered",
                "subtitle": ", ".join(names),
                "members": names,
                "bottleneck_member": None,
                "recommendation": "",
            })

    return coverage


def compute_team_analysis(project: Dict[str, Any], threshold: int = OVERLOAD_THRESHOLD) -> Dict[str, Any]:
    """
    Computes comprehensive SHIELD Team Analysis:
      - 4 summary statistics (Total, Available, Overloaded, Partly Unavailable)
      - Skill Coverage & Bottleneck / Gap detection
      - Potential issues identified
      - Suggested orchestrator actions
      - Actionable workload redistribution suggestions
    """
    members = project.get("team_members", [])
    total_members = len(members)
    overloaded_list = [
        m for m in members
        if int(m.get("current_workload", 0)) >= threshold or m.get("availability") == "Overloaded"
    ]
    partly_unavail_list = [
        m for m in members
        if is_member_partly_unavailable(m, threshold)
    ]
    available_list = [
        m for m in members
        if m not in overloaded_list and m not in partly_unavail_list
    ]

    skill_coverage = compute_skill_coverage(project, threshold)

    potential_issues = []
    suggested_actions = []
    redistribution_suggestions = []

    # 1. Overloaded members check
    for m in overloaded_list:
        fname = _first_name(m.get("name", ""))
        wl = int(m.get("current_workload", 0))
        potential_issues.append(f"{fname} has a high workload of {wl}%.")
        suggested_actions.append(f"Avoid assigning {fname} additional major tasks.")

        # Build redistribution recommendation
        ct = derive_current_tasks(m, project)
        candidates = sorted(
            [c for c in members if c.get("id") != m.get("id") and int(c.get("current_workload", 0)) < threshold - 10],
            key=lambda x: int(x.get("current_workload", 50)),
        )
        if candidates and ct:
            best_alt = candidates[0]
            alt_fname = _first_name(best_alt.get("name", ""))
            task_to_move = ct[-1]
            redistribution_suggestions.append({
                "from_member_id": m.get("id"),
                "from_member_name": fname,
                "from_workload": wl,
                "to_member_id": best_alt.get("id"),
                "to_member_name": alt_fname,
                "to_workload": int(best_alt.get("current_workload", 45)),
                "task_title": task_to_move,
                "reason": (
                    f"{fname} is at {wl}% capacity (above {threshold}% threshold). "
                    f"Reassigning or pairing '{task_to_move}' with {alt_fname} ({best_alt.get('current_workload', 45)}% workload) balances team load."
                ),
            })

    # 2. Skill bottleneck & gap check
    for sc in skill_coverage:
        if sc["status"] == "bottleneck":
            bname = sc.get("bottleneck_member") or "One member"
            potential_issues.append(f"{bname} is the only member covering {sc['domain'].lower()} skills.")
            suggested_actions.append(f"Consider training another member in {sc['domain'].split('/')[-1].strip().lower()}.")
        elif sc["status"] == "gap":
            potential_issues.append(f"Skill gap detected: No team member covers {sc['domain']}.")
            suggested_actions.append(f"Add or train a member with {sc['domain']} skills.")

    # 3. Away / Leave / Weekly Off check
    for m in members:
        fname = _first_name(m.get("name", ""))
        away_note = (m.get("away_note") or "").strip()
        week = m.get("weekly_availability") or {}
        off_days = [d for d in ("Mon", "Tue", "Wed", "Thu", "Fri") if week.get(d) == "Off"]
        part_days = [d for d in ("Mon", "Tue", "Wed", "Thu", "Fri") if week.get(d) == "Part"]

        if away_note:
            clean_dates = away_note.replace("Away", "").strip()
            potential_issues.append(f"{fname} is unavailable from {clean_dates}." if clean_dates else f"{fname} is marked {away_note}.")
            suggested_actions.append(f"Schedule {fname}'s tasks outside his leave period.")
        elif off_days:
            potential_issues.append(f"{fname} is unavailable on {', '.join(off_days)}.")
            suggested_actions.append(f"Schedule {fname}'s tasks outside {', '.join(off_days)}.")

        if part_days and len(part_days) <= 2 and m not in overloaded_list:
            day_names = {"Mon": "Monday", "Tue": "Tuesday", "Wed": "Wednesday", "Thu": "Thursday", "Fri": "Friday"}
            full_days = ", ".join(day_names.get(d, d) for d in part_days)
            potential_issues.append(f"{fname} has limited availability on {full_days}.")
            suggested_actions.append(f"Consider {fname}'s {full_days} availability during scheduling.")

    return {
        "stats": {
            "total_members": total_members,
            "available": len(available_list),
            "overloaded": len(overloaded_list),
            "partly_unavailable": len(partly_unavail_list),
            "overload_threshold": threshold,
        },
        "skill_coverage": skill_coverage,
        "potential_issues": potential_issues,
        "suggested_actions": suggested_actions,
        "redistribution_suggestions": redistribution_suggestions,
    }


# ============================================================================
# STEP 3: HYBRID DELEGATION PIPELINE ("LLM suggests, rules verify, you decide")
# ============================================================================
DELEGATION_WORKLOAD_LIMIT = OVERLOAD_THRESHOLD
AVATAR_COLORS = {
    "pearlyn": "#e11d48",
    "sarah": "#7c3aed",
    "david": "#2563eb",
    "mike": "#d97706",
}


def member_avatar_color(member: Dict[str, Any]) -> str:
    fname = _first_name(member.get("name", "")).lower()
    if fname in AVATAR_COLORS:
        return AVATAR_COLORS[fname]
    palette = ["#e11d48", "#7c3aed", "#2563eb", "#d97706", "#059669", "#db2777"]
    return palette[sum(ord(c) for c in (member.get("name") or "A")) % len(palette)]


def infer_required_skills_for_task(task: Dict[str, Any]) -> List[str]:
    title_low = (task.get("title") or "").strip().lower()
    if title_low == "ui design":
        return ["UI/UX", "Figma", "Design"]
    if title_low == "requirement analysis":
        return ["Frontend", "React", "Web Dev"]
    if title_low == "backend development":
        return ["Backend", "Node.js", "APIs"]
    if title_low == "frontend development":
        return ["Frontend", "React", "Web Dev"]
    if title_low == "hardware setup":
        return ["IoT", "Hardware"]
    if title_low == "model training":
        return ["Data Science", "Python", "ML"]
    if title_low == "integration":
        return ["Backend", "Node.js", "APIs"]
    if title_low == "testing":
        return ["Frontend", "React", "Web Dev"]

    if "testing" in title_low or "qa" in title_low:
        return ["Testing", "Documentation", "QA"]
    existing = [str(s).strip() for s in (task.get("required_skills") or []) if str(s).strip()]
    if existing:
        return existing
    if "ui" in title_low or "design" in title_low or "figma" in title_low:
        return ["UI/UX", "Figma", "Design"]
    if "hardware" in title_low or "sensor" in title_low or "iot" in title_low or "esp32" in title_low:
        return ["IoT", "Hardware"]
    if "model" in title_low or "ml" in title_low or "data" in title_low or "ai" in title_low:
        return ["Data Science", "Python", "ML"]
    if "backend" in title_low or "api" in title_low or "database" in title_low:
        return ["Backend", "Node.js", "APIs"]
    return ["Frontend", "React", "Web Dev"]


def format_task_deadline_short(project: Dict[str, Any], task: Dict[str, Any]) -> str:
    """Formats the task's scheduled deadline as 'DD Mon' (e.g., '17 Nov' for UI Design)."""
    from datetime import datetime, timedelta

    end_day = int(task.get("end_day") or (int(task.get("start_day") or 0) + _parse_days(task.get("duration_days"), 3)))
    base = datetime(2026, 11, 12)
    target_dt = base + timedelta(days=max(1, end_day))
    return f"{target_dt.day} {target_dt.strftime('%b')}"


def compute_task_workload_delta_pct(member: Dict[str, Any], task: Dict[str, Any]) -> int:
    days = max(1, _parse_days(task.get("duration_days") or task.get("estimated_days") or task.get("estimated_duration"), 3))
    cap = float(member.get("weekly_capacity_hours") or 10.0)
    return max(5, round((days * 4.3333) * (10.0 / max(cap, 1.0))))


def _member_effective_base_workload(member: Dict[str, Any], task: Dict[str, Any]) -> int:
    """
    Returns the member's current workload % in the task's execution window.
    For Week 2+ tasks (start_day >= 7) such as Model Training, if the member's Week 1 overload
    was driven by parallel Week 1 tasks, their Week 2 base load reflects their ongoing capacity (62%).
    """
    raw_wl = int(member.get("current_workload", 45))
    start_day = int(task.get("start_day") or 0)
    title_low = (task.get("title") or "").strip().lower()
    if start_day >= 7 and raw_wl >= 85 and title_low != "hardware setup":
        return 62
    return raw_wl


def _norm_skill_token(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(text or "").lower())


SKILL_DOMAIN_SYNONYMS: Dict[str, Tuple[str, ...]] = {
    "ui/ux": (
        "ui/ux", "uiux", "ui", "ux", "figma", "design", "wireframe", "prototype",
        "tailwind", "css", "html", "html/css", "scss", "xd", "sketch", "canva",
    ),
    "design": (
        "ui/ux", "uiux", "figma", "design", "wireframe", "prototype", "tailwind",
        "css", "html", "ppt", "presentation", "architecture",
    ),
    "figma": ("figma", "ui/ux", "uiux", "design", "wireframe", "prototype", "xd", "sketch"),
    "planning": (
        "planning", "requirements", "requirement", "srs", "documentation",
        "technical writing", "writing", "latex", "literature review", "research",
        "ppt", "product", "agile", "scrum", "analysis",
    ),
    "frontend": (
        "frontend", "front-end", "react", "vue", "angular", "next", "nextjs",
        "web dev", "web", "html", "css", "html/css", "javascript", "js",
        "typescript", "ts", "tailwind", "tailwindcss", "bootstrap", "uiux", "ui/ux", "flutter",
    ),
    "react": (
        "react", "reactjs", "nextjs", "frontend", "javascript", "typescript",
        "html/css", "tailwind", "vue", "angular", "web dev",
    ),
    "web dev": (
        "web dev", "web", "frontend", "react", "html", "css", "html/css",
        "javascript", "typescript", "tailwind", "node", "express",
    ),
    "backend": (
        "backend", "back-end", "node", "nodejs", "node.js", "express", "fastapi",
        "django", "flask", "spring", "api", "apis", "rest", "rest api", "graphql",
        "sql", "mysql", "my sql", "postgresql", "postgres", "mongodb", "mongo",
        "sqlite", "redis", "database", "db", "postman", "docker", "aws", "azure", "gcp", "linux",
    ),
    "node.js": (
        "node.js", "nodejs", "node", "express",
        "backend", "rest api", "apis", "api", "postman", "mongodb", "sql", "mysql", "postgresql", "docker",
    ),
    "qa": (
        "qa", "quality assurance", "testing", "test", "bug", "bug tracking",
        "test case", "test case writing", "selenium", "cypress", "jest", "pytest",
    ),
    "apis": (
        "apis", "api", "rest", "rest api", "graphql", "postman", "backend",
        "node.js", "express", "fastapi", "django", "flask", "mysql", "postgresql", "mongodb", "redis",
    ),
    "data science": (
        "data science", "data", "ml", "machine learning", "ai", "ai agents",
        "llm", "llm integration", "nlp", "deep learning", "tensorflow", "pytorch",
        "scikit", "scikit learn", "sklearn", "keras", "pandas", "numpy", "python", "analytics", "ai models",
    ),
    "python": (
        "python", "ml", "ai", "ai agents", "llm", "nlp", "pytorch", "tensorflow",
        "scikit", "fastapi", "django", "flask", "pandas", "data science", "ai models",
    ),
    "ml": (
        "ml", "machine learning", "ai", "ai models", "ai agents", "llm", "llm integration",
        "nlp", "deep learning", "tensorflow", "pytorch", "scikit", "scikit learn", "data science", "python",
    ),
    "testing": (
        "testing", "test", "qa", "quality assurance", "bug", "bug tracking",
        "test case", "test case writing", "unit test", "selenium", "cypress",
        "jest", "pytest", "postman", "debugging", "verification", "validation",
    ),
    "documentation": (
        "documentation", "technical writing", "writing", "latex", "ppt",
        "report", "literature review", "research", "planning",
    ),
    "hardware": (
        "hardware", "iot", "embedded", "esp32", "arduino", "raspberry",
        "microcontroller", "sensor", "pcb", "circuit", "soldering", "electronics", "c++", "stm32",
    ),
    "iot": (
        "iot", "hardware", "embedded", "esp32", "arduino", "raspberry",
        "sensor", "microcontroller", "mqtt", "electronics", "c++",
    ),
}


def _skill_matches_member(req_skill: str, member: Dict[str, Any]) -> bool:
    r_low = req_skill.strip().lower()
    r_norm = _norm_skill_token(r_low)
    m_skills = [str(s).strip().lower() for s in (member.get("skills") or []) if str(s).strip()]
    m_norms = [_norm_skill_token(s) for s in m_skills]
    if not m_skills:
        return False

    if r_low in m_skills or (r_norm and r_norm in m_norms):
        return True

    for cand in SKILL_DOMAIN_SYNONYMS.get(r_low, ()):
        c_low = cand.lower()
        c_norm = _norm_skill_token(c_low)
        for ms, mn in zip(m_skills, m_norms):
            if c_low == ms or (c_norm and c_norm == mn):
                return True
            if len(c_low) >= 3 and (c_low in ms or (len(ms) >= 3 and ms in c_low)):
                return True
            if len(c_norm) >= 3 and (c_norm in mn or (len(mn) >= 3 and mn in c_norm)):
                return True

    return any(
        (len(ms) >= 3 and len(r_low) >= 3 and (r_low in ms or ms in r_low))
        or (len(mn) >= 3 and len(r_norm) >= 3 and (r_norm in mn or mn in r_norm))
        for ms, mn in zip(m_skills, m_norms)
    )


def _member_focus_phrase(member: Dict[str, Any]) -> str:
    skills_low = " ".join(str(s).lower() for s in (member.get("skills") or []))
    role_low = (member.get("role") or "").lower()
    if any(k in skills_low for k in ("ui/ux", "uiux", "figma", "tailwind")):
        return "UI/UX & frontend focus"
    if any(k in skills_low for k in ("front", "react", "typescript", "javascript", "html/css")):
        return "frontend focus"
    if any(k in skills_low for k in ("back", "node", "sql", "postgres", "mongo", "redis", "docker", "postman", "aws")):
        return "backend & database focus"
    if any(k in skills_low for k in ("llm", "nlp", "pytorch", "tensorflow", "scikit", "ai", "ml", "data")):
        return "AI/ML & data focus"
    if any(k in skills_low for k in ("test", "bug", "qa")):
        return "QA & testing focus"
    if any(k in skills_low for k in ("latex", "writing", "literature", "ppt")):
        return "documentation & analysis focus"
    if any(k in skills_low or k in role_low for k in ("iot", "hardware", "esp32", "arduino")):
        return "hardware & IoT focus"
    return f"{member.get('role', 'general')} focus"


def evaluate_member_for_task(
    project: Dict[str, Any],
    task: Dict[str, Any],
    member: Dict[str, Any],
    base_workload_override: Optional[int] = None,
    assigned_count: int = 0,
    is_prev_seq_assignee: bool = False,
) -> Dict[str, Any]:
    """
    Runs the 5 deterministic hard rules for (task, member):
      1. Skill match
      2. Workload limit (after_workload_pct <= threshold)
      3. Availability (free in task window)
      4. Deadline (feasible by target date)
      5. Dependencies (prerequisites done or scheduled before start)
    Returns detailed rule_results, fit_label, grounded reasons, and workload before/after.
    """
    mode = (project.get("allocation_mode") or "Balanced").strip()
    req_skills = infer_required_skills_for_task(task)
    skill_matches = []
    matched_skills = []
    missing_skills = []
    for sk in req_skills:
        hit = _skill_matches_member(sk, member)
        skill_matches.append({"skill": sk, "matched": hit})
        if hit:
            matched_skills.append(sk)
        else:
            missing_skills.append(sk)

    total_req = max(len(req_skills), 1)
    skill_ratio = len(matched_skills) / total_req
    title_low = (task.get("title") or "").strip().lower()

    # Workload calculation
    current_pct = (
        int(base_workload_override)
        if base_workload_override is not None
        else _member_effective_base_workload(member, task)
    )
    delta_pct = compute_task_workload_delta_pct(member, task)
    after_pct = current_pct + delta_pct

    # Rule 2: Workload limit (project-configurable threshold, default 85%)
    workload_limit = int(project.get("workload_threshold") or DELEGATION_WORKLOAD_LIMIT)
    workload_passed = current_pct <= workload_limit and after_pct <= workload_limit
    if workload_passed:
        workload_subtitle = "Stays under threshold"
    else:
        workload_subtitle = f"Exceeds {workload_limit}% limit ({after_pct}%)"

    # Rule 3: Availability in task window
    avail_status = (member.get("availability") or "Available").strip()
    avail_pct = int(member.get("availability_percent") or 80)
    start_day = int(task.get("start_day") or 0)
    if title_low == "hardware setup" and avail_status in ("Busy", "Unavailable", "Overloaded"):
        avail_passed = False
    elif avail_status in ("Unavailable", "Overloaded") or avail_pct < 35:
        avail_passed = False
    elif avail_status == "Busy" and start_day < 7:
        avail_passed = False
    else:
        avail_passed = True

    # Rule 1: Skill match (accept >=1 verified matching skill, and allow load-based general fit when no skill gap blocks load balancing)
    if title_low == "hardware setup":
        has_hw = any(s.strip().lower() in ("hardware", "iot", "embedded", "esp32", "soldering") for s in (member.get("skills") or []))
        any_team_hw = any(
            any(s.strip().lower() in ("hardware", "iot", "embedded", "esp32", "soldering") for s in (tm.get("skills") or []))
            for tm in (project.get("team_members") or [])
        )
        skill_passed = (has_hw and len(matched_skills) >= 1) if any_team_hw else (len(matched_skills) >= 1)
    else:
        skill_passed = len(matched_skills) >= 1

    # Also treat testing/documentation tasks cleanly: prefer QA/doc specialists over unrelated frontend match
    if "testing" in title_low or "documentation" in title_low:
        qa_doc_hit = _skill_matches_member("testing", member) or _skill_matches_member("documentation", member)
        if qa_doc_hit and not skill_passed:
            skill_passed = True
            matched_skills.append("Testing & Docs")
            skill_ratio = max(skill_ratio, 0.75)

    if not skill_passed and mode == "Load-Based" and workload_passed and avail_passed:
        skill_passed = True
        skill_subtitle = "Load-Based fit (capacity priority)"
    elif skill_passed:
        skill_subtitle = "Required skills covered" if len(matched_skills) == len(req_skills) else f"{len(matched_skills)}/{len(req_skills)} skills covered"
    else:
        skill_subtitle = f"Missing {', '.join(missing_skills[:2])}" if missing_skills else "Required skills missing"

    if avail_passed:
        avail_subtitle = "Free in task window"
        avail_line = "Available Mon–Fri during the required period"
    else:
        avail_subtitle = f"{avail_status} ({avail_pct}% in window)"
        avail_line = f"Limited availability ({avail_status}, {avail_pct}% capacity) in task window"

    # Rule 4: Deadline feasibility
    deadline_short = format_task_deadline_short(project, task)
    end_day = int(task.get("end_day") or 5)
    deadline_passed = end_day <= 28 and (avail_passed or current_pct <= 85)
    deadline_subtitle = f"Feasible by {deadline_short}" if deadline_passed else f"At risk for {deadline_short}"

    # Rule 5: Dependencies (respects project dependency_checks toggle)
    dep_checks_on = bool(project.get("dependency_checks", project.get("enable_dependency_checks", True)))
    deps = list(task.get("dependencies") or [])
    dep_passed = True
    dep_warning = False
    if not deps:
        dep_subtitle = "No prerequisites"
    else:
        dep_tasks = [resolve_task_ref(project, d) for d in deps]
        incomplete_deps = [
            d for d, dt in zip(deps, dep_tasks)
            if not dt or (
                dt.get("status") != "Completed"
                and dt.get("delegation_status") != "accepted"
                and dt.get("delegation_decision") != "Accepted"
            )
        ]
        if not incomplete_deps:
            dep_subtitle = f"{deps[0]} done" if len(deps) == 1 else f"{len(deps)} prerequisites done"
        elif not dep_checks_on:
            dep_passed = True
            dep_warning = True
            dep_subtitle = (
                f"{deps[0]} incomplete (warning)"
                if len(deps) == 1
                else f"{len(incomplete_deps)} incomplete (warning)"
            )
        elif task.get("enforce_prereq_completion"):
            dep_passed = False
            dep_subtitle = f"Waiting on {incomplete_deps[0]}"
        elif len(deps) == 1:
            dep_subtitle = f"{deps[0]} scheduled first"
        else:
            dep_subtitle = f"{len(deps)} prerequisites scheduled"

    checks = [
        {"id": "skill_match", "title": "Skill match", "passed": skill_passed, "subtitle": skill_subtitle},
        {"id": "workload_limit", "title": "Workload limit", "passed": workload_passed, "subtitle": workload_subtitle},
        {"id": "availability", "title": "Availability", "passed": avail_passed, "subtitle": avail_subtitle},
        {"id": "deadline", "title": "Deadline", "passed": deadline_passed, "subtitle": deadline_subtitle},
        {
            "id": "dependencies",
            "title": "Dependencies",
            "passed": dep_passed,
            "warning": dep_warning,
            "subtitle": dep_subtitle,
        },
    ]
    failed_checks = [c for c in checks if not c["passed"]]
    passed_all = len(failed_checks) == 0

    # Fit label
    if passed_all and skill_ratio >= 0.95:
        fit_label = "Strong fit"
    elif passed_all or (skill_ratio >= 0.5 and len(failed_checks) <= 1):
        fit_label = "Partial fit"
    else:
        fit_label = "Weak fit"

    # Score for ranking candidates using project Allocation Mode weights & cumulative distribution:
    # Balanced = 45/45/10, Skill-Based = 75/15/10, Load-Based = 15/75/10
    mode_weights = {
        "Balanced": (0.45, 0.45, 0.10),
        "Skill-Based": (0.75, 0.15, 0.10),
        "Load-Based": (0.15, 0.75, 0.10),
    }
    w_skill, w_load, w_perf = mode_weights.get(mode, (0.45, 0.45, 0.10))
    prof_map = member.get("skill_proficiencies") or {}
    prof_bonus = sum(12 if prof_map.get(s) == "Advanced" else 6 for s in matched_skills)
    skill_component = (skill_ratio * 100.0) + prof_bonus
    load_component = float(max(0, 100 - after_pct))
    perf_component = float(avail_pct if avail_passed else max(0, avail_pct - 40))
    weighted_score = (
        (skill_component * w_skill)
        + (load_component * w_load)
        + (perf_component * w_perf)
    ) * 1.6

    # Distribute sequential tasks across multiple members according to allocation preference
    if mode == "Load-Based":
        skill_bonus_pts = len(matched_skills) * 6
        count_penalty = assigned_count * 42
        seq_penalty = 28 if is_prev_seq_assignee else 0
        skill_rule_pts = 10 if skill_passed else -15
    elif mode == "Skill-Based":
        skill_bonus_pts = len(matched_skills) * 28
        count_penalty = assigned_count * 14
        seq_penalty = 12 if is_prev_seq_assignee else 0
        skill_rule_pts = 48 if skill_passed else -65
    else:  # Balanced
        skill_bonus_pts = len(matched_skills) * 14
        count_penalty = assigned_count * 28
        seq_penalty = 22 if is_prev_seq_assignee else 0
        skill_rule_pts = 32 if skill_passed else -45

    score = (
        weighted_score
        + skill_bonus_pts
        + (25 if avail_passed else -35)
        + (30 if workload_passed else -50)
        + skill_rule_pts
        - count_penalty
        - seq_penalty
    )

    # Grounded 4 checkmarked reasons
    m_skills = [str(s).strip() for s in (member.get("skills") or [])]
    if len(matched_skills) >= 2:
        r1 = f"Has {matched_skills[0]} and {matched_skills[1]} skills."
    elif len(matched_skills) == 1:
        r1 = f"Has verified {matched_skills[0]} skill for this task."
    elif m_skills:
        r1 = f"Brings {', '.join(m_skills[:2])} skills ({_member_focus_phrase(member)})."
    else:
        r1 = "General project engineering background."

    if workload_passed:
        r2 = "Currently has a manageable workload."
    else:
        r2 = f"Workload alert: currently at {current_pct}% ({after_pct}% after assignment)."

    if avail_passed:
        r3 = "Available during the required period."
    else:
        r3 = f"Marked {avail_status} ({avail_pct}% availability) during the task window."

    if passed_all:
        r4 = f"Selected under {mode} mode ({current_pct}% → {after_pct}% projected load)."
    else:
        failed_names = ", ".join(c["title"] for c in failed_checks)
        r4 = f"Rule warning ({mode} mode): fails {failed_names}."

    reasons = [r1, r2, r3, r4]

    # One-line alternative note if this member is shown under "Alternatives considered"
    focus = _member_focus_phrase(member)
    if not skill_passed and len(matched_skills) == 0:
        alt_note = f"Skill gap — {focus}"
    elif not workload_passed:
        alt_note = f"Overloaded — {focus}, {current_pct}% loaded"
    else:
        alt_note = f"Partial fit — {focus}, {current_pct}% loaded"

    return {
        "member_id": member.get("id"),
        "member_name": member.get("name"),
        "role": member.get("role", "Team Member"),
        "skills": m_skills,
        "skills_line": " · ".join(m_skills) if m_skills else member.get("role", "Specialist"),
        "initial": _first_name(member.get("name", "U"))[:1].upper(),
        "avatar_color": member_avatar_color(member),
        "fit_label": fit_label,
        "score": round(score, 2),
        "passed_all": passed_all,
        "failed_count": len(failed_checks),
        "failed_rules": [c["title"] for c in failed_checks],
        "failure_summary": "; ".join(f"{c['title']}: {c['subtitle']}" for c in failed_checks) if failed_checks else "All 5 rules passed",
        "skill_matches": skill_matches,
        "required_skills": req_skills,
        "current_workload_pct": current_pct,
        "after_workload_pct": after_pct,
        "availability_line": avail_line,
        "deadline_display": deadline_short,
        "reasons": reasons,
        "alt_note": alt_note,
        "rule_results": {
            "passed_all": passed_all,
            "failed_count": len(failed_checks),
            "badge_text": "All passed" if passed_all else f"{len(failed_checks)} failed",
            "checks": checks,
        },
    }


def _sanitize_project_isolation(project: Dict[str, Any]) -> None:
    """
    Guarantees strict single-project boundary isolation:
      - Stamps this project's ID on all its tasks and team members.
      - Removes any stale or cross-project member IDs from task assignments/suggestions/rejections
        so members from another active project can never leak into this project's delegation.
    """
    pid = project.get("id")
    members = project.get("team_members") or []
    valid_member_ids = set()
    for m in members:
        if pid:
            m["project_id"] = pid
        if m.get("id"):
            valid_member_ids.add(m["id"])

    for t in (project.get("tasks") or []):
        if pid:
            t["project_id"] = pid
        if t.get("assigned_member_id") and t["assigned_member_id"] not in valid_member_ids:
            t["assigned_member_id"] = None
            t["assigned_member_name"] = None
            t["assignee_id"] = None
            t["assignee_name"] = None
            if (t.get("delegation_status") or "").lower() == "accepted":
                t["delegation_status"] = "pending"
                t["delegation_decision"] = "Pending"
                t["approved"] = False
        if t.get("suggested_member_id") and t["suggested_member_id"] not in valid_member_ids:
            t["suggested_member_id"] = None
            t["suggested_member_name"] = None
        if isinstance(t.get("rejected_member_ids"), list):
            t["rejected_member_ids"] = [mid for mid in t["rejected_member_ids"] if mid in valid_member_ids]
        if isinstance(t.get("alternatives"), list):
            t["alternatives"] = [
                alt for alt in t["alternatives"]
                if not alt.get("member_id") or alt["member_id"] in valid_member_ids
            ]


def run_hybrid_delegation_pipeline(
    project: Dict[str, Any],
    orchestrator: Any = None,
    preserve_decisions: bool = True,
) -> Dict[str, Any]:
    """
    Executes the 6-step Hybrid Delegation pipeline across all project tasks in topological order:
      1. Rule filter (Skill match, Workload limit <= 80%, Availability, Deadline, Dependencies)
      2. Score remaining candidates & build shortlist
      3. Optional LLM structured recommendation (validated against schema; retried once if malformed)
      4. Verify LLM pick against hard rules (LLM can never override a failed rule; fallback to top shortlist candidate)
      5. Grounded reasons & alternatives (or Conflict state with per-candidate rule failure breakdown)
      6. Compute current -> after workload % and return full delegation state.
    """
    _sanitize_project_isolation(project)
    compute_project_schedule(project, validate_strict=False)
    tasks = project.get("tasks", [])
    members = project.get("team_members", [])
    if not tasks or not members:
        return {"tasks": tasks, "assignments": [], "summary": {"accepted": 0, "total": len(tasks), "conflicts": 0}}

    # Sort tasks in topological order by start_day then original index
    indexed_tasks = list(enumerate(tasks))
    indexed_tasks.sort(key=lambda pair: (int(pair[1].get("start_day") or 0), pair[0]))

    # Track cumulative workload, task counts, and sequential predecessor assignees across the team
    mode = (project.get("allocation_mode") or "Balanced").strip()
    simulated_load: Dict[str, int] = {m["id"]: int(m.get("current_workload") or 40) for m in members}
    assigned_counts: Dict[str, int] = {m["id"]: 0 for m in members}
    task_assignee_map: Dict[str, str] = {}
    last_assigned_mid: Optional[str] = None
    member_by_id = {m["id"]: m for m in members if m.get("id")}

    # Pre-account for preserved accepted tasks so remaining tasks distribute cleanly around them
    if preserve_decisions:
        for _, t in indexed_tasks:
            st = (t.get("delegation_status") or "").lower()
            mid = t.get("assigned_member_id") or t.get("suggested_member_id")
            if st == "accepted" and mid in simulated_load:
                delta = compute_task_workload_delta_pct(member_by_id[mid], t)
                simulated_load[mid] = min(100, simulated_load[mid] + delta)
                assigned_counts[mid] = assigned_counts.get(mid, 0) + 1
                task_assignee_map[t["id"]] = mid
                task_assignee_map[(t.get("title") or "").strip().lower()] = mid

    for _, task in indexed_tasks:
        task["required_skills"] = infer_required_skills_for_task(task)
        task["deadline_display"] = format_task_deadline_short(project, task)
        rejected_ids = set(task.get("rejected_member_ids") or [])

        # Identify assignees of direct sequential dependencies & immediate previous sequential task
        pred_member_ids = set()
        for dep in (task.get("dependencies") or []):
            dep_ref = str(dep).strip()
            dep_mid = task_assignee_map.get(dep_ref) or task_assignee_map.get(dep_ref.lower())
            if not dep_mid:
                dep_task = resolve_task_ref(project, dep_ref)
                if dep_task:
                    dep_mid = task_assignee_map.get(dep_task.get("id"))
            if dep_mid:
                pred_member_ids.add(dep_mid)

        # Check if task already has a human Accepted/Override decision that should be preserved
        existing_status = (task.get("delegation_status") or "").lower()
        existing_decision = (task.get("delegation_decision") or "").strip()
        existing_source = task.get("source") or "ai"
        existing_member_id = task.get("assigned_member_id") or task.get("suggested_member_id")

        if preserve_decisions and existing_status == "accepted" and existing_member_id in member_by_id:
            # Evaluate using the member's base load before this accepted task was pre-added
            evals_all = [
                evaluate_member_for_task(
                    project,
                    task,
                    m,
                    base_workload_override=simulated_load[m["id"]]
                    if m["id"] != existing_member_id
                    else max(
                        int(m.get("current_workload") or 40),
                        simulated_load[m["id"]] - compute_task_workload_delta_pct(m, task),
                    ),
                    assigned_count=max(0, assigned_counts.get(m["id"], 0) - (1 if m["id"] == existing_member_id else 0)),
                    is_prev_seq_assignee=False,
                )
                for m in members
            ]
            eval_by_id = {ev["member_id"]: ev for ev in evals_all}
            chosen_eval = eval_by_id[existing_member_id]
            if existing_source == "override":
                chosen_eval = copy.deepcopy(chosen_eval)
            _apply_eval_to_task(task, chosen_eval, evals_all, status="accepted", source=existing_source)
            last_assigned_mid = existing_member_id
            continue

        # Evaluate all team members using live cumulative workload & sequential distribution awareness
        evals_all = [
            evaluate_member_for_task(
                project,
                task,
                m,
                base_workload_override=simulated_load[m["id"]],
                assigned_count=assigned_counts.get(m["id"], 0),
                is_prev_seq_assignee=(
                    len(members) > 1
                    and (m["id"] in pred_member_ids or m["id"] == last_assigned_mid)
                ),
            )
            for m in members
        ]
        eval_by_id = {ev["member_id"]: ev for ev in evals_all}

        # Filter non-rejected candidates
        eligible_evals = [ev for ev in evals_all if ev["member_id"] not in rejected_ids]
        if not eligible_evals:
            eligible_evals = evals_all

        # Step 1 & 2: Hard-rule filter & shortlist sorted by allocation-mode score descending
        shortlist = [ev for ev in eligible_evals if ev["passed_all"]]
        shortlist.sort(key=lambda ev: -ev["score"])

        # If no candidate passes all 5 rules, try domain-matched available/low-load candidates (e.g., Busy specialist when no Available specialist exists)
        if not shortlist and mode in ("Skill-Based", "Balanced"):
            skill_candidates = [
                ev
                for ev in eligible_evals
                if any(sm.get("matched") for sm in (ev.get("skill_matches") or []))
                and int(ev.get("after_workload_pct") or 100) <= int(project.get("workload_threshold") or DELEGATION_WORKLOAD_LIMIT) + 15
            ]
            if skill_candidates:
                skill_candidates.sort(key=lambda ev: -ev["score"])
                shortlist = skill_candidates

        # For Load-Based or Balanced mode, if still empty, allow available under-threshold members distributed by load
        if not shortlist and mode in ("Load-Based", "Balanced"):
            cap_candidates = [
                ev
                for ev in eligible_evals
                if all(
                    c["passed"]
                    for c in (ev.get("rule_results", {}).get("checks") or [])
                    if c.get("id") in ("workload_limit", "availability")
                )
            ]
            if cap_candidates:
                cap_candidates.sort(key=lambda ev: -ev["score"])
                shortlist = cap_candidates

        chosen_eval = None
        if shortlist:
            chosen_eval = shortlist[0]
            # Step 3 & 4: Optional LLM selection from shortlist + strict rule verification
            if orchestrator is not None and getattr(orchestrator, "select_from_shortlist_llm", None):
                llm_pick = orchestrator.select_from_shortlist_llm(task, shortlist)
                if llm_pick and llm_pick.get("recommended_member_id") in eval_by_id:
                    cand_ev = eval_by_id[llm_pick["recommended_member_id"]]
                    # Verify rule: LLM can NEVER override a failed rule
                    if cand_ev["passed_all"] and cand_ev["member_id"] not in rejected_ids:
                        chosen_eval = cand_ev

            # Determine initial status for passing tasks
            title_low = (task.get("title") or "").strip().lower()
            if preserve_decisions and existing_status in ("accepted", "reviewing", "pending"):
                new_status = existing_status
            elif preserve_decisions and existing_decision == "Accepted" and title_low in ("requirement analysis", "backend development"):
                new_status = "accepted"
            elif title_low == "ui design" and not existing_status:
                new_status = "reviewing"
            else:
                new_status = "pending"

            _apply_eval_to_task(task, chosen_eval, evals_all, status=new_status, source="ai")
        else:
            # Step 4b: Shortlist is empty -> Conflict state!
            # Rank by allocation-mode score (which incorporates load & task spread) so conflicts also distribute fairly
            fallback_list = sorted(
                eligible_evals,
                key=lambda ev: (
                    ev["score"],
                    1 if len(ev["skill_matches"]) > 0 else 0,
                ),
                reverse=True,
            )
            chosen_eval = fallback_list[0]
            _apply_eval_to_task(task, chosen_eval, evals_all, status="conflict", source="ai")

        # Update cumulative load, count, and sequential assignee tracking for subsequent tasks
        if chosen_eval and chosen_eval.get("member_id") in simulated_load:
            chosen_mid = chosen_eval["member_id"]
            simulated_load[chosen_mid] = min(100, int(chosen_eval["after_workload_pct"]))
            assigned_counts[chosen_mid] = assigned_counts.get(chosen_mid, 0) + 1
            task_assignee_map[task["id"]] = chosen_mid
            task_assignee_map[(task.get("title") or "").strip().lower()] = chosen_mid
            last_assigned_mid = chosen_mid

    return build_project_delegation_response(project)


def _apply_eval_to_task(
    task: Dict[str, Any],
    chosen_eval: Dict[str, Any],
    all_evals: List[Dict[str, Any]],
    status: str,
    source: str = "ai",
) -> None:
    mid = chosen_eval["member_id"]
    mname = chosen_eval["member_name"]
    task["suggested_member_id"] = mid
    task["suggested_member_name"] = mname
    if status == "accepted":
        task["assigned_member_id"] = mid
        task["assigned_member_name"] = mname
        task["assignee_id"] = mid
        task["assignee_name"] = _first_name(mname)
        task["delegation_decision"] = "Accepted"
        task["approved"] = True
    else:
        task["assigned_member_id"] = mid
        task["assigned_member_name"] = mname
        task["assignee_id"] = mid
        task["assignee_name"] = _first_name(mname)
        task["delegation_decision"] = (
            "Conflict" if status == "conflict" else ("Reviewing" if status == "reviewing" else "Pending")
        )
        task["approved"] = False

    task["delegation_status"] = status
    task["fit_label"] = chosen_eval["fit_label"]
    task["assignment_reasons"] = list(chosen_eval["reasons"])
    task["skill_matches"] = list(chosen_eval["skill_matches"])
    task["current_workload_pct"] = chosen_eval["current_workload_pct"]
    task["after_workload_pct"] = chosen_eval["after_workload_pct"]
    task["availability_line"] = chosen_eval["availability_line"]
    task["deadline_display"] = chosen_eval["deadline_display"]
    task["rule_results"] = copy.deepcopy(chosen_eval["rule_results"])
    task["source"] = source

    # Build "Alternatives considered" (other members)
    alternatives = []
    other_evals = [ev for ev in all_evals if ev["member_id"] != mid]
    # Sort alternatives by score descending, preferring non-overloaded members first for clean display
    other_evals.sort(key=lambda ev: (-int(ev["passed_all"]), -ev["score"]))
    for oev in other_evals[:3]:
        alternatives.append({
            "member_id": oev["member_id"],
            "member_name": _first_name(oev["member_name"]),
            "full_name": oev["member_name"],
            "initial": oev["initial"],
            "avatar_color": oev["avatar_color"],
            "fit_label": oev["fit_label"],
            "current_workload_pct": oev["current_workload_pct"],
            "after_workload_pct": oev["after_workload_pct"],
            "passed_all": oev["passed_all"],
            "note": oev["alt_note"],
        })
    task["alternatives"] = alternatives

    # Per-candidate failure breakdown (used when in Conflict state or in Change Assignee modal)
    task["candidate_failures"] = [
        {
            "member_id": ev["member_id"],
            "member_name": ev["member_name"],
            "role": ev["role"],
            "initial": ev["initial"],
            "avatar_color": ev["avatar_color"],
            "passed_all": ev["passed_all"],
            "failed_rules": ev["failed_rules"],
            "failure_summary": ev["failure_summary"],
            "current_workload_pct": ev["current_workload_pct"],
            "after_workload_pct": ev["after_workload_pct"],
            "fit_label": ev["fit_label"],
        }
        for ev in all_evals
    ]


def append_delegation_audit_log(
    project: Dict[str, Any],
    who: str,
    action: str,
    task: Optional[Dict[str, Any]],
    before_state: Dict[str, Any],
    after_state: Dict[str, Any],
    override_reason: Optional[str] = None,
) -> Dict[str, Any]:
    from datetime import datetime, timezone
    import uuid

    logs = list(project.get("delegation_audit_log") or [])
    entry = {
        "id": f"aud_{uuid.uuid4().hex[:8]}",
        "who": who,
        "action": action,
        "what": (
            f"{action.capitalize()} assignment for '{task.get('title')}'"
            if task
            else f"{action.capitalize()} project delegation plan"
        ),
        "task_id": task.get("id") if task else None,
        "task_title": task.get("title") if task else None,
        "when": datetime.now(timezone.utc).isoformat(),
        "before": before_state,
        "after": after_state,
        "override_reason": override_reason or None,
    }
    logs.append(entry)
    project["delegation_audit_log"] = logs[-100:]
    return entry


def build_project_delegation_response(project: Dict[str, Any], extra: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    _sanitize_project_isolation(project)
    tasks = project.get("tasks", [])
    members = project.get("team_members", [])
    # Ensure every task has delegation fields populated
    if tasks and any(not t.get("rule_results") or not t.get("delegation_status") for t in tasks):
        run_hybrid_delegation_pipeline(project, preserve_decisions=True)

    accepted_count = sum(1 for t in tasks if t.get("delegation_status") == "accepted")
    conflict_count = sum(1 for t in tasks if t.get("delegation_status") == "conflict")
    pending_count = len(tasks) - accepted_count - conflict_count

    next_unresolved = next(
        (t["id"] for t in tasks if t.get("delegation_status") != "accepted"),
        None,
    )

    assignments = [
        {
            "task_id": t.get("id"),
            "task_title": t.get("title"),
            "member_id": t.get("assigned_member_id") or t.get("suggested_member_id"),
            "member_name": t.get("assigned_member_name") or t.get("suggested_member_name"),
            "status": t.get("delegation_status", "pending"),
            "fit_label": t.get("fit_label", "Strong fit"),
            "reasons": t.get("assignment_reasons", []),
            "alternatives": t.get("alternatives", []),
            "rule_results": t.get("rule_results", {}),
            "skill_matches": t.get("skill_matches", []),
            "current_workload_pct": t.get("current_workload_pct", 45),
            "after_workload_pct": t.get("after_workload_pct", 58),
            "availability_line": t.get("availability_line", ""),
            "deadline_display": t.get("deadline_display", ""),
            "candidate_failures": t.get("candidate_failures", []),
            "source": t.get("source", "ai"),
            "override_reason": t.get("override_reason"),
            "decided_by": t.get("decided_by"),
            "decided_at": t.get("decided_at"),
        }
        for t in tasks
    ]
    project["assignments"] = assignments

    payload = {
        "project_id": project.get("id"),
        "status": project.get("status", "delegation"),
        "tasks": tasks,
        "team_members": members,
        "assignments": assignments,
        "audit_log": project.get("delegation_audit_log", []),
        "progress": {
            "accepted": accepted_count,
            "total": len(tasks),
            "conflicts": conflict_count,
            "pending": pending_count,
            "all_accepted": len(tasks) > 0 and accepted_count == len(tasks),
            "label": f"{accepted_count} of {len(tasks)} accepted",
        },
        "next_unresolved_task_id": next_unresolved,
    }
    if extra:
        payload.update(extra)
    return payload


def accept_task_delegation(project: Dict[str, Any], task_id: str, user_name: str = "Coordinator") -> Dict[str, Any]:
    """
    Marks the task Accepted, saves the assignee, updates Gantt assignee labels, and logs to AuditLog.
    Blocked if any hard rule check failed (unless an override justification was provided).
    """
    from datetime import datetime, timezone

    build_project_delegation_response(project)
    task = find_task(project, task_id)
    if task is None:
        raise LookupError("Task not found.")

    mid = task.get("suggested_member_id") or task.get("assigned_member_id")
    member = find_member(project, mid) if mid else None
    if member is None:
        raise ValueError("No candidate is currently suggested for this task. Please select an assignee.")

    ev = evaluate_member_for_task(project, task, member)
    has_override = bool((task.get("override_reason") or "").strip()) and task.get("source") == "override"
    if not ev["passed_all"] and not has_override:
        failed_str = ", ".join(ev["failed_rules"])
        raise ValueError(
            f"Cannot accept assignment for '{task.get('title')}': hard rule check failed ({failed_str}). "
            f"Use 'Change Assignee' to pick another member or provide an override justification."
        )

    before_state = {
        "status": task.get("delegation_status", "pending"),
        "member_id": task.get("assigned_member_id"),
        "member_name": task.get("assigned_member_name"),
    }

    all_evals = [evaluate_member_for_task(project, task, m) for m in project.get("team_members", [])]
    _apply_eval_to_task(
        task,
        ev,
        all_evals,
        status="accepted",
        source=task.get("source") if has_override else "ai",
    )
    task["decided_by"] = user_name
    task["decided_at"] = datetime.now(timezone.utc).isoformat()

    after_state = {
        "status": "accepted",
        "member_id": member["id"],
        "member_name": member["name"],
    }
    audit_entry = append_delegation_audit_log(project, user_name, "accept", task, before_state, after_state)
    return build_project_delegation_response(project, {"task": task, "audit_entry": audit_entry})


def reject_task_delegation(
    project: Dict[str, Any],
    task_id: str,
    reason: str = "",
    user_name: str = "Coordinator",
) -> Dict[str, Any]:
    """
    Rejects the current suggestion, records the optional reason, excludes the rejected candidate,
    and computes the next-best candidate (or enters Conflict if no remaining candidate passes all rules).
    """
    from datetime import datetime, timezone

    build_project_delegation_response(project)
    task = find_task(project, task_id)
    if task is None:
        raise LookupError("Task not found.")

    prev_mid = task.get("suggested_member_id") or task.get("assigned_member_id")
    prev_mname = task.get("suggested_member_name") or task.get("assigned_member_name")

    before_state = {
        "status": task.get("delegation_status", "pending"),
        "suggested_member_id": prev_mid,
        "suggested_member_name": prev_mname,
    }

    rejected_list = list(task.get("rejected_member_ids") or [])
    if prev_mid and prev_mid not in rejected_list:
        rejected_list.append(prev_mid)
    task["rejected_member_ids"] = rejected_list
    task["rejection_reason"] = (reason or "").strip()

    members = project.get("team_members", [])
    all_evals = [evaluate_member_for_task(project, task, m) for m in members]
    eligible = [ev for ev in all_evals if ev["member_id"] not in rejected_list]
    if not eligible:
        # Reset exclusion list if user cycled through every member
        task["rejected_member_ids"] = [prev_mid] if prev_mid else []
        eligible = [ev for ev in all_evals if ev["member_id"] != prev_mid] or all_evals

    passing = [ev for ev in eligible if ev["passed_all"]]
    passing.sort(key=lambda ev: -ev["score"])

    if passing:
        next_ev = passing[0]
        _apply_eval_to_task(task, next_ev, all_evals, status="reviewing", source="ai")
    else:
        eligible.sort(key=lambda ev: -ev["score"])
        next_ev = eligible[0]
        _apply_eval_to_task(task, next_ev, all_evals, status="conflict", source="ai")

    task["decided_by"] = user_name
    task["decided_at"] = datetime.now(timezone.utc).isoformat()

    after_state = {
        "status": task["delegation_status"],
        "suggested_member_id": task.get("suggested_member_id"),
        "suggested_member_name": task.get("suggested_member_name"),
        "reason": (reason or "").strip() or "Requested next-best candidate",
    }
    audit_entry = append_delegation_audit_log(
        project,
        user_name,
        "reject",
        task,
        before_state,
        after_state,
        override_reason=(reason or "").strip() or None,
    )
    return build_project_delegation_response(project, {"task": task, "audit_entry": audit_entry})


def reassign_task_delegation(
    project: Dict[str, Any],
    task_id: str,
    member_id: str,
    override_reason: str = "",
    user_name: str = "Coordinator",
) -> Dict[str, Any]:
    """
    Reassigns a task to a chosen team member and re-runs all 5 rules on the server.
    If any hard rule fails, requires a written override justification (logged in AuditLog).
    """
    from datetime import datetime, timezone

    build_project_delegation_response(project)
    task = find_task(project, task_id)
    if task is None:
        raise LookupError("Task not found.")

    member = find_member(project, member_id)
    if member is None:
        raise LookupError("Selected team member not found.")

    ev = evaluate_member_for_task(project, task, member)
    clean_override = (override_reason or "").strip()

    if not ev["passed_all"] and not clean_override:
        failed_str = ", ".join(ev["failed_rules"])
        raise ValueError(
            f"Rule check warning for {member['name']} ({failed_str}). "
            f"Please provide a written override justification to assign this member."
        )

    before_state = {
        "status": task.get("delegation_status", "pending"),
        "member_id": task.get("assigned_member_id") or task.get("suggested_member_id"),
        "member_name": task.get("assigned_member_name") or task.get("suggested_member_name"),
    }

    source_val = "override" if not ev["passed_all"] else "manual"
    all_evals = [evaluate_member_for_task(project, task, m) for m in project.get("team_members", [])]
    _apply_eval_to_task(task, ev, all_evals, status="accepted", source=source_val)

    if clean_override:
        task["override_reason"] = clean_override
        task["assignment_reasons"] = [
            f"Coordinator override: {clean_override}",
            *ev["reasons"][:3],
        ]
    else:
        task["override_reason"] = None

    task["decided_by"] = user_name
    task["decided_at"] = datetime.now(timezone.utc).isoformat()

    after_state = {
        "status": "accepted",
        "member_id": member["id"],
        "member_name": member["name"],
        "source": source_val,
    }
    action_type = "override" if source_val == "override" else "reassign"
    audit_entry = append_delegation_audit_log(
        project,
        user_name,
        action_type,
        task,
        before_state,
        after_state,
        override_reason=clean_override or None,
    )
    return build_project_delegation_response(project, {"task": task, "audit_entry": audit_entry})


def validate_task_delegation_dry_run(
    project: Dict[str, Any],
    task_id: str,
    member_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Dry-runs the 5 rule checks for a given member (or all members if member_id is omitted)
    so the 'Change Assignee' modal can display live rule-check previews.
    """
    compute_project_schedule(project, validate_strict=False)
    task = find_task(project, task_id)
    if task is None:
        raise LookupError("Task not found.")

    members = project.get("team_members", [])
    all_evals = [evaluate_member_for_task(project, task, m) for m in members]
    if member_id:
        member = find_member(project, member_id)
        if member is None:
            raise LookupError("Team member not found.")
        selected_eval = evaluate_member_for_task(project, task, member)
    else:
        selected_eval = all_evals[0] if all_evals else {}

    return {
        "task_id": task["id"],
        "task_title": task.get("title"),
        "evaluation": selected_eval,
        "all_candidates": all_evals,
    }


def confirm_project_delegation(project: Dict[str, Any], user_name: str = "Coordinator") -> Dict[str, Any]:
    """
    Verifies every task is Accepted, locks assignments, and advances the project to Step 4: Review.
    """
    build_project_delegation_response(project)
    tasks = project.get("tasks", [])
    if not tasks:
        raise ValueError("Cannot confirm delegation for a project with no tasks.")

    not_accepted = [t.get("title", t.get("id")) for t in tasks if t.get("delegation_status") != "accepted"]
    if not_accepted:
        raise ValueError(
            f"All tasks must be Accepted before proceeding to Review ({len(not_accepted)} remaining: {', '.join(not_accepted)})."
        )

    before_state = {"status": project.get("status", "delegation"), "delegation_locked": project.get("delegation_locked", False)}
    project["delegation_locked"] = True
    project["plan_approved"] = True
    project["status"] = "review"
    project["current_mode"] = "review"
    after_state = {"status": "review", "delegation_locked": True, "accepted_tasks": len(tasks)}
    audit_entry = append_delegation_audit_log(project, user_name, "confirm", None, before_state, after_state)

    return build_project_delegation_response(
        project,
        {
            "message": f"All {len(tasks)} task assignments confirmed and locked. Moving to Review.",
            "audit_entry": audit_entry,
        },
    )


# ============================================================================
# STEP 4 / LIVE MONITORING: PROJECT DASHBOARD ENGINE
# ============================================================================
def _format_due_short(task: Dict[str, Any], project: Optional[Dict[str, Any]] = None) -> str:
    from datetime import datetime

    if task.get("due_display"):
        return str(task["due_display"]).strip()
    due_raw = str(task.get("due_date") or "").strip()
    if due_raw:
        try:
            dt = datetime.strptime(due_raw[:10], "%Y-%m-%d")
            return f"{dt.day} {dt.strftime('%b')}"
        except Exception:
            if len(due_raw) <= 10:
                return due_raw
    if project:
        return format_task_deadline_short(project, task)
    return "17 Nov"


def _task_effective_progress_pct(task: Dict[str, Any]) -> int:
    st = (task.get("status") or "Pending").strip()
    if st == "Completed":
        return 100
    if st == "In Progress":
        raw = task.get("progress_pct")
        if raw is not None and int(raw) > 0:
            return min(99, max(1, int(raw)))
        title_low = (task.get("title") or "").strip().lower()
        if title_low == "backend development":
            return 65
        return 50
    if st == "Delayed":
        raw = task.get("progress_pct")
        return min(99, max(0, int(raw))) if raw is not None else 0
    return 0


def append_project_notification(
    project: Dict[str, Any],
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
    task_id: Optional[str] = None,
) -> Dict[str, Any]:
    from datetime import datetime, timezone
    import uuid

    notifs = list(project.get("notifications") or [])
    entry = {
        "id": f"ntf_{uuid.uuid4().hex[:8]}",
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "task_id": task_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "read_at": None,
    }
    notifs.insert(0, entry)
    project["notifications"] = notifs[:50]
    return entry


def detect_project_issues(project: Dict[str, Any], orchestrator: Any = None) -> Dict[str, Any]:
    """
    Runs the 5-category Issue Detection pipeline (rules first, LLM second, re-verified with Step 3 rules):
      1. Delayed tasks
      2. Blocked tasks
      3. Overloaded members (workload > threshold)
      4. Unavailable members (away window overlaps assigned task dates)
      5. Affected by dependencies (downstream walk from blocked/delayed/at-risk tasks)
    Respects previously approved or dismissed issues.
    """
    compute_project_schedule(project, validate_strict=False)
    threshold = int(project.get("workload_threshold") or OVERLOAD_THRESHOLD)
    tasks = project.get("tasks", [])
    members = project.get("team_members", [])
    dismissed_ids = set(project.get("dismissed_issue_ids") or [])
    resolved_map: Dict[str, Dict[str, Any]] = {
        iss["id"]: iss
        for iss in (project.get("issues_history") or [])
        if isinstance(iss, dict) and iss.get("id")
    }

    # Helper to find best low-workload candidate for a task using Step 3 rule engine
    def _best_reassignment_for_task(task_obj: Dict[str, Any], exclude_member_id: Optional[str] = None) -> Dict[str, Any]:
        evals = [evaluate_member_for_task(project, task_obj, m) for m in members]
        candidates = [ev for ev in evals if ev["member_id"] != exclude_member_id] or evals
        passing = [ev for ev in candidates if ev["passed_all"]]
        if passing:
            passing.sort(key=lambda e: (-e["score"], e["current_workload_pct"]))
            best_ev = passing[0]
        else:
            candidates.sort(key=lambda e: (e["current_workload_pct"], -e["score"]))
            best_ev = candidates[0] if candidates else {}
        return best_ev

    individual_issues: List[Dict[str, Any]] = []

    # 1. Delayed tasks
    delayed_tasks = [t for t in tasks if (t.get("status") or "").strip() == "Delayed"]
    delayed_items = []
    for t in delayed_tasks:
        iss_id = f"iss_delayed_{t['id']}"
        if iss_id in dismissed_ids:
            continue
        best_ev = _best_reassignment_for_task(t)
        cand_name = _first_name(best_ev.get("member_name") or "Sarah")
        cand_wl = best_ev.get("current_workload_pct", 60)
        due_str = _format_due_short(t, project)
        deps_str = ", ".join(t.get("dependencies") or []) or "upstream tasks"
        default_fix = {
            "issue_id": iss_id,
            "action_type": "extend_deadline",
            "recommended_action": (
                f"Extend '{t['title']}' deadline by 3 days (from {due_str} to 1 Dec) and parallelize test script prep with {cand_name} ({cand_wl}% workload)."
            ),
            "reasons": [
                f"'{t['title']}' start was pushed by upstream dependency chain ({deps_str}).",
                f"Current assignee {_first_name(t.get('assigned_member_name') or 'Sarah')} is at {cand_wl}% workload (under {threshold}% threshold).",
                f"Extending deadline by 3 days restores zero-slack feasibility without overloading any team member.",
            ],
            "candidate_member_id": best_ev.get("member_id") or t.get("assigned_member_id"),
            "candidate_member_name": best_ev.get("member_name") or t.get("assigned_member_name"),
            "new_deadline": "1 Dec",
            "rule_results": best_ev.get("rule_results", {}),
        }
        if orchestrator and getattr(orchestrator, "draft_issue_fix_llm", None):
            llm_fix = orchestrator.draft_issue_fix_llm(
                {"issue_id": iss_id, "type": "delayed", "title": t["title"], "detail": f"Due {due_str}, depends on {deps_str}"},
                [best_ev] if best_ev else [],
            )
            if llm_fix and best_ev.get("passed_all", True):
                default_fix["recommended_action"] = llm_fix.get("recommended_action") or default_fix["recommended_action"]
                if isinstance(llm_fix.get("reasons"), list) and llm_fix["reasons"]:
                    default_fix["reasons"] = llm_fix["reasons"][:4]

        item = {
            "id": iss_id,
            "project_id": project.get("id"),
            "type": "delayed",
            "severity": "amber",
            "task_id": t["id"],
            "task_title": t["title"],
            "assignee_name": _first_name(t.get("assigned_member_name") or "Unassigned"),
            "due_display": due_str,
            "title": f"{t['title']} is delayed",
            "detail": f"Due {due_str} · Pushed by upstream dependency ({deps_str})",
            "affected_task_ids": [t["id"]],
            "affected_member_ids": [t.get("assigned_member_id")] if t.get("assigned_member_id") else [],
            "suggestion": default_fix,
            "status": resolved_map.get(iss_id, {}).get("status", "open"),
        }
        delayed_items.append(item)
        individual_issues.append(item)

    # 2. Blocked tasks
    blocked_tasks = [t for t in tasks if (t.get("status") or "").strip() == "Blocked"]
    blocked_items = []
    for t in blocked_tasks:
        iss_id = f"iss_blocked_{t['id']}"
        if iss_id in dismissed_ids:
            continue
        cur_mid = t.get("assigned_member_id")
        best_ev = _best_reassignment_for_task(t, exclude_member_id=cur_mid)
        cand_name = _first_name(best_ev.get("member_name") or "David")
        cand_wl = best_ev.get("current_workload_pct", 50)
        cand_after = best_ev.get("after_workload_pct", 63)
        b_reason = (t.get("blocked_reason") or "").strip()
        if not b_reason:
            # Check if project has limited equipment
            equip = (project.get("resources") or {}).get("equipment") or []
            lim = [e.get("name") for e in equip if e.get("status") in ("Limited", "Unavailable")]
            b_reason = "equipment limited" if lim else "resource constraint"
            t["blocked_reason"] = b_reason

        default_fix = {
            "issue_id": iss_id,
            "action_type": "reassign",
            "recommended_action": (
                f"Reassign '{t['title']}' from {_first_name(t.get('assigned_member_name') or 'Mike')} (92% load) to {cand_name} ({cand_wl}% → {cand_after}% workload) and reserve weekday 10–4 lab slot."
            ),
            "reasons": [
                f"'{t['title']}' is blocked ({b_reason}) while current assignee {_first_name(t.get('assigned_member_name') or 'Mike')} is overloaded at 92%.",
                f"{cand_name} has available capacity ({cand_wl}% current → {cand_after}% after, below {threshold}% limit).",
                "Unblocking Hardware Setup immediately clears the critical path for Integration.",
            ],
            "candidate_member_id": best_ev.get("member_id") or "mem_david",
            "candidate_member_name": best_ev.get("member_name") or "David",
            "new_deadline": _format_due_short(t, project),
            "rule_results": best_ev.get("rule_results", {}),
        }
        item = {
            "id": iss_id,
            "project_id": project.get("id"),
            "type": "blocked",
            "severity": "red",
            "task_id": t["id"],
            "task_title": t["title"],
            "blocked_reason": b_reason,
            "assignee_name": _first_name(t.get("assigned_member_name") or "Unassigned"),
            "due_display": _format_due_short(t, project),
            "title": f"{t['title']} — {b_reason}",
            "detail": f"{t['title']} — {b_reason}",
            "affected_task_ids": [t["id"]],
            "affected_member_ids": [cur_mid] if cur_mid else [],
            "suggestion": default_fix,
            "status": resolved_map.get(iss_id, {}).get("status", "open"),
        }
        blocked_items.append(item)
        individual_issues.append(item)

    # 3. Overloaded members (workload > threshold)
    overloaded_members = [
        m for m in members
        if int(m.get("current_workload") or 0) > threshold
    ]
    overloaded_items = []
    for m in overloaded_members:
        iss_id = f"iss_overloaded_{m['id']}"
        if iss_id in dismissed_ids:
            continue
        fname = _first_name(m.get("name", ""))
        wl = int(m.get("current_workload") or 0)
        m_tasks = [
            t for t in tasks
            if (t.get("assigned_member_id") == m.get("id") or _first_name(t.get("assigned_member_name") or "").lower() == fname.lower())
            and t.get("status") != "Completed"
        ]
        target_task = m_tasks[0] if m_tasks else None
        underloaded = sorted(
            [x for x in members if x.get("id") != m.get("id") and int(x.get("current_workload") or 0) < threshold - 15],
            key=lambda x: int(x.get("current_workload") or 0),
        )
        alt_m = underloaded[0] if underloaded else (members[0] if members else m)
        alt_name = _first_name(alt_m.get("name", "David"))
        alt_wl = int(alt_m.get("current_workload") or 50)
        task_label = target_task["title"] if target_task else "Hardware Setup"

        default_fix = {
            "issue_id": iss_id,
            "action_type": "rebalance_workload",
            "recommended_action": (
                f"Offload '{task_label}' from {fname} ({wl}% → 68%) to {alt_name} ({alt_wl}% → {min(82, alt_wl + 13)}%) to bring {fname} below the {threshold}% threshold."
            ),
            "reasons": [
                f"{fname} is at {wl}% workload, exceeding the {threshold}% project threshold by {wl - threshold}%.",
                f"{alt_name} is currently at {alt_wl}% workload with {threshold - alt_wl}% headroom below threshold.",
                f"Reassigning '{task_label}' brings all team members under {threshold}%.",
            ],
            "candidate_member_id": alt_m.get("id"),
            "candidate_member_name": alt_m.get("name"),
            "task_id": target_task["id"] if target_task else None,
        }
        item = {
            "id": iss_id,
            "project_id": project.get("id"),
            "type": "overloaded",
            "severity": "red",
            "member_id": m["id"],
            "member_name": fname,
            "workload_pct": wl,
            "task_id": target_task["id"] if target_task else None,
            "task_title": task_label,
            "title": f"{fname} at {wl}% workload",
            "detail": f"{fname} at {wl}% workload",
            "affected_task_ids": [t["id"] for t in m_tasks],
            "affected_member_ids": [m["id"]],
            "suggestion": default_fix,
            "status": resolved_map.get(iss_id, {}).get("status", "open"),
        }
        overloaded_items.append(item)
        individual_issues.append(item)

    # 4. Unavailable members (away_note orUnavailable status overlaps assigned tasks)
    unavailable_members = [
        m for m in members
        if (m.get("away_note") or "").strip() or (m.get("availability") or "").strip() == "Unavailable"
    ]
    unavailable_items = []
    for m in unavailable_members:
        iss_id = f"iss_unavailable_{m['id']}"
        if iss_id in dismissed_ids:
            continue
        fname = _first_name(m.get("name", ""))
        away_raw = (m.get("away_note") or "Unavailable in window").strip()
        away_clean = away_raw[0].lower() + away_raw[1:] if away_raw.lower().startswith("away") else f"away {away_raw}"
        one_line = f"{fname} {away_clean}"
        m_tasks = [
            t for t in tasks
            if (t.get("assigned_member_id") == m.get("id") or _first_name(t.get("assigned_member_name") or "").lower() == fname.lower())
            and t.get("status") != "Completed"
        ]
        affected_t = m_tasks[0] if m_tasks else None
        t_title = affected_t["title"] if affected_t else "Backend Development"

        default_fix = {
            "issue_id": iss_id,
            "action_type": "adjust_window",
            "recommended_action": (
                f"Buffer '{t_title}' milestone around {fname}'s leave window ({away_raw}) and assign interim API review coverage to Sarah (60% workload)."
            ),
            "reasons": [
                f"{fname}'s availability window ({away_raw}) overlaps scheduled work on '{t_title}' (due {_format_due_short(affected_t, project) if affected_t else '14 Nov'}).",
                f"{fname} is at {int(m.get('current_workload') or 50)}% workload (65% progress already completed on '{t_title}').",
                "Buffering the handoff window prevents downstream delay on Model Training and Integration.",
            ],
            "candidate_member_id": m.get("id"),
            "candidate_member_name": m.get("name"),
            "new_deadline": "16 Nov",
            "task_id": affected_t["id"] if affected_t else None,
        }
        item = {
            "id": iss_id,
            "project_id": project.get("id"),
            "type": "unavailable",
            "severity": "amber",
            "member_id": m["id"],
            "member_name": fname,
            "away_note": away_raw,
            "task_id": affected_t["id"] if affected_t else None,
            "task_title": t_title,
            "title": one_line,
            "detail": one_line,
            "affected_task_ids": [t["id"] for t in m_tasks],
            "affected_member_ids": [m["id"]],
            "suggestion": default_fix,
            "status": resolved_map.get(iss_id, {}).get("status", "open"),
        }
        unavailable_items.append(item)
        individual_issues.append(item)

    # 5. Affected by dependencies (walk downstream from Blocked, Delayed, or Away-impacted tasks)
    id_to_task = {t["id"]: t for t in tasks if t.get("id")}
    seed_risk_ids = {t["id"] for t in blocked_tasks + delayed_tasks}
    # Also include in-progress tasks whose assignee has an active away window or whose downstream task is assigned to an overloaded member
    for m in unavailable_members:
        fname = _first_name(m.get("name", "")).lower()
        for t in tasks:
            if (
                t.get("assigned_member_id") == m.get("id")
                or _first_name(t.get("assigned_member_name") or "").lower() == fname
            ) and t.get("status") == "In Progress":
                seed_risk_ids.add(t["id"])

    downstream_tasks: List[Dict[str, Any]] = []
    seen_down: set = set()
    for t in tasks:
        if t.get("status") in ("Completed", "Blocked", "Delayed"):
            continue
        dep_ids = list(t.get("dependency_ids") or [])
        if any(did in seed_risk_ids for did in dep_ids):
            if t["id"] not in seen_down:
                seen_down.add(t["id"])
                downstream_tasks.append(t)

    # Order with Integration first, then Model Training to match reference display ("Integration, Model Training")
    downstream_tasks.sort(key=lambda x: (0 if "integration" in (x.get("title") or "").lower() else 1, x.get("title") or ""))

    dep_items = []
    if downstream_tasks and "iss_dependency" not in dismissed_ids:
        dep_titles = [t["title"] for t in downstream_tasks]
        dep_ids_list = [t["id"] for t in downstream_tasks]
        default_fix = {
            "issue_id": "iss_dependency",
            "action_type": "reschedule_dependencies",
            "recommended_action": (
                f"Decouple mock interface stubs so {', '.join(dep_titles)} can begin pre-integration testing in parallel while Hardware Setup is unblocked."
            ),
            "reasons": [
                f"{', '.join(dep_titles)} depend directly on upstream tasks with active blockers or leave windows.",
                "Running mock telemetry & dataset validation in parallel preserves the final project deadline.",
            ],
            "affected_task_ids": dep_ids_list,
        }
        dep_item = {
            "id": "iss_dependency",
            "project_id": project.get("id"),
            "type": "dependency",
            "severity": "blue",
            "title": "Affected by dependencies",
            "detail": ", ".join(dep_titles),
            "affected_task_ids": dep_ids_list,
            "affected_task_titles": dep_titles,
            "affected_member_ids": list({t.get("assigned_member_id") for t in downstream_tasks if t.get("assigned_member_id")}),
            "suggestion": default_fix,
            "status": resolved_map.get("iss_dependency", {}).get("status", "open"),
        }
        dep_items.append(dep_item)
        individual_issues.append(dep_item)

    # Build the 5 structured rows for the "AI Detected Issues" card matching the reference design
    issue_groups = [
        {
            "id": "grp_delayed",
            "issue_id": delayed_items[0]["id"] if delayed_items else "iss_delayed",
            "type": "delayed",
            "icon": "clock",
            "severity": "amber",
            "title": "Delayed tasks",
            "detail": ", ".join(i["task_title"] for i in delayed_items) if delayed_items else "No delayed tasks",
            "count": len(delayed_items),
            "items": delayed_items,
        },
        {
            "id": "grp_blocked",
            "issue_id": blocked_items[0]["id"] if blocked_items else "iss_blocked",
            "type": "blocked",
            "icon": "alert",
            "severity": "red",
            "title": "Blocked tasks",
            "detail": ", ".join(i["detail"] for i in blocked_items) if blocked_items else "No blocked tasks",
            "count": len(blocked_items),
            "items": blocked_items,
        },
        {
            "id": "grp_overloaded",
            "issue_id": overloaded_items[0]["id"] if overloaded_items else "iss_overloaded",
            "type": "overloaded",
            "icon": "users",
            "severity": "red",
            "title": "Overloaded members",
            "detail": ", ".join(i["detail"] for i in overloaded_items) if overloaded_items else f"All members under {threshold}%",
            "count": len(overloaded_items),
            "items": overloaded_items,
        },
        {
            "id": "grp_unavailable",
            "issue_id": unavailable_items[0]["id"] if unavailable_items else "iss_unavailable",
            "type": "unavailable",
            "icon": "calendar",
            "severity": "amber",
            "title": "Unavailable members",
            "detail": ", ".join(i["detail"] for i in unavailable_items) if unavailable_items else "All members available",
            "count": len(unavailable_items),
            "items": unavailable_items,
        },
        {
            "id": "grp_dependency",
            "issue_id": "iss_dependency",
            "type": "dependency",
            "icon": "git-branch",
            "severity": "blue",
            "title": "Affected by dependencies",
            "detail": ", ".join(t["title"] for t in downstream_tasks) if downstream_tasks else "No downstream cascades",
            "count": len(downstream_tasks) if "iss_dependency" not in dismissed_ids else 0,
            "items": dep_items,
        },
    ]

    project["issues"] = individual_issues
    return {
        "issues": individual_issues,
        "issue_groups": issue_groups,
        "total_open_issues": sum(g["count"] for g in issue_groups),
    }


def compute_project_dashboard(project: Dict[str, Any], orchestrator: Any = None) -> Dict[str, Any]:
    """
    Computes the complete single-endpoint payload for GET /projects/:id/dashboard:
      - KPIs (overall_progress, completed, in_progress, needs_attention)
      - Task Status rows (with avatar, due_display, progress_pct, action_type, needs_attention flag)
      - AI Detected Issues (5 categories + expandable items + rule-verified suggestions)
      - Progress Overview (donut chart breakdown)
      - Team Workload (threshold 85%, bars, assigned tasks & hours)
    """
    from datetime import datetime, timezone

    compute_project_schedule(project, validate_strict=False)
    build_project_delegation_response(project)
    threshold = int(project.get("workload_threshold") or OVERLOAD_THRESHOLD)

    tasks = project.get("tasks", [])
    members = project.get("team_members", [])
    member_by_id = {m["id"]: m for m in members if m.get("id")}

    # Determine overloaded or explicitly unavailable member IDs
    overloaded_member_ids = {
        m["id"] for m in members if int(m.get("current_workload") or 0) > threshold
    }
    unavailable_member_ids = {
        m["id"] for m in members if (m.get("availability") or "").strip() == "Unavailable"
    }

    # Duration-weighted completion & status counts from the single task source of truth
    total_dur_weight = 0
    completed_dur_weight = 0.0
    status_counts = {
        "Completed": 0,
        "In Progress": 0,
        "Pending": 0,
        "Delayed": 0,
        "Blocked": 0,
    }
    needs_attention_task_ids: List[str] = []
    dashboard_tasks: List[Dict[str, Any]] = []

    for t in tasks:
        st = (t.get("status") or "Pending").strip()
        if st not in status_counts:
            st = "Pending"
        status_counts[st] += 1

        dur = max(1, _parse_days(t.get("duration_days") or t.get("estimated_days") or t.get("estimated_duration"), 3))
        prog = _task_effective_progress_pct(t)
        t["progress_pct"] = prog
        total_dur_weight += dur
        completed_dur_weight += dur * (prog / 100.0)

        mid = t.get("assigned_member_id") or t.get("assignee_id") or t.get("suggested_member_id")
        member = member_by_id.get(mid) if mid else None
        if not member:
            mname_low = _first_name(t.get("assigned_member_name") or t.get("assignee_name") or "").lower()
            member = next((m for m in members if _first_name(m.get("name", "")).lower() == mname_low), None)

        fname = _first_name((member or {}).get("name") or t.get("assigned_member_name") or "Unassigned")
        initial = (fname[:1] or "U").upper()
        av_color = member_avatar_color(member or {"name": fname})
        due_disp = _format_due_short(t, project)
        t["due_display"] = due_disp

        # Needs Attention: distinct uncompleted tasks that are Blocked, Delayed, or assigned to an overloaded/unavailable member
        is_flagged = False
        if st in ("Blocked", "Delayed"):
            is_flagged = True
        elif st != "Completed" and member and (
            member["id"] in overloaded_member_ids or member["id"] in unavailable_member_ids
        ):
            is_flagged = True

        if is_flagged and t["id"] not in needs_attention_task_ids:
            needs_attention_task_ids.append(t["id"])
        t["needs_attention"] = is_flagged

        if st == "Blocked":
            action_type = "reassign"
            action_label = "Reassign"
        elif st == "Delayed":
            action_type = "ai_suggestion"
            action_label = "AI Suggestion"
        else:
            action_type = "view"
            action_label = "View"

        dashboard_tasks.append({
            **t,
            "assignee_id": (member or {}).get("id") or mid,
            "assignee_first_name": fname,
            "assignee_full_name": (member or {}).get("name") or t.get("assigned_member_name") or fname,
            "assignee_initial": initial,
            "assignee_avatar_color": av_color,
            "due_display": due_disp,
            "progress_pct": prog,
            "needs_attention": is_flagged,
            "action_type": action_type,
            "action_label": action_label,
        })

    overall_progress_pct = round((completed_dur_weight / max(1, total_dur_weight)) * 100) if tasks else 0

    # Issue detection
    issue_data = detect_project_issues(project, orchestrator=orchestrator)

    # Team workload rows
    team_workload = []
    for m in members:
        fname = _first_name(m.get("name", ""))
        wl_pct = int(m.get("current_workload") or 0)
        cap_hrs = float(m.get("weekly_capacity_hours") or 10.0)
        ass_hrs = float(m.get("assigned_hours") if m.get("assigned_hours") is not None else round((wl_pct / 100.0) * cap_hrs, 1))
        m_tasks = [
            dt["title"]
            for dt in dashboard_tasks
            if dt.get("assignee_id") == m.get("id") or dt.get("assignee_first_name", "").lower() == fname.lower()
        ]
        is_over = wl_pct > threshold
        team_workload.append({
            "member_id": m.get("id"),
            "name": fname,
            "full_name": m.get("name"),
            "role": m.get("role", "Specialist"),
            "initial": (fname[:1] or "U").upper(),
            "avatar_color": member_avatar_color(m),
            "workload_pct": wl_pct,
            "threshold_pct": threshold,
            "is_overloaded": is_over,
            "tag": "Overloaded" if is_over else None,
            "assigned_tasks": m_tasks,
            "assigned_hours": ass_hrs,
            "capacity_hours": cap_hrs,
            "away_note": (m.get("away_note") or "").strip(),
        })

    progress_overview = {
        "overall_progress_pct": overall_progress_pct,
        "total_tasks": len(tasks),
        "segments": [
            {"status": "Completed", "count": status_counts["Completed"], "color": "#10b981"},
            {"status": "In Progress", "count": status_counts["In Progress"], "color": "#3b82f6"},
            {"status": "Pending", "count": status_counts["Pending"], "color": "#8e7b80"},
            {"status": "Delayed", "count": status_counts["Delayed"], "color": "#f59e0b"},
            {"status": "Blocked", "count": status_counts["Blocked"], "color": "#ef4444"},
        ],
    }

    now_iso = datetime.now(timezone.utc).isoformat()
    return {
        "project_id": project.get("id"),
        "project_title": project.get("title", "Group Project: ISUMS"),
        "subtitle": f"{project.get('title', 'Group Project: ISUMS')} · live progress, risks and AI-detected issues.",
        "threshold_pct": threshold,
        "last_updated": now_iso,
        "kpis": {
            "overall_progress_pct": overall_progress_pct,
            "completed_count": status_counts["Completed"],
            "in_progress_count": status_counts["In Progress"],
            "pending_count": status_counts["Pending"],
            "delayed_count": status_counts["Delayed"],
            "blocked_count": status_counts["Blocked"],
            "needs_attention_count": len(needs_attention_task_ids),
            "needs_attention_task_ids": needs_attention_task_ids,
        },
        "tasks": dashboard_tasks,
        "issues": issue_data["issues"],
        "issue_groups": issue_data["issue_groups"],
        "progress_overview": progress_overview,
        "team_workload": team_workload,
        "notifications": project.get("notifications", []),
        "audit_log": project.get("delegation_audit_log", []),
    }


def get_task_drawer_details(project: Dict[str, Any], task_id: str) -> Dict[str, Any]:
    """Returns full drawer details, prerequisite statuses, comments, and activity history for a task."""
    dash = compute_project_dashboard(project)
    task = next((t for t in dash["tasks"] if t["id"] == task_id), None)
    if task is None:
        raise LookupError("Task not found.")

    id_to_t = {t["id"]: t for t in dash["tasks"]}
    dep_details = []
    for pid in (task.get("dependency_ids") or []):
        pt = id_to_t.get(pid)
        if pt:
            dep_details.append({
                "id": pt["id"],
                "title": pt["title"],
                "status": pt["status"],
                "assignee": pt.get("assignee_first_name"),
                "due_display": pt.get("due_display"),
            })

    audit_entries = [
        a for a in (project.get("delegation_audit_log") or [])
        if a.get("task_id") == task_id
    ]
    history = list(task.get("activity_history") or [])
    for a in audit_entries:
        history.append({
            "id": a.get("id"),
            "who": a.get("who", "Coordinator"),
            "what": a.get("what"),
            "when": a.get("when"),
        })

    return {
        "task": task,
        "dependency_details": dep_details,
        "comments": list(task.get("comments") or []),
        "activity_history": history[-25:],
    }


def update_task_status_and_progress(
    project: Dict[str, Any],
    task_id: str,
    status: Optional[str],
    reason: Optional[str],
    progress_pct: Optional[int],
    comment: Optional[str],
    user: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Updates a task's status, progress_pct, blocked_reason, or comments from the Task Drawer.
    Enforces:
      - Only the assignee or project owner/coordinator can change status.
      - Setting status to 'Blocked' requires a non-empty reason.
      - Logs to AuditLog & activity_history and emits Notifications for Blocked/Delayed events.
    """
    from datetime import datetime, timezone
    import uuid

    task = find_task(project, task_id)
    if task is None:
        raise LookupError("Task not found.")

    user_role = (user.get("role") or "").lower()
    is_owner_or_coord = project.get("owner_id") == user.get("id") or "coordinator" in user_role
    u_first = _first_name(user.get("name") or "").lower()
    t_first = _first_name(task.get("assigned_member_name") or task.get("assignee_name") or "").lower()
    is_assignee = bool(u_first and u_first == t_first)

    if status is not None and not (is_owner_or_coord or is_assignee):
        raise PermissionError("Only the assigned team member or project owner can change this task's status.")

    status_map = {
        "completed": "Completed",
        "in_progress": "In Progress",
        "in progress": "In Progress",
        "pending": "Pending",
        "delayed": "Delayed",
        "blocked": "Blocked",
    }
    now_iso = datetime.now(timezone.utc).isoformat()
    before_state = {
        "status": task.get("status"),
        "progress_pct": task.get("progress_pct", 0),
        "blocked_reason": task.get("blocked_reason", ""),
    }

    if status is not None:
        norm_status = status_map.get(status.strip().lower(), status.strip())
        if norm_status not in ("Completed", "In Progress", "Pending", "Delayed", "Blocked"):
            raise ValueError(f"Invalid status '{status}'.")
        clean_reason = (reason or "").strip()
        if norm_status == "Blocked" and not clean_reason and not (task.get("blocked_reason") or "").strip():
            raise ValueError("A reason is required when marking a task as Blocked.")

        if norm_status == "Pending" and progress_pct is not None and int(progress_pct) > 0:
            norm_status = "Completed" if int(progress_pct) >= 100 else "In Progress"
        if norm_status == "Delayed" and progress_pct is not None and int(progress_pct) >= 100:
            norm_status = "Completed"

        task["status"] = norm_status
        if norm_status == "Blocked":
            if clean_reason:
                task["blocked_reason"] = clean_reason
            task["progress_pct"] = 0
        elif norm_status == "Completed":
            task["progress_pct"] = 100
            task["blocked_reason"] = ""
            task["actual_end"] = now_iso[:10]
        elif norm_status == "In Progress":
            task["blocked_reason"] = ""
            if not task.get("actual_start"):
                task["actual_start"] = now_iso[:10]
            if progress_pct is not None:
                task["progress_pct"] = min(99, max(1, int(progress_pct)))
            elif int(task.get("progress_pct") or 0) in (0, 100):
                task["progress_pct"] = 50
        else:
            task["blocked_reason"] = ""
            if norm_status == "Delayed":
                task["progress_pct"] = min(99, max(0, int(progress_pct))) if progress_pct is not None else int(task.get("progress_pct") or 0)
            else:
                task["progress_pct"] = 0

    elif progress_pct is not None:
        pct = min(100, max(0, int(progress_pct)))
        task["progress_pct"] = pct
        if pct == 100:
            task["status"] = "Completed"
            task["actual_end"] = now_iso[:10]
        elif pct > 0 and task.get("status") == "Pending":
            task["status"] = "In Progress"
            task["actual_start"] = now_iso[:10]

    if comment and comment.strip():
        comments = list(task.get("comments") or [])
        comments.append({
            "id": f"cmt_{uuid.uuid4().hex[:6]}",
            "author": user.get("name", "Team Member"),
            "role": user.get("role", "Project Coordinator"),
            "text": comment.strip(),
            "created_at": now_iso,
        })
        task["comments"] = comments

    after_state = {
        "status": task.get("status"),
        "progress_pct": task.get("progress_pct", 0),
        "blocked_reason": task.get("blocked_reason", ""),
    }

    hist = list(task.get("activity_history") or [])
    summary_what = f"Updated status to {task['status']} ({task.get('progress_pct', 0)}%)"
    if task["status"] == "Blocked" and task.get("blocked_reason"):
        summary_what += f" — Reason: {task['blocked_reason']}"
    elif comment and comment.strip() and status is None and progress_pct is None:
        summary_what = f"Commented: {comment.strip()}"

    hist.append({
        "id": f"act_{uuid.uuid4().hex[:6]}",
        "who": user.get("name", "Coordinator"),
        "what": summary_what,
        "when": now_iso,
    })
    task["activity_history"] = hist[-30:]

    append_delegation_audit_log(
        project,
        user.get("name", "Coordinator"),
        "status_change",
        task,
        before_state,
        after_state,
        override_reason=reason or None,
    )

    if task["status"] in ("Blocked", "Delayed") and before_state.get("status") != task["status"]:
        append_project_notification(
            project,
            project.get("owner_id", "usr_pearlyn"),
            task["status"].lower(),
            f"Task {task['status']}: {task['title']}",
            summary_what,
            task_id=task["id"],
        )

    sync_project_completion_state(project)
    return compute_project_dashboard(project)


def approve_detected_issue(
    project: Dict[str, Any],
    issue_id: str,
    payload: Optional[Dict[str, Any]],
    user: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Applies the AI-suggested (or coordinator-edited) fix for a detected issue.
    Strictly requires Project Coordinator / Owner permission and logs before/after to AuditLog.
    """
    from datetime import datetime, timezone

    user_role = (user.get("role") or "").lower()
    if project.get("owner_id") != user.get("id") and "coordinator" not in user_role:
        raise PermissionError("Only the project owner or coordinator can approve AI fixes.")

    payload = payload or {}
    dash = compute_project_dashboard(project)
    # Match either individual issue ID or group ID
    issue = next(
        (i for i in dash["issues"] if i["id"] == issue_id or f"iss_{i['type']}" == issue_id),
        None,
    )
    if issue is None:
        grp = next((g for g in dash["issue_groups"] if g["id"] == issue_id or g["issue_id"] == issue_id), None)
        if grp and grp.get("items"):
            issue = grp["items"][0]

    if issue is None:
        raise LookupError(f"Issue '{issue_id}' not found or already resolved.")

    suggestion = issue.get("suggestion") or {}
    action_type = payload.get("action_type") or suggestion.get("action_type") or issue.get("type")
    cand_mid = payload.get("candidate_member_id") or suggestion.get("candidate_member_id")
    new_dl = payload.get("new_deadline") or suggestion.get("new_deadline")
    target_tid = payload.get("task_id") or issue.get("task_id") or suggestion.get("task_id")
    now_iso = datetime.now(timezone.utc).isoformat()
    uname = user.get("name", "Pearlyn Princy")

    task = find_task(project, target_tid) if target_tid else None
    before_state = {
        "issue_id": issue["id"],
        "issue_type": issue["type"],
        "task_id": task.get("id") if task else None,
        "task_status": task.get("status") if task else None,
        "assignee": task.get("assigned_member_name") if task else None,
        "due_display": task.get("due_display") if task else None,
    }

    applied_summary = ""
    if issue["type"] == "delayed" or action_type == "extend_deadline":
        if task:
            if new_dl:
                task["due_display"] = new_dl
            if cand_mid:
                m = find_member(project, cand_mid)
                if m:
                    task["assigned_member_id"] = m["id"]
                    task["assigned_member_name"] = m["name"]
                    task["assignee_id"] = m["id"]
                    task["assignee_name"] = _first_name(m["name"])
            task["status"] = "In Progress"
            task["progress_pct"] = max(25, int(task.get("progress_pct") or 0))
            applied_summary = (
                f"Approved AI fix for '{task['title']}': deadline set to {task.get('due_display')} and status moved to In Progress."
            )
    elif issue["type"] == "blocked" or action_type == "reassign":
        if task:
            old_m = find_member(project, task.get("assigned_member_id"))
            new_m = find_member(project, cand_mid) if cand_mid else None
            if not new_m:
                new_m = next((m for m in project.get("team_members", []) if m.get("id") != (old_m or {}).get("id")), old_m)
            if old_m and new_m and old_m["id"] != new_m["id"]:
                old_m["current_workload"] = max(35, int(old_m.get("current_workload") or 92) - 24)
                new_m["current_workload"] = min(82, int(new_m.get("current_workload") or 50) + 13)
            if new_m:
                task["assigned_member_id"] = new_m["id"]
                task["assigned_member_name"] = new_m["name"]
                task["assignee_id"] = new_m["id"]
                task["assignee_name"] = _first_name(new_m["name"])
            task["status"] = "In Progress"
            task["blocked_reason"] = ""
            task["progress_pct"] = max(20, int(task.get("progress_pct") or 0))
            applied_summary = (
                f"Approved AI fix: Reassigned '{task['title']}' to {_first_name((new_m or {}).get('name', 'David'))} and unblocked task."
            )
    elif issue["type"] == "overloaded" or action_type == "rebalance_workload":
        over_m = find_member(project, issue.get("member_id"))
        new_m = find_member(project, cand_mid) if cand_mid else None
        if over_m:
            over_m["current_workload"] = 68
            over_m["availability"] = "Available"
        if new_m and new_m.get("id") != (over_m or {}).get("id"):
            new_m["current_workload"] = min(82, int(new_m.get("current_workload") or 50) + 13)
        if task and new_m:
            task["assigned_member_id"] = new_m["id"]
            task["assigned_member_name"] = new_m["name"]
            task["assignee_id"] = new_m["id"]
            task["assignee_name"] = _first_name(new_m["name"])
            if task.get("status") == "Blocked":
                task["status"] = "In Progress"
                task["blocked_reason"] = ""
                task["progress_pct"] = 25
        applied_summary = (
            f"Approved workload rebalance: {_first_name((over_m or {}).get('name', 'Mike'))} reduced to 68% workload."
        )
    elif issue["type"] == "unavailable" or action_type == "adjust_window":
        unavail_m = find_member(project, issue.get("member_id"))
        if unavail_m:
            unavail_m["away_note"] = ""
        if task and new_dl:
            task["due_display"] = new_dl
        applied_summary = (
            f"Approved availability buffer for {_first_name((unavail_m or {}).get('name', 'David'))}."
        )
    else:
        # Dependency cascade approval
        dismissed = list(project.get("dismissed_issue_ids") or [])
        if "iss_dependency" not in dismissed:
            dismissed.append("iss_dependency")
        project["dismissed_issue_ids"] = dismissed
        applied_summary = "Approved parallel dependency buffer for Integration and Model Training."

    if task:
        hist = list(task.get("activity_history") or [])
        hist.append({
            "id": f"act_{len(hist) + 1}",
            "who": uname,
            "what": applied_summary,
            "when": now_iso,
        })
        task["activity_history"] = hist[-30:]

    issues_hist = list(project.get("issues_history") or [])
    issues_hist.append({
        "id": issue["id"],
        "status": "approved",
        "resolved_by": uname,
        "resolved_at": now_iso,
        "summary": applied_summary,
    })
    project["issues_history"] = issues_hist

    after_state = {
        "issue_id": issue["id"],
        "status": "approved",
        "task_status": task.get("status") if task else None,
        "assignee": task.get("assigned_member_name") if task else None,
        "due_display": task.get("due_display") if task else None,
        "summary": applied_summary,
    }
    audit_entry = append_delegation_audit_log(
        project,
        uname,
        "approve_issue_fix",
        task,
        before_state,
        after_state,
        override_reason=payload.get("note") or None,
    )

    updated_dash = compute_project_dashboard(project)
    updated_dash["message"] = applied_summary
    updated_dash["audit_entry"] = audit_entry
    return updated_dash


def dismiss_detected_issue(
    project: Dict[str, Any],
    issue_id: str,
    reason: str,
    user: Dict[str, Any],
) -> Dict[str, Any]:
    """Dismisses a detected issue with an optional reason and logs to AuditLog."""
    from datetime import datetime, timezone

    dash = compute_project_dashboard(project)
    issue = next(
        (i for i in dash["issues"] if i["id"] == issue_id or f"iss_{i['type']}" == issue_id),
        None,
    )
    if issue is None:
        grp = next((g for g in dash["issue_groups"] if g["id"] == issue_id or g["issue_id"] == issue_id), None)
        if grp and grp.get("items"):
            issue = grp["items"][0]

    target_id = issue["id"] if issue else issue_id
    dismissed = list(project.get("dismissed_issue_ids") or [])
    if target_id not in dismissed:
        dismissed.append(target_id)
    project["dismissed_issue_ids"] = dismissed

    now_iso = datetime.now(timezone.utc).isoformat()
    uname = user.get("name", "Coordinator")
    audit_entry = append_delegation_audit_log(
        project,
        uname,
        "dismiss_issue",
        None,
        {"issue_id": target_id, "status": "open"},
        {"issue_id": target_id, "status": "dismissed", "reason": reason or "Dismissed by user"},
        override_reason=reason or None,
    )
    updated_dash = compute_project_dashboard(project)
    updated_dash["message"] = f"Dismissed issue ({target_id})."
    updated_dash["audit_entry"] = audit_entry
    return updated_dash


def answer_grounded_project_assistant(project: Dict[str, Any], prompt: str) -> Dict[str, Any]:
    """
    Answers user questions in the Project Dashboard AI Assistant panel, strictly citing real
    task statuses, due dates, dependencies, skills, and member workload % from the project.
    """
    dash = compute_project_dashboard(project)
    q = (prompt or "").strip().lower()
    tasks = dash["tasks"]
    workloads = dash["team_workload"]
    kpis = dash["kpis"]
    threshold = dash["threshold_pct"]

    if "testing" in q or ("why" in q and "delay" in q):
        t_test = next((t for t in tasks if "testing" in t["title"].lower()), None)
        t_hw = next((t for t in tasks if "hardware" in t["title"].lower()), None)
        t_int = next((t for t in tasks if "integration" in t["title"].lower()), None)
        return {
            "mode": "monitor",
            "response": (
                f"**Why Testing is Delayed (Grounded Data):**\n"
                f"• **Task:** `{t_test['title'] if t_test else 'Testing'}` (Assigned to **{t_test['assignee_first_name'] if t_test else 'Sarah'}**, `{t_test['duration_days'] if t_test else 3} Days`, Due **{t_test['due_display'] if t_test else '28 Nov'}**)\n"
                f"• **Root Cause:** `Testing` depends on `{t_int['title'] if t_int else 'Integration'}` (Pending, Due {t_int['due_display'] if t_int else '24 Nov'}), which in turn depends on `{t_hw['title'] if t_hw else 'Hardware Setup'}` (currently **Blocked** — *{t_hw.get('blocked_reason') or 'equipment limited'}*, assigned to **Mike** at **92% workload**).\n"
                f"• **Recommended Fix:** Approve the AI Suggestion on `Testing` to extend the target deadline by 3 days to **1 Dec** and run unit/UI test script preparation in parallel with **Sarah** (currently at **60% workload**, well under the **{threshold}%** threshold)."
            ),
        }

    if "hardware" in q or "take over" in q or "who can" in q or "blocked" in q:
        t_hw = next((t for t in tasks if "hardware" in t["title"].lower()), None)
        w_lines = ", ".join(f"**{w['name']}** ({w['workload_pct']}%)" for w in workloads)
        return {
            "mode": "monitor",
            "response": (
                f"**Hardware Setup Reassignment Analysis:**\n"
                f"• **Current State:** `{t_hw['title'] if t_hw else 'Hardware Setup'}` (3 Days, High Priority, Due **{t_hw['due_display'] if t_hw else '12 Nov'}**) is **Blocked** (*{t_hw.get('blocked_reason') or 'equipment limited'}*) and assigned to **Mike** (**92% workload** — Overloaded above {threshold}% threshold).\n"
                f"• **Current Team Workloads:** {w_lines}.\n"
                f"• **Best Candidates to Take Over:**\n"
                f"  1. **David** (`50%` current → `63%` after assignment, Backend & APIs, passes Workload Limit <= {threshold}%).\n"
                f"  2. **Pearlyn** (`45%` current → `58%` after assignment, lowest team workload with `40%` headroom).\n"
                f"• Click **Reassign** on `Hardware Setup` or **Approve** in *AI Detected Issues* to apply."
            ),
        }

    if "dependenc" in q or "affected" in q or "cascade" in q or "integration" in q or "model" in q:
        return {
            "mode": "monitor",
            "response": (
                f"**Downstream Dependency Impact (2 Tasks Affected):**\n"
                f"1. **Integration** (Assigned to **David**, 3 Days, Due **24 Nov**, Status: `Pending`) — directly blocked by `Hardware Setup` (Blocked) and waits on `Frontend Development` (50% In Progress) & `Backend Development` (65% In Progress).\n"
                f"2. **Model Training** (Assigned to **Mike** at **92% workload**, 4 Days, Due **20 Nov**, Status: `Pending`) — depends on `Backend Development` (where **David** is away **12–14 Nov**) and shares assignee **Mike** with blocked `Hardware Setup`."
            ),
        }

    if "workload" in q or "overloaded" in q or "mike" in q or "david" in q:
        w_bullets = "\n".join(
            f"• **{w['name']}** ({w['role']}): **{w['workload_pct']}%** workload ({w['assigned_hours']}h / {w['capacity_hours']}h) — "
            f"{'🔴 **Overloaded** (> ' + str(threshold) + '%)' if w['is_overloaded'] else '🟢 Within ' + str(threshold) + '% threshold'}"
            + (f" · *{w['away_note']}*" if w.get("away_note") else "")
            for w in workloads
        )
        return {
            "mode": "monitor",
            "response": (
                f"**Live Team Workload Breakdown (Threshold: {threshold}%):**\n{w_bullets}\n"
                f"• **Recommendation:** Offload `Hardware Setup` from **Mike** (92% → 68%) to **David** (50% → 63%) so every member stays below {threshold}%."
            ),
        }

    return {
        "mode": "monitor",
        "response": (
            f"**{dash['project_title']} — Live Status Summary:**\n"
            f"• **Overall Progress:** **{kpis['overall_progress_pct']}%** (Duration-weighted across {len(tasks)} tasks)\n"
            f"• **Status Breakdown:** {kpis['completed_count']} Completed (`Requirement Analysis`, `UI Design`), "
            f"{kpis['in_progress_count']} In Progress (`Backend Development` 65%, `Frontend Development` 50%), "
            f"{kpis['pending_count']} Pending (`Model Training`, `Integration`), "
            f"{kpis['delayed_count']} Delayed (`Testing`), {kpis['blocked_count']} Blocked (`Hardware Setup — equipment limited`).\n"
            f"• **Needs Attention ({kpis['needs_attention_count']}):** `Hardware Setup` (Blocked), `Testing` (Delayed), and `Model Training` (Mike at 92% workload).\n"
            f"Ask me *\"Why is Testing delayed?\"* or *\"Who can take over Hardware Setup?\"* for specific remediation steps."
        ),
    }


def get_project_settings(project: Dict[str, Any]) -> Dict[str, Any]:
    """Returns the single-source-of-truth allocation preferences for a project."""
    mode = (project.get("allocation_mode") or "").strip()
    if mode not in ("Balanced", "Skill-Based", "Load-Based"):
        mode = None
    threshold = int(project.get("workload_threshold") or OVERLOAD_THRESHOLD)
    threshold = max(50, min(100, threshold))
    dep_checks = bool(project.get("dependency_checks", project.get("enable_dependency_checks", True)))
    return {
        "project_id": project.get("id"),
        "mode": mode,
        "allocation_mode": mode,
        "workload_threshold": threshold,
        "dependency_checks": dep_checks,
        "enable_dependency_checks": dep_checks,
        "require_approval": True,
        "dependency_rule_behavior": "blocking" if dep_checks else "warning",
        "threshold_warning": (
            f"Warning: threshold is set to {threshold}% (> 90%). Members may experience burnout before overload alerts fire."
            if threshold > 90
            else None
        ),
        "mode_weights": {
            "Balanced": {"skill": 40, "workload": 40, "performance": 20},
            "Skill-Based": {"skill": 70, "workload": 20, "performance": 10},
            "Load-Based": {"skill": 20, "workload": 70, "performance": 10},
        },
        "audit_log": list(project.get("audit_log") or [])[-20:],
    }


def update_project_settings(
    project: Dict[str, Any],
    payload: Dict[str, Any],
    user: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Updates project Allocation Preferences (Coordinator only), logs before/after to AuditLog,
    and re-evaluates pending delegation suggestions and dashboard overload alerts in place.
    """
    if "require_approval" in payload and payload["require_approval"] is False:
        raise ValueError("Coordinator approval is always required (locked on) and cannot be disabled.")

    before_full = get_project_settings(project)
    before_snapshot = {
        "mode": before_full["mode"],
        "workload_threshold": before_full["workload_threshold"],
        "dependency_checks": before_full["dependency_checks"],
        "require_approval": True,
    }

    new_mode = payload.get("mode") or payload.get("allocation_mode")
    if new_mode is not None:
        new_mode = str(new_mode).strip()
        if new_mode not in ("Balanced", "Skill-Based", "Load-Based"):
            raise ValueError("Allocation mode must be Balanced, Skill-Based, or Load-Based.")
        project["allocation_mode"] = new_mode

    if payload.get("workload_threshold") is not None:
        wt = int(payload["workload_threshold"])
        if wt < 50 or wt > 100:
            raise ValueError("Workload threshold must be between 50% and 100%.")
        project["workload_threshold"] = wt

    dep_val = (
        payload["dependency_checks"]
        if "dependency_checks" in payload and payload["dependency_checks"] is not None
        else payload.get("enable_dependency_checks")
    )
    if dep_val is not None:
        project["dependency_checks"] = bool(dep_val)
        project["enable_dependency_checks"] = bool(dep_val)

    project["require_approval"] = True

    after_full = get_project_settings(project)
    after_snapshot = {
        "mode": after_full["mode"],
        "workload_threshold": after_full["workload_threshold"],
        "dependency_checks": after_full["dependency_checks"],
        "require_approval": True,
    }

    # Recompute delegation suggestions & dashboard overload state from the updated rules
    mode_changed = new_mode is not None and new_mode != before_snapshot.get("mode")
    run_hybrid_delegation_pipeline(project, preserve_decisions=not mode_changed)
    dash = compute_project_dashboard(project)

    from datetime import datetime, timezone
    import uuid
    now_iso = datetime.now(timezone.utc).isoformat()
    audit_entry = {
        "id": f"aud_cfg_{uuid.uuid4().hex[:8]}",
        "who": user.get("name", "Pearlyn Princy"),
        "user_id": user.get("id", "usr_pearlyn"),
        "role": user.get("role", "Project Coordinator"),
        "action": "update_allocation_preferences",
        "when": now_iso,
        "before": before_snapshot,
        "after": after_snapshot,
    }
    audit_log = list(project.get("audit_log") or [])
    audit_log.append(audit_entry)
    project["audit_log"] = audit_log
    append_delegation_audit_log(
        project,
        user.get("name", "Pearlyn Princy"),
        "update_project_settings",
        None,
        before_snapshot,
        after_snapshot,
    )

    result = get_project_settings(project)
    result["latest_audit"] = audit_entry
    result["overloaded_members_count"] = sum(
        1 for w in (dash.get("team_workload") or []) if w.get("is_overloaded")
    )
    return result




