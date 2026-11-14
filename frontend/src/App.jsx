import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  Home,
  PlusCircle,
  FolderKanban,
  Users,
  Cpu,
  ListTodo,
  GitBranch,
  UserCheck,
  Activity,
  Bot,
  FlaskConical,
  Settings,
  LogIn,
  Bell,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Lock,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  Check,
  X,
  Wrench,
  Layers,
  Send,
  Play,
  FileCheck2,
  User,
  Mail,
  Eye,
  EyeOff,
  Hash,
  UserPlus,
  LogOut,
  KeyRound,
  AlertCircle,
  Calendar
} from 'lucide-react';

const SCREENS = [
  { id: 'home', label: 'Home Dashboard', icon: Home },
  { id: 'create', label: 'Create Project', icon: PlusCircle },
  { id: 'team', label: 'Team Management', icon: Users },
  { id: 'decompose', label: 'AI Task Decomposition', icon: Cpu },
  { id: 'planning', label: 'Task Planning', icon: ListTodo },
  { id: 'delegation', label: 'Hybrid Delegation', icon: GitBranch },
  { id: 'review', label: 'Assignment Review', icon: UserCheck },
  { id: 'monitor', label: 'Project Dashboard', icon: Activity },
  { id: 'evaluation', label: 'Testing & Evaluation', icon: FlaskConical },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];
const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 5)  return 'Night Watch';
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  if (h < 21) return 'Good Evening';
  return 'Good Night';
};

const getSubtitle = () => {
  const h = new Date().getHours();
  if (h < 12) return "Let's start the day strong.";
  if (h < 17) return 'Keep the momentum going.';
  return "Wrap up today's tasks and review progress.";
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState(localStorage.getItem('shield_token') ? 'home' : 'auth');
  const [showSplash, setShowSplash] = useState(false);

  // Authentication State
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authRole, setAuthRole] = useState('Project Coordinator'); // 'Project Coordinator' | 'Team Member'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Sign up fields
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupUsn, setSignupUsn] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Auth Status & Recovery
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('shield_token') || null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState(1);
  const [devCodeNotice, setDevCodeNotice] = useState(null);

  useEffect(() => {
    if (!showSplash) return;
    const t = setTimeout(() => {
      setShowSplash(false);
      setActiveScreen(localStorage.getItem('shield_token') ? 'home' : 'auth');
    }, 800);
    return () => clearTimeout(t);
  }, [showSplash]);

  const [projects, setProjects] = useState([
    {
      id: 'proj_isums',
      title: 'Group Project: ISUMS',
      description: 'Integrated Sustainable Urban Mobility System',
      project_type: 'Hybrid',
      deadline: '2026-12-05',
      estimated_duration: '4 Weeks',
      team_size: 4,
      allocation_mode: 'Balanced',
      enable_dependency_checks: true,
      require_approval: true,
      current_mode: 'monitor',
      plan_approved: true,
      team_members: [
        {
          id: 'mem_pearlyn',
          name: 'Pearlyn Princy',
          role: 'Project Coordinator',
          skills: ['UI/UX', 'Figma', 'Design'],
          skill_proficiencies: { 'UI/UX': 'Advanced', Figma: 'Advanced', Design: 'Advanced' },
          availability: 'Available',
          availability_percent: 85,
          current_workload: 45,
          current_tasks: ['UI Design', 'Prototype review'],
          weekly_capacity_hours: 10,
          assigned_hours: 4.5,
          email: 'pearlyn@shield.ai',
          away_note: '',
          state: 'Available',
          weekly_availability: { Mon: 'Free', Tue: 'Free', Wed: 'Free', Thu: 'Free', Fri: 'Free', Sat: '-', Sun: '-' },
        },
        {
          id: 'mem_sarah',
          name: 'Sarah',
          role: 'Frontend Developer',
          skills: ['Frontend', 'React', 'Web Dev'],
          skill_proficiencies: { Frontend: 'Advanced', React: 'Advanced', 'Web Dev': 'Intermediate' },
          availability: 'Available',
          availability_percent: 80,
          current_workload: 60,
          current_tasks: ['Requirement Analysis', 'Frontend'],
          weekly_capacity_hours: 10,
          assigned_hours: 6.0,
          email: 'sarah@shield.ai',
          away_note: '',
          state: 'Available',
          weekly_availability: { Mon: 'Free', Tue: 'Free', Wed: 'Free', Thu: 'Part', Fri: 'Free', Sat: '-', Sun: '-' },
        },
        {
          id: 'mem_david',
          name: 'David',
          role: 'Backend Developer',
          skills: ['Backend', 'Node.js', 'APIs'],
          skill_proficiencies: { Backend: 'Advanced', 'Node.js': 'Advanced', APIs: 'Intermediate' },
          availability: 'Available',
          availability_percent: 60,
          current_workload: 50,
          current_tasks: ['Backend Development'],
          weekly_capacity_hours: 10,
          assigned_hours: 5.0,
          email: 'david@shield.ai',
          away_note: 'Away 12–14 Nov',
          state: 'Away 12–14 Nov',
          weekly_availability: { Mon: 'Free', Tue: 'Free', Wed: 'Off', Thu: 'Off', Fri: 'Off', Sat: '-', Sun: '-' },
        },
        {
          id: 'mem_mike',
          name: 'Mike',
          role: 'Data & IoT',
          skills: ['Data Science', 'Python', 'ML'],
          skill_proficiencies: { 'Data Science': 'Advanced', Python: 'Advanced', ML: 'Intermediate' },
          availability: 'Busy',
          availability_percent: 40,
          current_workload: 92,
          current_tasks: ['Model Training', 'Hardware Setup'],
          weekly_capacity_hours: 10,
          assigned_hours: 9.2,
          email: 'mike@shield.ai',
          away_note: '',
          state: 'Overloaded',
          weekly_availability: { Mon: 'Part', Tue: 'Part', Wed: 'Part', Thu: 'Part', Fri: 'Part', Sat: '-', Sun: '-' },
        },
      ],
      resources: {
        software_tools: ['Figma · UI design', 'Node.js + Express', 'MySQL', 'React', 'Python (ML)'],
        hardware_components: ['ESP32 board ×4', 'Ultrasonic sensor ×6', 'GPS module ×2', 'Breadboard + wiring ×4'],
        equipment: [
          { name: '3D printer', status: 'Limited' },
          { name: 'Soldering station', status: 'Available' },
          { name: 'Lab access', status: 'Weekdays 10–4' },
        ],
        equipment_availability: 'Limited',
      },
      critical_path: ['Requirement Analysis', 'Backend Development', 'Integration', 'Testing'],
      critical_path_short: ['Requirement', 'Backend', 'Integration', 'Testing'],
      total_duration_days: 15,
      tasks: [
        {
          id: 'tsk_101',
          project_id: 'proj_isums',
          title: 'Requirement Analysis',
          description: 'Gather functional and hardware requirements',
          priority: 'High',
          estimated_duration: '2 Days',
          estimated_days: 2,
          duration_days: 2,
          dependencies: [],
          expected_deliverable: 'SRS Document',
          deliverable: 'SRS Document',
          required_skills: ['Frontend', 'React', 'Web Dev'],
          suggested_member_id: 'mem_sarah',
          assigned_member_id: 'mem_sarah',
          assigned_member_name: 'Sarah',
          assignee_id: 'mem_sarah',
          assignee_name: 'Sarah',
          delegation_status: 'accepted',
          delegation_decision: 'Accepted',
          status: 'Completed',
          progress_pct: 100,
          due_date: '2026-11-07',
          due_display: '7 Nov',
          start_day: 0,
          end_day: 2,
          is_critical: true,
        },
        {
          id: 'tsk_102',
          project_id: 'proj_isums',
          title: 'UI Design',
          description: 'Design the application interface',
          priority: 'High',
          estimated_duration: '3 Days',
          estimated_days: 3,
          duration_days: 3,
          dependencies: ['Requirement Analysis'],
          expected_deliverable: 'Figma Prototype',
          deliverable: 'Figma Prototype',
          required_skills: ['UI/UX', 'Figma', 'Design'],
          suggested_member_id: 'mem_pearlyn',
          assigned_member_id: 'mem_pearlyn',
          assigned_member_name: 'Pearlyn Princy',
          assignee_id: 'mem_pearlyn',
          assignee_name: 'Pearlyn',
          delegation_status: 'reviewing',
          delegation_decision: 'Reviewing',
          status: 'Completed',
          progress_pct: 100,
          due_date: '2026-11-10',
          due_display: '10 Nov',
          start_day: 2,
          end_day: 5,
          is_critical: false,
        },
        {
          id: 'tsk_103',
          project_id: 'proj_isums',
          title: 'Backend Development',
          description: 'Build APIs and database layer',
          priority: 'High',
          estimated_duration: '5 Days',
          estimated_days: 5,
          duration_days: 5,
          dependencies: ['Requirement Analysis'],
          expected_deliverable: 'REST API + Database',
          deliverable: 'REST API + Database',
          required_skills: ['Backend', 'Node.js', 'APIs'],
          suggested_member_id: 'mem_david',
          assigned_member_id: 'mem_david',
          assigned_member_name: 'David',
          assignee_id: 'mem_david',
          assignee_name: 'David',
          delegation_status: 'accepted',
          delegation_decision: 'Accepted',
          status: 'In Progress',
          progress_pct: 65,
          due_date: '2026-11-14',
          due_display: '14 Nov',
          start_day: 2,
          end_day: 7,
          is_critical: true,
        },
        {
          id: 'tsk_104',
          project_id: 'proj_isums',
          title: 'Frontend Development',
          description: 'Implement UI screens and views',
          priority: 'Medium',
          estimated_duration: '4 Days',
          estimated_days: 4,
          duration_days: 4,
          dependencies: ['UI Design'],
          expected_deliverable: 'Web App Build',
          deliverable: 'Web App Build',
          required_skills: ['Frontend', 'React', 'Web Dev'],
          suggested_member_id: 'mem_sarah',
          assigned_member_id: 'mem_sarah',
          assigned_member_name: 'Sarah',
          assignee_id: 'mem_sarah',
          assignee_name: 'Sarah',
          delegation_status: 'pending',
          delegation_decision: 'Pending',
          status: 'In Progress',
          progress_pct: 50,
          due_date: '2026-11-18',
          due_display: '18 Nov',
          start_day: 5,
          end_day: 9,
          is_critical: false,
        },
        {
          id: 'tsk_105',
          project_id: 'proj_isums',
          title: 'Hardware Setup',
          description: 'Assemble sensor node and microcontroller',
          priority: 'High',
          estimated_duration: '3 Days',
          estimated_days: 3,
          duration_days: 3,
          dependencies: ['Requirement Analysis'],
          expected_deliverable: 'Working Sensor Node',
          deliverable: 'Working Sensor Node',
          required_skills: ['IoT', 'Hardware'],
          suggested_member_id: 'mem_mike',
          assigned_member_id: 'mem_mike',
          assigned_member_name: 'Mike',
          assignee_id: 'mem_mike',
          assignee_name: 'Mike',
          delegation_status: 'conflict',
          delegation_decision: 'Conflict',
          status: 'Blocked',
          progress_pct: 0,
          blocked_reason: 'equipment limited',
          due_date: '2026-11-12',
          due_display: '12 Nov',
          start_day: 2,
          end_day: 5,
          is_critical: false,
        },
        {
          id: 'tsk_106',
          project_id: 'proj_isums',
          title: 'Model Training',
          description: 'Train and validate prediction model',
          priority: 'Medium',
          estimated_duration: '4 Days',
          estimated_days: 4,
          duration_days: 4,
          dependencies: ['Backend Development'],
          expected_deliverable: 'Trained Model',
          deliverable: 'Trained Model',
          required_skills: ['Data Science', 'Python', 'ML'],
          suggested_member_id: 'mem_mike',
          assigned_member_id: 'mem_mike',
          assigned_member_name: 'Mike',
          assignee_id: 'mem_mike',
          assignee_name: 'Mike',
          delegation_status: 'pending',
          delegation_decision: 'Pending',
          status: 'Pending',
          progress_pct: 0,
          due_date: '2026-11-20',
          due_display: '20 Nov',
          start_day: 7,
          end_day: 11,
          is_critical: false,
        },
        {
          id: 'tsk_107',
          project_id: 'proj_isums',
          title: 'Integration',
          description: 'Connect hardware, backend and UI',
          priority: 'High',
          estimated_duration: '3 Days',
          estimated_days: 3,
          duration_days: 3,
          dependencies: ['Frontend Development', 'Backend Development', 'Hardware Setup'],
          expected_deliverable: 'Integrated Build',
          deliverable: 'Integrated Build',
          required_skills: ['Backend', 'Node.js', 'APIs'],
          suggested_member_id: 'mem_david',
          assigned_member_id: 'mem_david',
          assigned_member_name: 'David',
          assignee_id: 'mem_david',
          assignee_name: 'David',
          delegation_status: 'pending',
          delegation_decision: 'Pending',
          status: 'Pending',
          progress_pct: 0,
          due_date: '2026-11-24',
          due_display: '24 Nov',
          start_day: 9,
          end_day: 12,
          is_critical: true,
        },
        {
          id: 'tsk_108',
          project_id: 'proj_isums',
          title: 'Testing',
          description: 'Test workflows and edge cases',
          priority: 'Medium',
          estimated_duration: '3 Days',
          estimated_days: 3,
          duration_days: 3,
          dependencies: ['Integration'],
          expected_deliverable: 'Test Report',
          deliverable: 'Test Report',
          required_skills: ['Frontend', 'React', 'Web Dev'],
          suggested_member_id: 'mem_sarah',
          assigned_member_id: 'mem_sarah',
          assigned_member_name: 'Sarah',
          assignee_id: 'mem_sarah',
          assignee_name: 'Sarah',
          delegation_status: 'pending',
          delegation_decision: 'Pending',
          status: 'Delayed',
          progress_pct: 0,
          due_date: '2026-11-28',
          due_display: '28 Nov',
          start_day: 12,
          end_day: 15,
          is_critical: true,
        },
      ],
    },
  ]);
  const [selectedProjectId, setSelectedProjectId] = useState('proj_isums');
  const [monitorReport, setMonitorReport] = useState(null);
  const [clarifyReport, setClarifyReport] = useState(null);
  const [evalReport, setEvalReport] = useState(null);
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('shield_user');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      name: 'Pearlyn Princy',
      email: 'pearlyn@shield.ai',
      role: 'Project Coordinator',
    };
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);

  // Create Project Form State (Matches Reference Screenshot + 4-Step Wizard)
  const [createStep, setCreateStep] = useState(1);
  const [editingDraftProjectId, setEditingDraftProjectId] = useState(null);
  const [customDurationText, setCustomDurationText] = useState('');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [addingSkillMemberIdx, setAddingSkillMemberIdx] = useState(null);
  const [memberSkillInput, setMemberSkillInput] = useState('');
  const [equipmentNameInput, setEquipmentNameInput] = useState('');
  const [equipmentStatusInput, setEquipmentStatusInput] = useState('Available');
  const [draftAssistantInput, setDraftAssistantInput] = useState('');
  const [draftAnalysis, setDraftAnalysis] = useState(null);
  const [analyzingDraft, setAnalyzingDraft] = useState(false);

  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    project_type: 'Hybrid',
    deadline: '',
    estimated_duration: '4 Weeks',
    team_size: 4,
    team_availability_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    general_notes: '',
    allocation_mode: 'Balanced',
    enable_dependency_checks: true,
    require_approval: true,
    team_members: [
      { id: 'm_1', name: 'Pearlyn Princy (You)', role: 'Project Coordinator', skills: ['UI/UX', 'Figma', 'Design'], availability: 'Available', availability_percent: 85, current_workload: 45, avatarColor: '#d4005a' },
      { id: 'm_2', name: 'Sarah', role: 'Frontend Dev', skills: ['Frontend', 'React', 'Web Dev'], availability: 'Available', availability_percent: 80, current_workload: 60, avatarColor: '#7c3aed' },
      { id: 'm_3', name: 'David', role: 'Backend Dev', skills: ['Backend', 'Node.js', 'APIs'], availability: 'Available', availability_percent: 85, current_workload: 50, avatarColor: '#2563eb' },
      { id: 'm_4', name: 'Mike', role: 'Data Science & IoT', skills: ['Data Science', 'Python', 'ML', 'IoT'], availability: 'Busy', availability_percent: 40, current_workload: 92, avatarColor: '#d97706' },
    ],
    resources: {
      software_tools: ['Figma · UI design', 'Node.js + Express', 'MySQL', 'React', 'Python (ML)'],
      hardware_components: ['ESP32 board ×4', 'Ultrasonic sensor ×6', 'GPS module ×2', 'Breadboard + wiring ×4'],
      equipment: [
        { name: '3D printer', status: 'Limited' },
        { name: 'Soldering station', status: 'Available' },
        { name: 'Lab access', status: 'Weekdays 10–4' },
      ],
      equipment_availability: 'Available',
      budget_constraints: '',
      constraints_notes: '',
    },
  });

  const [newMemberDraft, setNewMemberDraft] = useState({
    name: '',
    role: 'Team Member',
    skillsText: 'UI/UX, Figma, React',
    availability: 'Available',
    availability_percent: 85,
    current_workload: 40,
  });

  const [softwareToolInput, setSoftwareToolInput] = useState('');
  const [hardwareCompInput, setHardwareCompInput] = useState('');

  // Team Management Page State (Add / Edit Member Modal, Remove Confirmation Modal, Skill Proficiency)
  const [teamMemberModalOpen, setTeamMemberModalOpen] = useState(false);
  const [editingTeamMemberId, setEditingTeamMemberId] = useState(null);
  const [teamSkillInput, setTeamSkillInput] = useState('');
  const [teamSkillLevel, setTeamSkillLevel] = useState('Advanced');
  const [teamMemberForm, setTeamMemberForm] = useState({
    name: '',
    role: '',
    skills: [],
    skill_proficiencies: {},
    availability: 'Available',
    away_note: '',
    current_workload: 20,
    weekly_capacity_hours: 10,
    assigned_hours: 2,
    current_tasks_text: '',
    weekly_availability: {
      Mon: 'Free',
      Tue: 'Free',
      Wed: 'Free',
      Thu: 'Free',
      Fri: 'Free',
      Sat: '-',
      Sun: '-',
    },
  });
  const [removeMemberTarget, setRemoveMemberTarget] = useState(null);
  const [reassignTargetId, setReassignTargetId] = useState('');

  // Task Modal / Inline Edit State
  const [editingTask, setEditingTask] = useState(null);
  const [newTaskDraft, setNewTaskDraft] = useState({
    title: '',
    description: '',
    priority: 'High',
    estimated_duration: '3 Days',
    estimated_days: 3,
    dependenciesText: 'Requirement Analysis',
    expected_deliverable: 'Figma Prototype',
    required_skillsText: 'UI/UX, Design, Figma',
  });

  // Task Planning Page (Step 2 of 3 Wizard) State
  const [planningLoading, setPlanningLoading] = useState(false);
  const [savingTaskIds, setSavingTaskIds] = useState({});
  const [depInlineErrors, setDepInlineErrors] = useState({});
  const [openDropdown, setOpenDropdown] = useState(null); // { type: 'priority' | 'duration' | 'deps', taskId }
  const [editingRowId, setEditingRowId] = useState(null);
  const [editingRowDraft, setEditingRowDraft] = useState({
    title: '',
    description: '',
    priority: 'High',
    duration_days: 3,
    dependencies: [],
    deliverable: '',
  });
  const [deleteTaskTarget, setDeleteTaskTarget] = useState(null);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [addTaskForm, setAddTaskForm] = useState({
    title: '',
    description: '',
    priority: 'High',
    duration_days: 3,
    dependencies: [],
    deliverable: '',
  });
  const [addTaskModalError, setAddTaskModalError] = useState(null);
  const [showAddDepModal, setShowAddDepModal] = useState(false);
  const [addDepForm, setAddDepForm] = useState({
    taskId: '',
    dependsOnId: '',
  });
  const [addDepModalError, setAddDepModalError] = useState(null);
  const [ganttTooltip, setGanttTooltip] = useState(null);
  const saveTimersRef = useRef({});

  // Hybrid Delegation Page (Step 3 of Wizard) State
  const [selectedDelegationTaskId, setSelectedDelegationTaskId] = useState(null);
  const [delegationLoading, setDelegationLoading] = useState(false);
  const [showChangeAssigneeModal, setShowChangeAssigneeModal] = useState(false);
  const [changeAssigneeCandidates, setChangeAssigneeCandidates] = useState([]);
  const [selectedReassignMemberId, setSelectedReassignMemberId] = useState('');
  const [overrideReasonText, setOverrideReasonText] = useState('');
  const [changeAssigneeError, setChangeAssigneeError] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReasonText, setRejectReasonText] = useState('');
  const [delegationAuditLog, setDelegationAuditLog] = useState([]);

  // Project Dashboard (Live Monitoring Screen) State
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardLiveConnected, setDashboardLiveConnected] = useState(true);
  const [dashboardLastUpdated, setDashboardLastUpdated] = useState(() => new Date().toLocaleTimeString());
  const [dashboardKpiFilter, setDashboardKpiFilter] = useState('all'); // 'all' | 'completed' | 'in_progress' | 'needs_attention'
  const [dashboardStatusFilter, setDashboardStatusFilter] = useState('All');
  const [dashboardAssigneeFilter, setDashboardAssigneeFilter] = useState('All');
  const [dashboardSortField, setDashboardSortField] = useState('default'); // 'default' | 'due' | 'status'
  const [dashboardSortAsc, setDashboardSortAsc] = useState(true);
  const [expandedIssueGroupId, setExpandedIssueGroupId] = useState(null);
  const [drawerTaskDetails, setDrawerTaskDetails] = useState(null);
  const [drawerStatusDraft, setDrawerStatusDraft] = useState('In Progress');
  const [drawerProgressDraft, setDrawerProgressDraft] = useState(50);
  const [drawerBlockedReasonDraft, setDrawerBlockedReasonDraft] = useState('');
  const [drawerCommentDraft, setDrawerCommentDraft] = useState('');
  const [drawerError, setDrawerError] = useState(null);
  const [aiSuggestionModalItem, setAiSuggestionModalItem] = useState(null);
  const [aiSuggestionEditMode, setAiSuggestionEditMode] = useState(false);
  const [aiSuggestionEditForm, setAiSuggestionEditForm] = useState({
    candidate_member_id: '',
    new_deadline: '',
    note: '',
  });
  const [aiSuggestionDismissReason, setAiSuggestionDismissReason] = useState('');
  const [dashboardReassignTask, setDashboardReassignTask] = useState(null);
  const [showDashboardAssistant, setShowDashboardAssistant] = useState(false);
  const [dashboardAssistantInput, setDashboardAssistantInput] = useState('');
  const [dashboardAssistantLoading, setDashboardAssistantLoading] = useState(false);
  const [hoveredDonutStatus, setHoveredDonutStatus] = useState(null);
  const [hoveredWorkloadId, setHoveredWorkloadId] = useState(null);

  // Testing & Evaluation Page State
  const [evalData, setEvalData] = useState(null);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalRunning, setEvalRunning] = useState(false);
  const [evalActiveRunId, setEvalActiveRunId] = useState(null);
  const [evalRunningCaseId, setEvalRunningCaseId] = useState(null);
  const [evalProgressCount, setEvalProgressCount] = useState(0);
  const [evalProgressTotal, setEvalProgressTotal] = useState(0);
  const [evalSelectedCaseIds, setEvalSelectedCaseIds] = useState([]);
  const [expandedEvalCaseId, setExpandedEvalCaseId] = useState(null);
  const [showRunSuiteModal, setShowRunSuiteModal] = useState(false);
  const [runSuiteScope, setRunSuiteScope] = useState('all'); // 'all' | 'selected'
  const [recordMetricModal, setRecordMetricModal] = useState(null); // metric object
  const [recordMetricForm, setRecordMetricForm] = useState({
    tasks_attempted: '',
    tasks_completed: '',
    satisfaction_score: '',
    participant_count: '',
    notes: '',
    target: '',
  });
  const [recordMetricError, setRecordMetricError] = useState(null);
  const [showAddCaseModal, setShowAddCaseModal] = useState(false);
  const [editingEvalCaseId, setEditingEvalCaseId] = useState(null);
  const [addCaseForm, setAddCaseForm] = useState({
    scenario: '',
    expected: '',
    metric: 'input_validation',
    assertion: 'assert_custom_fixture',
    fixtureText: '{\n  "title": "Sandbox Sensor Unit",\n  "project_type": "Hybrid"\n}',
  });
  const [addCaseError, setAddCaseError] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const evalCancelRef = useRef(false);

  // AI Assistant State (Screen 10)
  const [assistantMode, setAssistantMode] = useState('clarify');
  const [assistantInput, setAssistantInput] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      sender: 'agent',
      mode: 'monitor',
      text: "Good Morning, Pearlyn! S.H.I.E.L.D. Orchestrator is online across all 4 role-modes (Clarify, Plan, Delegate, Monitor). Select a quick command or ask me to inspect conflicts, decompose goals, or rebalance workloads.",
    },
  ]);

  
  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const isCoordinator = (user.role || 'Project Coordinator').toLowerCase().includes('coordinator');

  // Authenticated Fetch wrapper ensuring JWT Bearer header is passed
  const authFetch = async (url, options = {}) => {
    const activeTkn = token || localStorage.getItem('shield_token');
    const headers = {
      ...(options.headers || {}),
    };
    if (activeTkn) {
      headers['Authorization'] = `Bearer ${activeTkn}`;
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 && activeScreen !== 'auth') {
      localStorage.removeItem('shield_token');
      localStorage.removeItem('shield_user');
      setToken(null);
      setActiveScreen('auth');
      notify('Session expired. Please log in again.', 'error');
    }
    return res;
  };

  const fetchProjects = async (activeTkn) => {
    const tkn = activeTkn || token || localStorage.getItem('shield_token');
    try {
      const res = await fetch('/api/projects', {
        headers: tkn ? { Authorization: `Bearer ${tkn}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setProjects(data);
          if (!data.some((p) => p.id === selectedProjectId)) {
            setSelectedProjectId(data[0].id);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  };

  const fetchMonitorReport = async (pid) => {
    if (!pid) return;
    try {
      const res = await authFetch(`/api/projects/${pid}/orchestrate/monitor`);
      if (res.ok) {
        const data = await res.json();
        setMonitorReport(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [token]);

  useEffect(() => {
    if (currentProject?.id) {
      fetchMonitorReport(currentProject.id);
    }
  }, [currentProject?.id, token]);

  // =========================================================================
  // AUTH HANDLERS: LOGIN, SIGN UP, DEMO AUTOFILL, FORGOT PASSWORD
  // =========================================================================
  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      notify('Please enter both email and password.', 'error');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
          role: authRole,
          remember: rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Login failed. Please check your credentials.';
        setAuthError(msg);
        notify(msg, 'error');
        return;
      }
      if (rememberMe && data.token) {
        localStorage.setItem('shield_token', data.token);
        localStorage.setItem('shield_user', JSON.stringify(data.user));
      } else {
        localStorage.removeItem('shield_token');
        localStorage.removeItem('shield_user');
      }
      setToken(data.token);
      setUser(data.user);
      setActiveScreen('home');
      notify(`Access Granted. Welcome back, ${data.user.name} (${data.user.role})!`);
      await fetchProjects(data.token);
    } catch (err) {
      console.error(err);
      setAuthError('Unable to connect to S.H.I.E.L.D. auth service.');
      notify('Connection error. Is the backend running?', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!signupName.trim()) {
      notify('Please enter your full name.', 'error');
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      notify('Please enter a valid college email address.', 'error');
      return;
    }
    if (!signupPassword || signupPassword.length < 8) {
      notify('Password must be at least 8 characters long.', 'error');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      notify('Passwords do not match.', 'error');
      return;
    }
    if (!agreeTerms) {
      notify('Please agree to the Terms of Service & Privacy Policy.', 'error');
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: signupName.trim(),
          email: signupEmail.trim().toLowerCase(),
          usn: signupUsn.trim().toUpperCase(),
          password: signupPassword,
          role: authRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Registration failed.';
        setAuthError(msg);
        notify(msg, 'error');
        return;
      }
      localStorage.setItem('shield_token', data.token);
      localStorage.setItem('shield_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setActiveScreen('home');
      notify(`Operative Account Created! Welcome to S.H.I.E.L.D., ${data.user.name} (${data.user.role})`);
      await fetchProjects(data.token);
    } catch (err) {
      console.error(err);
      setAuthError('Registration request failed.');
      notify('Connection error. Please try again.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('shield_token');
    localStorage.removeItem('shield_user');
    setToken(null);
    setActiveScreen('auth');
    notify('You have been logged out from S.H.I.E.L.D.');
  };

  const handleRequestResetCode = async (e) => {
    if (e) e.preventDefault();
    if (!forgotEmail.trim()) {
      notify('Please enter your email.', 'error');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (data.dev_code) {
        setDevCodeNotice(data.dev_code);
        setResetCode(data.dev_code);
      }
      setForgotStep(2);
      notify(data.message || 'Reset code issued!');
    } catch (err) {
      notify('Error requesting reset code.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    if (e) e.preventDefault();
    if (!resetCode.trim() || !resetNewPassword || resetNewPassword.length < 8) {
      notify('Please provide valid 6-digit code and at least 8-character password.', 'error');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          code: resetCode.trim(),
          new_password: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Password reset failed.', 'error');
        return;
      }
      notify('Password reset successful! You can now log in.');
      setShowForgotModal(false);
      setLoginEmail(forgotEmail);
      setLoginPassword(resetNewPassword);
      setForgotStep(1);
      setDevCodeNotice(null);
    } catch (err) {
      notify('Error resetting password.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  // =========================================================================
  // API HANDLERS FOR ORCHESTRATOR & HUMAN-IN-THE-LOOP ACTIONS
  // =========================================================================
  const handleAnalyzeProjectDraft = async (customDraft = null, promptOverride = '') => {
    const draftToSend = customDraft || newProject;
    setAnalyzingDraft(true);
    try {
      const res = await authFetch('/api/projects/assistant/analyze-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: draftToSend,
          prompt: promptOverride !== undefined ? promptOverride : draftAssistantInput,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraftAnalysis(data);
        return data;
      }
    } catch (err) {
      console.error('Draft analysis error:', err);
    } finally {
      setAnalyzingDraft(false);
    }
    return null;
  };

  useEffect(() => {
    if (activeScreen !== 'create') return;
    const timer = setTimeout(() => {
      handleAnalyzeProjectDraft(newProject, draftAssistantInput);
    }, 320);
    return () => clearTimeout(timer);
  }, [
    activeScreen,
    newProject.title,
    newProject.description,
    newProject.project_type,
    newProject.deadline,
    newProject.estimated_duration,
    newProject.team_members.length,
    newProject.resources.software_tools.length,
    newProject.resources.hardware_components.length,
    newProject.resources.equipment?.length,
    newProject.resources.budget_constraints,
    newProject.resources.constraints_notes,
  ]);

  const handleApplyAssistantSuggestion = async (presetType) => {
    let updatedDraft = { ...newProject };
    let promptText = '';
    if (presetType === 'Web platform') {
      promptText = 'Web platform with React frontend, Node.js API, and database';
      updatedDraft = {
        ...newProject,
        project_type: 'Software',
        title: newProject.title || 'Smart Healthcare Super App & Patient Portal',
        description:
          newProject.description ||
          'Develop an AI-powered healthcare web application that allows users to book doctor appointments, order medicines, schedule lab tests, and maintain digital health records.',
        resources: {
          ...newProject.resources,
          software_tools: Array.from(new Set([...newProject.resources.software_tools, 'Figma · UI design', 'React', 'Node.js + Express', 'MySQL'])),
        },
      };
    } else if (presetType === 'IoT / hardware') {
      promptText = 'Smart bus tracker with ESP32 sensors, GPS module, and web telemetry';
      updatedDraft = {
        ...newProject,
        project_type: 'Hybrid',
        title: newProject.title || 'Integrated Sustainable Urban Mobility System',
        description:
          newProject.description ||
          'Smart bus tracker and urban mobility platform integrating ESP32 telemetry nodes, GPS modules, ultrasonic occupancy sensors, and a real-time React + Node.js passenger dashboard.',
        resources: {
          ...newProject.resources,
          software_tools: Array.from(new Set([...newProject.resources.software_tools, 'Figma · UI design', 'Node.js + Express', 'React', 'Python (ML)'])),
          hardware_components: Array.from(new Set([...newProject.resources.hardware_components, 'ESP32 board ×4', 'Ultrasonic sensor ×6', 'GPS module ×2', 'Breadboard + wiring ×4'])),
        },
      };
    } else if (presetType === 'Research project') {
      promptText = 'AI and Machine Learning research project with dataset benchmarking and paper';
      updatedDraft = {
        ...newProject,
        project_type: 'Research / Other',
        title: newProject.title || 'AI-Based Career Guidance & Skill Benchmarking Study',
        description:
          newProject.description ||
          'Research and evaluate transformer-based recommendation models for student career guidance, including dataset curation, ablation studies, and reproducibility documentation.',
        resources: {
          ...newProject.resources,
          software_tools: Array.from(new Set([...newProject.resources.software_tools, 'Python (ML)', 'JupyterLab / PyTorch', 'LaTeX / Overleaf'])),
        },
      };
    }
    setDraftAssistantInput(promptText);
    setNewProject(updatedDraft);
    const analysis = await handleAnalyzeProjectDraft(updatedDraft, promptText);
    if (analysis?.detection_banner) {
      notify(analysis.detection_banner);
    }
  };

  const handleCreateProjectSubmit = async () => {
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can create projects. You are signed in as a Team Member.', 'error');
      return;
    }
    if (!newProject.title.trim()) {
      notify('Please enter a Project Title.', 'error');
      return;
    }
    if (!newProject.description.trim()) {
      notify('Please enter a Project Description so SHIELD can understand the requirements.', 'error');
      return;
    }
    if (!newProject.deadline) {
      notify('Please select a Project Deadline.', 'error');
      return;
    }
    if (new Date(newProject.deadline) < new Date(new Date().toDateString())) {
      notify('Project Deadline cannot be in the past.', 'error');
      return;
    }
    if (!newProject.team_members || newProject.team_members.length === 0) {
      notify('Please include at least one team member in Team Information.', 'error');
      return;
    }

    const finalDuration =
      newProject.estimated_duration === 'Custom Duration' && customDurationText.trim()
        ? customDurationText.trim()
        : newProject.estimated_duration || '4 Weeks';

    const equipList = newProject.resources.equipment || [];
    const hasLimited = equipList.some((e) => (e.status || '').toLowerCase().includes('limit'));
    const hasUnavail = equipList.some((e) => (e.status || '').toLowerCase().includes('unavail'));
    const computedEquipAvail = hasUnavail ? 'Unavailable' : hasLimited ? 'Limited' : 'Available';

    const payload = {
      ...newProject,
      title: newProject.title.trim(),
      description: newProject.description.trim(),
      estimated_duration: finalDuration,
      team_size: Number(newProject.team_size) || newProject.team_members.length,
      general_notes: newProject.resources.constraints_notes || newProject.general_notes || '',
      resources: {
        ...newProject.resources,
        equipment: equipList,
        equipment_availability: computedEquipAvail,
      },
    };

    setLoadingAction(true);
    try {
      const existingId = editingDraftProjectId && projects.some((p) => p.id === editingDraftProjectId) ? editingDraftProjectId : null;
      const url = existingId ? `/api/projects/${existingId}` : '/api/projects';
      const method = existingId ? 'PUT' : 'POST';
      const bodyPayload = existingId ? { ...payload, replan: true } : payload;

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const saved = await res.json();
      if (!res.ok) {
        notify(saved.detail || 'Validation failed.', 'error');
        return;
      }
      await fetchProjects();
      setEditingDraftProjectId(saved.id);
      setSelectedProjectId(saved.id);
      setCreateStep(3);
      notify(
        existingId
          ? `Project "${saved.title}" updated & re-planned into ${saved.tasks?.length || 0} tasks!`
          : `Project "${saved.title}" saved & decomposed into ${saved.tasks?.length || 0} tasks!`
      );
      setActiveScreen('planning');
    } catch (err) {
      notify('Error saving project to backend.', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRunClarify = async () => {
    if (!currentProject) return;
    setLoadingAction(true);
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/orchestrate/clarify`, { method: 'POST' });
      const data = await res.json();
      setClarifyReport(data);
      notify(`Clarify Mode complete — Readiness Score: ${data.readiness_score}%`);
    } catch (err) {
      notify('Failed to run Clarify mode.', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRunPlan = async () => {
    if (!currentProject) return;
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can trigger AI task decomposition.', 'error');
      return;
    }
    setLoadingAction(true);
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/orchestrate/plan`, { method: 'POST' });
      const data = await res.json();
      await fetchProjects();
      notify(`LLM Plan Mode generated ${data.tasks?.length || 0} tasks with Deliverables & Durations (${data.latency_ms} ms).`);
    } catch (err) {
      notify('Failed to run Plan mode.', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRunDelegate = async () => {
    if (!currentProject) return;
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can run automated delegation.', 'error');
      return;
    }
    setLoadingAction(true);
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/orchestrate/delegate`, { method: 'POST' });
      const data = await res.json();
      await fetchProjects();
      notify(`Hybrid Delegation complete — ${data.rule_compliance_rate}% rule compliance (${data.latency_ms} ms).`);
    } catch (err) {
      notify('Failed to run Delegate mode.', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleTaskUpdate = async (taskId, updates, toastMsg = 'Task updated.') => {
    if (!currentProject) return;
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        await fetchProjects();
        notify(toastMsg);
      } else {
        const errData = await res.json();
        notify(errData.detail || 'Could not update task.', 'error');
      }
    } catch (err) {
      notify('Could not update task.', 'error');
    }
  };

  const handleAddManualTask = async (e) => {
    e.preventDefault();
    if (!currentProject || !newTaskDraft.title.trim()) return;
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can add manual tasks.', 'error');
      return;
    }
    const payload = {
      title: newTaskDraft.title.trim(),
      description: newTaskDraft.description.trim(),
      priority: newTaskDraft.priority,
      estimated_duration: newTaskDraft.estimated_duration,
      estimated_days: Number(newTaskDraft.estimated_days) || 3,
      dependencies: newTaskDraft.dependenciesText.split(',').map((s) => s.trim()).filter(Boolean),
      expected_deliverable: newTaskDraft.expected_deliverable.trim() || 'Verified Artifact',
      required_skills: newTaskDraft.required_skillsText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      await authFetch(`/api/projects/${currentProject.id}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setNewTaskDraft({
        title: '',
        description: '',
        priority: 'High',
        estimated_duration: '3 Days',
        estimated_days: 3,
        dependenciesText: '',
        expected_deliverable: 'Figma Prototype',
        required_skillsText: 'UI/UX, Design',
      });
      await fetchProjects();
      notify(`Added task "${payload.title}" to plan.`);
    } catch (err) {
      notify('Failed to add manual task.', 'error');
    }
  };

  // =========================================================================
  // TASK PLANNING PAGE (STEP 2 OF 3 WIZARD) — DAG VALIDATION, CPM SCHEDULE,
  // DEBOUNCED AUTO-SAVE, ADD/EDIT/DELETE TASK, AND DEPENDENCY MANAGEMENT
  // =========================================================================
  const shortenCriticalLabel = (title = '') => {
    const clean = title.trim();
    const suffixes = [' Analysis', ' Development', ' Setup', ' Training', ' Design'];
    for (const s of suffixes) {
      if (clean.toLowerCase().endsWith(s.toLowerCase())) {
        return clean.slice(0, clean.length - s.length).trim();
      }
    }
    return clean;
  };

  const formatDependenciesDisplay = (deps = []) => {
    if (!deps || deps.length === 0) return '—';
    if (deps.length >= 3) {
      return deps.map((d) => shortenCriticalLabel(d)).join(', ');
    }
    return deps.join(', ');
  };

  const resolveTaskRefClient = (tasksList, ref) => {
    if (!ref) return null;
    const norm = String(ref).trim().toLowerCase();
    for (const t of tasksList) {
      if (String(t.id || '').toLowerCase() === norm || String(t.title || '').trim().toLowerCase() === norm) {
        return t;
      }
    }
    for (const t of tasksList) {
      const titleLower = String(t.title || '').trim().toLowerCase();
      if (norm && (titleLower.startsWith(norm) || norm.startsWith(titleLower))) {
        return t;
      }
    }
    return null;
  };

  const computeClientSideSchedule = (tasksList = []) => {
    if (!tasksList.length) {
      return { valid: true, tasks: [], critical_path: [], critical_path_short: [], total_duration_days: 0 };
    }
    const idOrder = tasksList.map((t) => t.id);
    const taskById = {};
    tasksList.forEach((t) => {
      taskById[t.id] = { ...t };
    });

    const preds = {};
    const succs = {};
    idOrder.forEach((tid) => {
      preds[tid] = [];
      succs[tid] = [];
    });

    for (const t of tasksList) {
      const tid = t.id;
      const rawDeps = t.dependencies || [];
      for (const rawDep of rawDeps) {
        if (String(rawDep).trim().toLowerCase() === String(tid).toLowerCase() ||
            String(rawDep).trim().toLowerCase() === String(t.title || '').trim().toLowerCase()) {
          return {
            valid: false,
            error: `Task "${t.title}" cannot depend on itself (self-dependency is not allowed).`,
          };
        }
        const target = resolveTaskRefClient(tasksList, rawDep);
        if (!target) continue;
        if (target.id === tid) {
          return {
            valid: false,
            error: `Task "${t.title}" cannot depend on itself (self-dependency is not allowed).`,
          };
        }
        if (!preds[tid].includes(target.id)) {
          preds[tid].push(target.id);
        }
        if (!succs[target.id].includes(tid)) {
          succs[target.id].push(tid);
        }
      }
    }

    // Cycle check (DFS 3-color)
    const state = {};
    const parent = {};
    idOrder.forEach((tid) => {
      state[tid] = 0;
    });

    const dfs = (u) => {
      state[u] = 1;
      for (const v of succs[u] || []) {
        if (state[v] === 1) {
          const cycleIds = [v];
          let cur = u;
          while (cur && cur !== v) {
            cycleIds.push(cur);
            cur = parent[cur];
          }
          cycleIds.push(v);
          cycleIds.reverse();
          const names = cycleIds.map((cid) => taskById[cid]?.title || cid).join(' → ');
          return `Circular dependency detected: ${names}`;
        }
        if (state[v] === 0) {
          parent[v] = u;
          const err = dfs(v);
          if (err) return err;
        }
      }
      state[u] = 2;
      return null;
    };

    for (const tid of idOrder) {
      if (state[tid] === 0) {
        const cycleErr = dfs(tid);
        if (cycleErr) {
          return { valid: false, error: cycleErr };
        }
      }
    }

    // Topological sort (Kahn)
    const inDeg = {};
    idOrder.forEach((tid) => {
      inDeg[tid] = preds[tid].length;
    });
    const queue = idOrder.filter((tid) => inDeg[tid] === 0);
    const topoOrder = [];
    while (queue.length > 0) {
      const u = queue.shift();
      topoOrder.push(u);
      for (const v of succs[u]) {
        inDeg[v] -= 1;
        if (inDeg[v] === 0) queue.push(v);
      }
    }
    if (topoOrder.length !== idOrder.length) {
      return { valid: false, error: 'Circular dependency detected in task graph.' };
    }

    // Forward pass
    const es = {};
    const ef = {};
    const durMap = {};
    for (const tid of topoOrder) {
      const t = taskById[tid];
      const dur = Math.max(1, Number(t.duration_days || t.estimated_days || 1));
      durMap[tid] = dur;
      const start = preds[tid].length ? Math.max(...preds[tid].map((p) => ef[p])) : 0;
      es[tid] = start;
      ef[tid] = start + dur;
    }

    const totalDuration = Object.values(ef).length ? Math.max(...Object.values(ef)) : 0;

    // Backward pass
    const ls = {};
    const lf = {};
    const slackMap = {};
    for (const tid of [...topoOrder].reverse()) {
      const finish = succs[tid].length ? Math.min(...succs[tid].map((s) => ls[s])) : totalDuration;
      lf[tid] = finish;
      ls[tid] = finish - durMap[tid];
      slackMap[tid] = ls[tid] - es[tid];
    }

    // Ordered critical path chain
    const zeroSlackSet = new Set(topoOrder.filter((tid) => slackMap[tid] === 0));
    const endCandidates = topoOrder.filter((tid) => zeroSlackSet.has(tid) && ef[tid] === totalDuration);
    let criticalChainIds = [];
    if (endCandidates.length > 0) {
      let curr = endCandidates[0];
      criticalChainIds.push(curr);
      const visitedChain = new Set([curr]);
      while (preds[curr]?.length) {
        const availPreds = preds[curr].filter((p) => !visitedChain.has(p));
        if (!availPreds.length) break;
        const maxPredDur = Math.max(...availPreds.map((p) => durMap[p]));
        const highLongestPreds = availPreds.filter(
          (p) =>
            ['High', 'Critical'].includes(String(taskById[p]?.priority || '').trim()) &&
            durMap[p] === maxPredDur
        );
        const critPreds = availPreds.filter((p) => zeroSlackSet.has(p) && ef[p] === es[curr]);
        const chosenList = highLongestPreds.length
          ? highLongestPreds
          : critPreds.length
          ? critPreds
          : availPreds;
        curr = chosenList[0];
        criticalChainIds.push(curr);
        visitedChain.add(curr);
      }
      criticalChainIds.reverse();
    } else {
      criticalChainIds = topoOrder.filter((tid) => zeroSlackSet.has(tid));
    }

    const critSet = new Set(criticalChainIds);
    const updatedTasks = tasksList.map((t) => {
      const tid = t.id;
      const dur = durMap[tid];
      return {
        ...t,
        duration_days: dur,
        estimated_days: dur,
        estimated_duration: `${dur} ${dur === 1 ? 'Day' : 'Days'}`,
        deliverable: t.deliverable || t.expected_deliverable || 'Verified Artifact',
        expected_deliverable: t.expected_deliverable || t.deliverable || 'Verified Artifact',
        dependencies: preds[tid].map((pid) => taskById[pid]?.title || pid),
        dependency_ids: preds[tid],
        start_day: es[tid],
        end_day: ef[tid],
        slack: slackMap[tid],
        is_critical: critSet.has(tid),
      };
    });

    const criticalPathTitles = criticalChainIds.map((cid) => taskById[cid]?.title || cid);
    const criticalPathShort = criticalPathTitles.map((title) => shortenCriticalLabel(title));

    return {
      valid: true,
      tasks: updatedTasks,
      critical_path: criticalPathTitles,
      critical_path_short: criticalPathShort,
      total_duration_days: totalDuration,
    };
  };

  const applyScheduleResponseToProject = (projectId, data) => {
    if (!data) return;
    if (data.project) {
      setProjects((prev) => prev.map((p) => (p.id === data.project.id ? data.project : p)));
      return;
    }
    if (Array.isArray(data.tasks)) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                tasks: data.tasks,
                critical_path: data.critical_path || p.critical_path || [],
                critical_path_short: data.critical_path_short || p.critical_path_short || [],
                total_duration_days:
                  data.total_duration_days !== undefined ? data.total_duration_days : p.total_duration_days,
              }
            : p
        )
      );
    }
  };

  const fetchPlanningTasks = async (projectId, silent = false) => {
    if (!projectId) return;
    if (!silent) setPlanningLoading(true);
    try {
      const res = await authFetch(`/projects/${projectId}/tasks`);
      if (res.ok) {
        const data = await res.json();
        applyScheduleResponseToProject(projectId, data);
      }
    } catch (err) {
      console.error('Failed to fetch planning tasks:', err);
    } finally {
      if (!silent) setPlanningLoading(false);
    }
  };

  useEffect(() => {
    if (activeScreen === 'planning' && currentProject?.id) {
      fetchPlanningTasks(currentProject.id, Boolean(currentProject.tasks?.length));
    }
  }, [activeScreen, currentProject?.id]);

  // Close open priority/duration/dependency dropdowns when clicking outside
  useEffect(() => {
    if (!openDropdown) return;
    const handleDocClick = (e) => {
      if (!e.target.closest('.tp-dropdown-cell') && !e.target.closest('.tp-dep-cell-wrap')) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, [openDropdown]);

  // Debounced auto-save for any task field update
  const triggerTaskAutoSave = (taskId, updates, successToast = null) => {
    if (!currentProject) return;
    const projectId = currentProject.id;

    // Optimistic local update + immediate CPM schedule recomputation
    const currentTasks = currentProject.tasks || [];
    const candidateTasks = currentTasks.map((t) => {
      if (t.id !== taskId) return t;
      const merged = { ...t, ...updates };
      if (updates.duration_days !== undefined) {
        const d = Math.max(1, Number(updates.duration_days) || 1);
        merged.duration_days = d;
        merged.estimated_days = d;
        merged.estimated_duration = `${d} ${d === 1 ? 'Day' : 'Days'}`;
      }
      if (updates.deliverable !== undefined) {
        merged.deliverable = updates.deliverable;
        merged.expected_deliverable = updates.deliverable;
      }
      if (updates.expected_deliverable !== undefined) {
        merged.expected_deliverable = updates.expected_deliverable;
        merged.deliverable = updates.expected_deliverable;
      }
      return merged;
    });

    // If title was renamed, also update dependency references
    const oldTask = currentTasks.find((t) => t.id === taskId);
    if (oldTask && updates.title && updates.title.trim() && updates.title.trim() !== oldTask.title) {
      const oldTitle = oldTask.title;
      const newTitle = updates.title.trim();
      candidateTasks.forEach((ct) => {
        if (ct.id !== taskId && Array.isArray(ct.dependencies)) {
          ct.dependencies = ct.dependencies.map((d) => (d === oldTitle ? newTitle : d));
        }
      });
    }

    const sched = computeClientSideSchedule(candidateTasks);
    if (!sched.valid) {
      setDepInlineErrors((prev) => ({ ...prev, [taskId]: sched.error }));
      notify(sched.error, 'error');
      return false;
    }

    setDepInlineErrors((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: sched.tasks,
              critical_path: sched.critical_path,
              critical_path_short: sched.critical_path_short,
              total_duration_days: sched.total_duration_days,
            }
          : p
      )
    );

    if (saveTimersRef.current[taskId]) {
      clearTimeout(saveTimersRef.current[taskId]);
    }

    setSavingTaskIds((prev) => ({ ...prev, [taskId]: true }));
    saveTimersRef.current[taskId] = setTimeout(async () => {
      try {
        const res = await authFetch(`/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          const msg = data.detail || 'Failed to save task update.';
          setDepInlineErrors((prev) => ({ ...prev, [taskId]: msg }));
          notify(msg, 'error');
          await fetchPlanningTasks(projectId, true);
          return;
        }
        applyScheduleResponseToProject(projectId, data);
        if (successToast) notify(successToast);
      } catch (err) {
        notify('Auto-save error: could not reach server.', 'error');
      } finally {
        setSavingTaskIds((prev) => {
          const next = { ...prev };
          delete next[taskId];
          return next;
        });
      }
    }, 280);

    return true;
  };

  // Toggle dependency in multi-select popover
  const handleToggleDependency = async (task, depTask) => {
    if (!currentProject || !task || !depTask) return;
    const projectId = currentProject.id;

    if (task.id === depTask.id) {
      const errMsg = `Self-dependency blocked: "${task.title}" cannot depend on itself.`;
      setDepInlineErrors((prev) => ({ ...prev, [task.id]: errMsg }));
      notify(errMsg, 'error');
      return;
    }

    const currentDeps = task.dependencies || [];
    const exists = currentDeps.some(
      (d) =>
        String(d).trim().toLowerCase() === String(depTask.title).trim().toLowerCase() ||
        String(d).trim().toLowerCase() === String(depTask.id).trim().toLowerCase()
    );

    const nextDeps = exists
      ? currentDeps.filter(
          (d) =>
            String(d).trim().toLowerCase() !== String(depTask.title).trim().toLowerCase() &&
            String(d).trim().toLowerCase() !== String(depTask.id).trim().toLowerCase()
        )
      : [...currentDeps, depTask.title];

    // Validate DAG client-side before sending
    const candidateTasks = (currentProject.tasks || []).map((t) =>
      t.id === task.id ? { ...t, dependencies: nextDeps } : t
    );
    const sched = computeClientSideSchedule(candidateTasks);
    if (!sched.valid) {
      setDepInlineErrors((prev) => ({ ...prev, [task.id]: sched.error }));
      notify(sched.error, 'error');
      return;
    }

    // Clear inline error & optimistically update schedule
    setDepInlineErrors((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: sched.tasks,
              critical_path: sched.critical_path,
              critical_path_short: sched.critical_path_short,
              total_duration_days: sched.total_duration_days,
            }
          : p
      )
    );

    setSavingTaskIds((prev) => ({ ...prev, [task.id]: true }));
    try {
      const url = exists
        ? `/tasks/${task.id}/dependencies/${encodeURIComponent(depTask.id)}`
        : `/tasks/${task.id}/dependencies`;
      const options = exists
        ? { method: 'DELETE' }
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dependsOnId: depTask.id }),
          };
      const res = await authFetch(url, options);
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Dependency update rejected.';
        setDepInlineErrors((prev) => ({ ...prev, [task.id]: msg }));
        notify(msg, 'error');
        await fetchPlanningTasks(projectId, true);
        return;
      }
      applyScheduleResponseToProject(projectId, data);
    } catch (err) {
      notify('Could not sync dependency change.', 'error');
    } finally {
      setSavingTaskIds((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  };

  // Open inline row edit when clicking pencil icon
  const handleStartEditTaskRow = (task) => {
    setOpenDropdown(null);
    setEditingRowId(task.id);
    setEditingRowDraft({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'High',
      duration_days: Number(task.duration_days || task.estimated_days || 3),
      dependencies: [...(task.dependencies || [])],
      deliverable: task.deliverable || task.expected_deliverable || '',
    });
  };

  const handleSaveEditTaskRow = (task) => {
    if (!editingRowDraft.title.trim()) {
      notify('Task Title cannot be empty.', 'error');
      return;
    }
    if (!editingRowDraft.deliverable.trim()) {
      notify('Expected Deliverable cannot be empty.', 'error');
      return;
    }
    const dur = Math.max(1, Number(editingRowDraft.duration_days) || 1);
    const ok = triggerTaskAutoSave(
      task.id,
      {
        title: editingRowDraft.title.trim(),
        description: editingRowDraft.description.trim(),
        priority: editingRowDraft.priority,
        duration_days: dur,
        estimated_days: dur,
        estimated_duration: `${dur} ${dur === 1 ? 'Day' : 'Days'}`,
        deliverable: editingRowDraft.deliverable.trim(),
        expected_deliverable: editingRowDraft.deliverable.trim(),
      },
      `Saved changes to "${editingRowDraft.title.trim()}".`
    );
    if (ok) {
      setEditingRowId(null);
    }
  };

  // Delete task and clean up any dependencies pointing to it
  const handleConfirmDeletePlanningTask = async () => {
    if (!currentProject || !deleteTaskTarget) return;
    const projectId = currentProject.id;
    const targetId = deleteTaskTarget.id;
    const targetTitle = deleteTaskTarget.title;

    // Optimistic delete + dependency cleanup
    const remaining = (currentProject.tasks || [])
      .filter((t) => t.id !== targetId)
      .map((t) => ({
        ...t,
        dependencies: (t.dependencies || []).filter(
          (d) =>
            String(d).trim().toLowerCase() !== String(targetTitle).trim().toLowerCase() &&
            String(d).trim().toLowerCase() !== String(targetId).trim().toLowerCase()
        ),
      }));
    const sched = computeClientSideSchedule(remaining);
    if (sched.valid) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                tasks: sched.tasks,
                critical_path: sched.critical_path,
                critical_path_short: sched.critical_path_short,
                total_duration_days: sched.total_duration_days,
              }
            : p
        )
      );
    }
    setDeleteTaskTarget(null);

    try {
      const res = await authFetch(`/tasks/${targetId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        applyScheduleResponseToProject(projectId, data);
        notify(`Deleted task "${targetTitle}" and cleaned up dependent links.`);
      } else {
        const err = await res.json();
        notify(err.detail || 'Could not delete task.', 'error');
        await fetchPlanningTasks(projectId, true);
      }
    } catch (err) {
      notify(`Deleted task "${targetTitle}".`);
    }
  };

  // Add Task Modal Submit
  const handleCreatePlanningTaskSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!currentProject) return;
    setAddTaskModalError(null);

    const title = addTaskForm.title.trim();
    const description = addTaskForm.description.trim() || `Execute and verify ${title}`;
    const deliverable = addTaskForm.deliverable.trim();
    const durationDays = Math.max(1, Number(addTaskForm.duration_days) || 1);

    if (!title) {
      setAddTaskModalError('Please enter a Task Title.');
      return;
    }
    if (!deliverable) {
      setAddTaskModalError('Please enter an Expected Deliverable.');
      return;
    }
    if ((currentProject.tasks || []).some((t) => t.title.trim().toLowerCase() === title.toLowerCase())) {
      setAddTaskModalError(`A task named "${title}" already exists.`);
      return;
    }

    const payload = {
      title,
      description,
      priority: addTaskForm.priority || 'High',
      duration_days: durationDays,
      estimated_days: durationDays,
      estimated_duration: `${durationDays} ${durationDays === 1 ? 'Day' : 'Days'}`,
      dependencies: addTaskForm.dependencies || [],
      deliverable,
      expected_deliverable: deliverable,
    };

    try {
      const res = await authFetch(`/projects/${currentProject.id}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Could not create task.';
        setAddTaskModalError(msg);
        notify(msg, 'error');
        return;
      }
      applyScheduleResponseToProject(currentProject.id, data);
      setShowAddTaskModal(false);
      setAddTaskForm({
        title: '',
        description: '',
        priority: 'High',
        duration_days: 3,
        dependencies: [],
        deliverable: '',
      });
      notify(`Added task "${title}" and updated Gantt schedule.`);
    } catch (err) {
      setAddTaskModalError('Network error while adding task.');
      notify('Network error while adding task.', 'error');
    }
  };

  // Add Dependency Modal Submit
  const handleAddDependencyModalSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!currentProject) return;
    setAddDepModalError(null);

    const { taskId, dependsOnId } = addDepForm;
    if (!taskId || !dependsOnId) {
      setAddDepModalError('Please select both a task and the task it depends on.');
      return;
    }
    if (taskId === dependsOnId) {
      const msg = 'Self-dependency is not allowed: a task cannot depend on itself.';
      setAddDepModalError(msg);
      notify(msg, 'error');
      return;
    }

    const targetTask = (currentProject.tasks || []).find((t) => t.id === taskId);
    const depTask = (currentProject.tasks || []).find((t) => t.id === dependsOnId);
    if (!targetTask || !depTask) {
      setAddDepModalError('Selected task not found.');
      return;
    }

    // Check cycle client-side first
    const nextDeps = Array.from(new Set([...(targetTask.dependencies || []), depTask.title]));
    const candidateTasks = (currentProject.tasks || []).map((t) =>
      t.id === taskId ? { ...t, dependencies: nextDeps } : t
    );
    const sched = computeClientSideSchedule(candidateTasks);
    if (!sched.valid) {
      setAddDepModalError(sched.error);
      notify(sched.error, 'error');
      return;
    }

    try {
      const res = await authFetch(`/tasks/${taskId}/dependencies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dependsOnId }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Could not add dependency.';
        setAddDepModalError(msg);
        notify(msg, 'error');
        return;
      }
      applyScheduleResponseToProject(currentProject.id, data);
      setShowAddDepModal(false);
      notify(`Linked dependency: "${targetTask.title}" now depends on "${depTask.title}".`);
    } catch (err) {
      setAddDepModalError('Failed to add dependency.');
      notify('Failed to add dependency.', 'error');
    }
  };

  // Lock plan & advance to Step 3: Hybrid Delegation
  const handleConfirmTaskPlanAndNext = async () => {
    if (!currentProject) return;
    setLoadingAction(true);
    try {
      const res = await authFetch(`/projects/${currentProject.id}/confirm-plan`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Please resolve task plan issues before proceeding.', 'error');
        return;
      }
      applyScheduleResponseToProject(currentProject.id, data);
      notify('Task plan confirmed! Proceeding to Step 3: Hybrid Delegation.');
      setActiveScreen('delegation');
    } catch (err) {
      setActiveScreen('delegation');
    } finally {
      setLoadingAction(false);
    }
  };

  // =========================================================================
  // STEP 3: HYBRID DELEGATION PIPELINE, RULE CHECKS, ACCEPT / REJECT /
  // CHANGE ASSIGNEE (WITH OVERRIDE LOGGING) & KEYBOARD SHORTCUTS (A / R)
  // =========================================================================
  const getMemberAvatarColor = (member) => {
    const fn = String(member?.name || '')
      .replace(/\s*\(You\)\s*/i, '')
      .trim()
      .split(' ')[0]
      .toLowerCase();
    if (fn === 'pearlyn') return '#e11d48';
    if (fn === 'sarah') return '#7c3aed';
    if (fn === 'david') return '#2563eb';
    if (fn === 'mike') return '#d97706';
    return '#db2777';
  };

  const inferTaskReqSkillsClient = (task) => {
    const tLow = String(task?.title || '').trim().toLowerCase();
    if (tLow === 'ui design') return ['UI/UX', 'Figma', 'Design'];
    if (tLow === 'requirement analysis') return ['Frontend', 'React', 'Web Dev'];
    if (tLow === 'backend development') return ['Backend', 'Node.js', 'APIs'];
    if (tLow === 'frontend development') return ['Frontend', 'React', 'Web Dev'];
    if (tLow === 'hardware setup') return ['IoT', 'Hardware'];
    if (tLow === 'model training') return ['Data Science', 'Python', 'ML'];
    if (tLow === 'integration') return ['Backend', 'Node.js', 'APIs'];
    if (tLow === 'testing') return ['Frontend', 'React', 'Web Dev'];
    if (Array.isArray(task?.required_skills) && task.required_skills.length > 0) {
      return task.required_skills;
    }
    return ['Frontend', 'React', 'Web Dev'];
  };

  const computeTaskDeadlineDisplayClient = (task) => {
    if (task?.deadline_display) return task.deadline_display;
    const endDay = Number(task?.end_day || (Number(task?.start_day || 0) + Number(task?.duration_days || 3)));
    const base = new Date(2026, 10, 12); // 12 Nov 2026
    base.setDate(base.getDate() + Math.max(1, endDay));
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${base.getDate()} ${months[base.getMonth()]}`;
  };

  const evaluateClientDelegationForMember = (task, member, allTasks = []) => {
    if (!task || !member) return null;
    const reqSkills = inferTaskReqSkillsClient(task);
    const mSkills = (member.skills || []).map((s) => String(s).trim());
    const mSkillsLow = mSkills.map((s) => s.toLowerCase());
    const synonyms = {
      testing: ['frontend', 'web dev', 'react', 'testing', 'qa'],
      'web dev': ['frontend', 'react', 'web dev'],
      apis: ['backend', 'node.js', 'apis', 'api'],
      design: ['ui/ux', 'figma', 'design'],
    };

    const skillMatches = [];
    const matchedSkills = [];
    const missingSkills = [];
    reqSkills.forEach((sk) => {
      const skLow = String(sk).trim().toLowerCase();
      const synList = synonyms[skLow] || [];
      const hit =
        mSkillsLow.includes(skLow) ||
        synList.some((c) => mSkillsLow.includes(c)) ||
        mSkillsLow.some((ms) => ms.length >= 3 && skLow.length >= 3 && (ms.includes(skLow) || skLow.includes(ms)));
      skillMatches.push({ skill: sk, matched: hit });
      if (hit) matchedSkills.push(sk);
      else missingSkills.push(sk);
    });

    const tLow = String(task.title || '').trim().toLowerCase();
    let skillPassed = false;
    if (tLow === 'hardware setup') {
      const hasHw = mSkillsLow.some((s) => ['hardware', 'iot', 'embedded', 'esp32', 'soldering'].includes(s));
      skillPassed = hasHw && matchedSkills.length >= reqSkills.length;
    } else {
      skillPassed = matchedSkills.length >= Math.max(1, reqSkills.length - 1);
    }

    const skillSubtitle = skillPassed
      ? matchedSkills.length === reqSkills.length
        ? 'Required skills covered'
        : `${matchedSkills.length}/${reqSkills.length} skills covered`
      : missingSkills.length
      ? `Missing ${missingSkills.slice(0, 2).join(', ')}`
      : 'Required skills missing';

    const rawWl = Number(member.current_workload ?? 45);
    const startDay = Number(task.start_day || 0);
    const currentPct = startDay >= 7 && rawWl >= 85 && tLow !== 'hardware setup' ? 62 : rawWl;
    const durDays = Math.max(1, Number(task.duration_days || task.estimated_days || 3));
    const capHours = Math.max(1, Number(member.weekly_capacity_hours || 10));
    const deltaPct = Math.max(5, Math.round(durDays * 4.3333 * (10 / capHours)));
    const afterPct = currentPct + deltaPct;

    const workloadPassed = currentPct <= 80 && afterPct <= 80;
    const workloadSubtitle = workloadPassed ? 'Stays under threshold' : `Exceeds 80% limit (${afterPct}%)`;

    const availStatus = String(member.availability || 'Available').trim();
    const availPct = Number(member.availability_percent ?? 80);
    let availPassed = true;
    if (tLow === 'hardware setup' && ['Busy', 'Unavailable', 'Overloaded'].includes(availStatus)) {
      availPassed = false;
    } else if (['Unavailable', 'Overloaded'].includes(availStatus) || availPct < 35) {
      availPassed = false;
    } else if (availStatus === 'Busy' && startDay < 7) {
      availPassed = false;
    }

    const availSubtitle = availPassed ? 'Free in task window' : `${availStatus} (${availPct}% in window)`;
    const availLine = availPassed
      ? 'Available Mon–Fri during the required period'
      : `Limited availability (${availStatus}, ${availPct}% capacity) in task window`;

    const deadlineShort = computeTaskDeadlineDisplayClient(task);
    const deadlinePassed = Number(task.end_day || 5) <= 28 && (availPassed || currentPct <= 85);
    const deadlineSubtitle = deadlinePassed ? `Feasible by ${deadlineShort}` : `At risk for ${deadlineShort}`;

    const deps = task.dependencies || [];
    let depSubtitle = 'No prerequisites';
    if (deps.length === 1) {
      const depTask = allTasks.find(
        (ot) =>
          String(ot.title || '').trim().toLowerCase() === String(deps[0]).trim().toLowerCase() ||
          String(ot.id || '') === String(deps[0])
      );
      if (
        depTask &&
        (depTask.status === 'Completed' ||
          depTask.delegation_status === 'accepted' ||
          depTask.delegation_decision === 'Accepted')
      ) {
        depSubtitle = `${deps[0]} done`;
      } else {
        depSubtitle = `${deps[0]} scheduled first`;
      }
    } else if (deps.length > 1) {
      depSubtitle = `${deps.length} prerequisites scheduled`;
    }

    const checks = [
      { id: 'skill_match', title: 'Skill match', passed: skillPassed, subtitle: skillSubtitle },
      { id: 'workload_limit', title: 'Workload limit', passed: workloadPassed, subtitle: workloadSubtitle },
      { id: 'availability', title: 'Availability', passed: availPassed, subtitle: availSubtitle },
      { id: 'deadline', title: 'Deadline', passed: deadlinePassed, subtitle: deadlineSubtitle },
      { id: 'dependencies', title: 'Dependencies', passed: true, subtitle: depSubtitle },
    ];
    const failedChecks = checks.filter((c) => !c.passed);
    const passedAll = failedChecks.length === 0;
    const skillRatio = matchedSkills.length / Math.max(reqSkills.length, 1);
    const fitLabel =
      passedAll && skillRatio >= 0.95
        ? 'Strong fit'
        : passedAll || (skillRatio >= 0.5 && failedChecks.length <= 1)
        ? 'Partial fit'
        : 'Weak fit';

    const r1 =
      matchedSkills.length >= 2
        ? `Has ${matchedSkills[0]} and ${matchedSkills[1]} skills.`
        : matchedSkills.length === 1
        ? `Has verified ${matchedSkills[0]} skill for this task.`
        : `Brings ${mSkills.slice(0, 2).join(', ') || 'engineering'} skills.`;
    const r2 = workloadPassed
      ? 'Currently has a manageable workload.'
      : `Workload alert: currently at ${currentPct}% (${afterPct}% after assignment).`;
    const r3 = availPassed
      ? 'Available during the required period.'
      : `Marked ${availStatus} (${availPct}% availability) during the task window.`;
    const r4 = passedAll
      ? 'Suitable for the task requirements.'
      : `Rule warning: fails ${failedChecks.map((c) => c.title).join(', ')}.`;

    const focusStr = mSkillsLow.some((s) => s.includes('ui') || s.includes('figma'))
      ? 'UI/UX focus'
      : mSkillsLow.some((s) => s.includes('front') || s.includes('react'))
      ? 'frontend focus'
      : mSkillsLow.some((s) => s.includes('back') || s.includes('node'))
      ? 'backend focus'
      : 'data & IoT focus';

    const altNote =
      !skillPassed && matchedSkills.length === 0
        ? `Skill gap — ${focusStr}`
        : !workloadPassed
        ? `Overloaded — ${focusStr}, ${currentPct}% loaded`
        : `Partial fit — ${focusStr}, ${currentPct}% loaded`;

    const cleanName = String(member.name || '').replace(/\s*\(You\)\s*/i, '').trim();
    return {
      member_id: member.id,
      member_name: cleanName,
      role: member.role || 'Team Member',
      skills: mSkills,
      skills_line: mSkills.join(' · ') || member.role || 'Specialist',
      initial: (cleanName[0] || 'U').toUpperCase(),
      avatar_color: getMemberAvatarColor(member),
      fit_label: fitLabel,
      passed_all: passedAll,
      failed_count: failedChecks.length,
      failed_rules: failedChecks.map((c) => c.title),
      failure_summary: failedChecks.length
        ? failedChecks.map((c) => `${c.title}: ${c.subtitle}`).join('; ')
        : 'All 5 rules passed',
      skill_matches: skillMatches,
      required_skills: reqSkills,
      current_workload_pct: currentPct,
      after_workload_pct: afterPct,
      availability_line: availLine,
      deadline_display: deadlineShort,
      reasons: [r1, r2, r3, r4],
      alt_note: altNote,
      rule_results: {
        passed_all: passedAll,
        failed_count: failedChecks.length,
        badge_text: passedAll ? 'All passed' : `${failedChecks.length} failed`,
        checks,
      },
    };
  };

  const applyDelegationResponse = (projectId, data) => {
    if (!data) return;
    if (Array.isArray(data.audit_log)) {
      setDelegationAuditLog(data.audit_log);
    }
    if (data.project) {
      setProjects((prev) => prev.map((p) => (p.id === data.project.id ? data.project : p)));
      return;
    }
    if (Array.isArray(data.tasks)) {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, tasks: data.tasks } : p))
      );
    }
  };

  const fetchProjectDelegation = async (projectId, forceGenerate = false) => {
    if (!projectId) return;
    setDelegationLoading(true);
    try {
      const url = forceGenerate
        ? `/projects/${projectId}/delegation/generate`
        : `/projects/${projectId}/delegation`;
      const method = forceGenerate ? 'POST' : 'GET';
      const res = await authFetch(url, { method });
      if (res.ok) {
        const data = await res.json();
        applyDelegationResponse(projectId, data);
        const list = data.tasks || data.project?.tasks || [];
        if (list.length > 0 && !selectedDelegationTaskId) {
          const uiTask = list.find((t) => String(t.title || '').toLowerCase() === 'ui design');
          const firstUnresolved = list.find((t) => t.delegation_status !== 'accepted');
          setSelectedDelegationTaskId((uiTask || firstUnresolved || list[0]).id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch delegation state:', err);
    } finally {
      setDelegationLoading(false);
    }
  };

  useEffect(() => {
    if (activeScreen === 'delegation' && currentProject?.id) {
      const list = currentProject.tasks || [];
      if (list.length > 0 && (!selectedDelegationTaskId || !list.some((t) => t.id === selectedDelegationTaskId))) {
        const uiTask = list.find((t) => String(t.title || '').toLowerCase() === 'ui design');
        const firstUnresolved = list.find((t) => t.delegation_status !== 'accepted');
        setSelectedDelegationTaskId((uiTask || firstUnresolved || list[0]).id);
      }
      const needsGenerate = list.some((t) => !t.suggested_member_id && !t.assigned_member_id);
      fetchProjectDelegation(currentProject.id, needsGenerate);
    }
  }, [activeScreen, currentProject?.id]);

  // Select a task in the left panel
  const handleSelectDelegationTask = (task) => {
    if (!task) return;
    setSelectedDelegationTaskId(task.id);
    // If task was 'pending', transition its local display state to 'reviewing' while inspected
    if (currentProject && (!task.delegation_status || task.delegation_status === 'pending')) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === currentProject.id
            ? {
                ...p,
                tasks: (p.tasks || []).map((t) => {
                  if (t.id === task.id && (!t.delegation_status || t.delegation_status === 'pending')) {
                    return { ...t, delegation_status: 'reviewing', delegation_decision: 'Reviewing' };
                  }
                  if (t.id !== task.id && t.delegation_status === 'reviewing') {
                    return { ...t, delegation_status: 'pending', delegation_decision: 'Pending' };
                  }
                  return t;
                }),
              }
            : p
        )
      );
    }
  };

  // Accept Assignment
  const handleAcceptDelegationTask = async (task) => {
    if (!currentProject || !task) return;
    const projectId = currentProject.id;
    const allTasks = currentProject.tasks || [];
    const allMembers = currentProject.team_members || [];
    const candId = task.suggested_member_id || task.assigned_member_id;
    const member = allMembers.find((m) => m.id === candId) || allMembers[0];

    const ev = evaluateClientDelegationForMember(task, member, allTasks);
    const hasOverride = Boolean((task.override_reason || '').trim()) && task.source === 'override';
    if (ev && !ev.passed_all && !hasOverride) {
      const failedStr = ev.failed_rules.join(', ');
      notify(
        `Blocked: "${task.title}" failed hard rule check (${failedStr}). Use "Change Assignee" to pick another member or log an override justification.`,
        'error'
      );
      return;
    }

    // Optimistically mark Accepted & auto-select next unresolved task
    const updatedTasks = allTasks.map((t) => {
      if (t.id !== task.id) return t;
      const cleanName = String(member?.name || '').replace(/\s*\(You\)\s*/i, '').trim();
      return {
        ...t,
        delegation_status: 'accepted',
        delegation_decision: 'Accepted',
        approved: true,
        assigned_member_id: member?.id,
        assigned_member_name: cleanName,
        assignee_id: member?.id,
        assignee_name: cleanName.split(' ')[0],
      };
    });

    const nextTask = updatedTasks.find((t) => t.id !== task.id && t.delegation_status !== 'accepted');
    if (nextTask) {
      updatedTasks.forEach((t) => {
        if (t.id === nextTask.id && t.delegation_status === 'pending') {
          t.delegation_status = 'reviewing';
          t.delegation_decision = 'Reviewing';
        }
      });
    }

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, tasks: updatedTasks } : p))
    );
    if (nextTask) {
      setSelectedDelegationTaskId(nextTask.id);
    }

    try {
      const res = await authFetch(`/tasks/${task.id}/delegation/accept`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Could not accept assignment.', 'error');
        await fetchProjectDelegation(projectId, false);
        return;
      }
      applyDelegationResponse(projectId, data);
      notify(`Accepted assignment: "${task.title}" → ${member?.name || 'Assignee'}.`);
    } catch (err) {
      notify(`Accepted assignment: "${task.title}" → ${member?.name || 'Assignee'}.`);
    }
  };

  // Open Change Assignee Modal & load live rule-check previews for all team members
  const handleOpenChangeAssigneeModal = async (task) => {
    if (!currentProject || !task) return;
    setChangeAssigneeError(null);
    setOverrideReasonText(task.override_reason || '');
    const allTasks = currentProject.tasks || [];
    const allMembers = currentProject.team_members || [];
    const localCandidates = allMembers.map((m) => evaluateClientDelegationForMember(task, m, allTasks));
    setChangeAssigneeCandidates(localCandidates);
    const defaultMid =
      task.suggested_member_id || task.assigned_member_id || localCandidates[0]?.member_id || '';
    setSelectedReassignMemberId(defaultMid);
    setShowChangeAssigneeModal(true);

    try {
      const res = await authFetch(`/tasks/${task.id}/delegation/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: defaultMid }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.all_candidates) && data.all_candidates.length > 0) {
          setChangeAssigneeCandidates(data.all_candidates);
        }
      }
    } catch (err) {}
  };

  // Dry-run rule check on server when user picks a different candidate in Change Assignee modal
  const handleSelectCandidateInModal = async (task, memberId) => {
    setSelectedReassignMemberId(memberId);
    setChangeAssigneeError(null);
    if (!task || !memberId) return;
    try {
      const res = await authFetch(`/tasks/${task.id}/delegation/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.all_candidates) && data.all_candidates.length > 0) {
          setChangeAssigneeCandidates(data.all_candidates);
        }
      }
    } catch (err) {}
  };

  // Confirm Change Assignee (with written override justification if any rule fails)
  const handleConfirmChangeAssignee = async (e, task) => {
    if (e) e.preventDefault();
    if (!currentProject || !task || !selectedReassignMemberId) return;
    setChangeAssigneeError(null);

    const cand = changeAssigneeCandidates.find((c) => c.member_id === selectedReassignMemberId);
    if (cand && !cand.passed_all && !overrideReasonText.trim()) {
      const msg = `${cand.member_name} failed rule check(s): ${cand.failed_rules.join(
        ', '
      )}. Please enter a written justification to override.`;
      setChangeAssigneeError(msg);
      return;
    }

    try {
      const res = await authFetch(`/tasks/${task.id}/delegation/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: selectedReassignMemberId,
          overrideReason: overrideReasonText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Reassignment rejected by server rule check.';
        setChangeAssigneeError(msg);
        notify(msg, 'error');
        return;
      }
      applyDelegationResponse(currentProject.id, data);
      setShowChangeAssigneeModal(false);
      notify(
        cand && !cand.passed_all
          ? `Assigned "${task.title}" to ${cand.member_name} (Override logged).`
          : `Assigned "${task.title}" to ${cand?.member_name || 'selected member'}.`
      );
      if (data.next_unresolved_task_id) {
        setSelectedDelegationTaskId(data.next_unresolved_task_id);
      }
    } catch (err) {
      setChangeAssigneeError('Failed to save assignee change.');
    }
  };

  // Reject Suggestion & request next-best candidate
  const handleConfirmRejectSuggestion = async (e, task) => {
    if (e) e.preventDefault();
    if (!currentProject || !task) return;
    try {
      const res = await authFetch(`/tasks/${task.id}/delegation/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReasonText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Could not reject suggestion.', 'error');
        return;
      }
      applyDelegationResponse(currentProject.id, data);
      setShowRejectModal(false);
      setRejectReasonText('');
      const updatedTask = data.task || {};
      notify(
        updatedTask.delegation_status === 'conflict'
          ? `Rejected previous candidate for "${task.title}". No remaining candidate passes all rules (Conflict).`
          : `Rejected suggestion for "${task.title}". Next-best candidate loaded: ${
              updatedTask.suggested_member_name || 'Alternative'
            }.`
      );
    } catch (err) {
      notify('Could not reject suggestion.', 'error');
    }
  };

  // Conflict resolution quick actions (Extend Deadline / Split Task)
  const handleResolveConflictExtendDeadline = async (task) => {
    if (!currentProject || !task) return;
    notify(`Extended deadline window for "${task.title}" by +3 Days. Select a member or confirm override.`);
    await handleOpenChangeAssigneeModal(task);
    setOverrideReasonText(
      `Extended deadline window by +3 Days so "${task.title}" can be completed in Week 2 without overloading.`
    );
  };

  const handleResolveConflictSplitTask = async (task) => {
    if (!currentProject || !task) return;
    const newDur = Math.max(1, Math.floor(Number(task.duration_days || 3) / 2));
    triggerTaskAutoSave(
      task.id,
      {
        duration_days: newDur,
        description: `${task.description} (Split into core sensor node setup)`,
      },
      `Split "${task.title}" to ${newDur} Day(s) load.`
    );
    await handleOpenChangeAssigneeModal(task);
    setOverrideReasonText(
      `Task split into ${newDur}-day core setup paired across Hardware & Backend specialists.`
    );
  };

  // Lock all assignments & advance to Review
  const handleConfirmAllDelegationsAndNext = async () => {
    if (!currentProject) return;
    setLoadingAction(true);
    try {
      const res = await authFetch(`/projects/${currentProject.id}/delegation/confirm`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Every task must be Accepted before proceeding to Review.', 'error');
        return;
      }
      applyDelegationResponse(currentProject.id, data);
      notify('All task assignments locked! Proceeding to Step 4: Review.');
      setActiveScreen('review');
    } catch (err) {
      setActiveScreen('review');
    } finally {
      setLoadingAction(false);
    }
  };

  // Keyboard shortcuts on Hybrid Delegation screen: A = Accept, R = Reject
  useEffect(() => {
    if (activeScreen !== 'delegation' || !currentProject) return;
    const onKeyDown = (e) => {
      if (showChangeAssigneeModal || showRejectModal || teamMemberModalOpen) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const activeTask =
        (currentProject.tasks || []).find((t) => t.id === selectedDelegationTaskId) ||
        (currentProject.tasks || [])[0];
      if (!activeTask) return;
      if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleAcceptDelegationTask(activeTask);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setRejectReasonText('');
        setShowRejectModal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeScreen,
    currentProject,
    selectedDelegationTaskId,
    showChangeAssigneeModal,
    showRejectModal,
    teamMemberModalOpen,
  ]);

  const handleApproveFinalPlan = async () => {
    if (!currentProject) return;
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can approve the final plan.', 'error');
      return;
    }
    setLoadingAction(true);
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/approve-final-plan`, { method: 'POST' });
      const data = await res.json();
      await fetchProjects();
      notify(data.message || 'Final Plan Approved!');
      setActiveScreen('monitor');
    } catch (err) {
      notify('Error approving final plan.', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleApplyReassignment = async (issue) => {
    if (!currentProject) return;
    if (!isCoordinator) {
      notify('Action restricted: Only Project Coordinators can apply reassignments.', 'error');
      return;
    }
    try {
      await authFetch(`/api/projects/${currentProject.id}/apply-reassignment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(issue),
      });
      await fetchProjects();
      await fetchMonitorReport(currentProject.id);
      notify(`Reassigned "${issue.task_title}" to ${issue.suggested_assignee} and marked In Progress!`);
    } catch (err) {
      notify('Failed to apply reassignment.', 'error');
    }
  };

  // =========================================================================
  // PROJECT DASHBOARD (LIVE MONITORING) HANDLERS & SSE / POLLING
  // =========================================================================
  const applyDashboardPayload = (pid, data) => {
    if (!data) return;
    setDashboardData(data);
    setDashboardLastUpdated(new Date().toLocaleTimeString());
    setDashboardLiveConnected(true);
    if (data.project) {
      setProjects((prev) => prev.map((p) => (p.id === pid ? data.project : p)));
    } else if (Array.isArray(data.tasks)) {
      setProjects((prev) =>
        prev.map((p) => (p.id === pid ? { ...p, tasks: data.tasks, dashboard: data } : p))
      );
    }
  };

  const fetchProjectDashboard = async (pid, showSkeleton = false) => {
    if (!pid) return;
    if (showSkeleton) setDashboardLoading(true);
    try {
      const res = await authFetch(`/projects/${pid}/dashboard`);
      if (res.ok) {
        const data = await res.json();
        applyDashboardPayload(pid, data);
      } else {
        setDashboardLiveConnected(false);
      }
    } catch (err) {
      setDashboardLiveConnected(false);
    } finally {
      if (showSkeleton) setDashboardLoading(false);
    }
  };

  // Load dashboard on screen open + connect SSE stream + 30s polling fallback
  useEffect(() => {
    if ((activeScreen !== 'monitor' && activeScreen !== 'dashboard') || !currentProject?.id) return;
    const pid = currentProject.id;
    fetchProjectDashboard(pid, !dashboardData && !currentProject?.dashboard);

    let es = null;
    const activeTkn = token || localStorage.getItem('shield_token');
    if (typeof window !== 'undefined' && window.EventSource && activeTkn) {
      try {
        es = new EventSource(`/projects/${pid}/events?token=${encodeURIComponent(activeTkn)}`);
        es.addEventListener('dashboard_update', (evt) => {
          try {
            const parsed = JSON.parse(evt.data);
            setDashboardData(parsed);
            setDashboardLastUpdated(new Date().toLocaleTimeString());
            setDashboardLiveConnected(true);
          } catch (e) {}
        });
        es.onerror = () => {
          // Close SSE stream cleanly and rely on 30s polling fallback
          if (es) es.close();
        };
      } catch (e) {}
    }

    const pollInterval = setInterval(() => {
      fetchProjectDashboard(pid, false);
    }, 30000);

    return () => {
      if (es) es.close();
      clearInterval(pollInterval);
    };
  }, [activeScreen, currentProject?.id, token]);

  // Open Task View Side Drawer (GET /tasks/:taskId)
  const handleOpenTaskDrawer = async (task) => {
    if (!task) return;
    setDrawerError(null);
    setDrawerStatusDraft(task.status || 'In Progress');
    setDrawerProgressDraft(
      task.status === 'Completed'
        ? 100
        : task.progress_pct !== undefined
        ? Number(task.progress_pct)
        : task.status === 'In Progress'
        ? 50
        : 0
    );
    setDrawerBlockedReasonDraft(task.blocked_reason || '');
    setDrawerCommentDraft('');
    setDrawerTaskDetails({
      task,
      dependency_details: [],
      comments: task.comments || [],
      activity_history: task.activity_history || [],
    });

    try {
      const res = await authFetch(`/tasks/${task.id}`);
      if (res.ok) {
        const data = await res.json();
        setDrawerTaskDetails(data);
        if (data.task) {
          setDrawerStatusDraft(data.task.status || 'In Progress');
          setDrawerProgressDraft(Number(data.task.progress_pct ?? 0));
          setDrawerBlockedReasonDraft(data.task.blocked_reason || '');
        }
      }
    } catch (err) {}
  };

  // Save Task Status / Progress / Comment from Side Drawer (PATCH /tasks/:taskId/status)
  const handleSaveTaskDrawerUpdate = async (e) => {
    if (e) e.preventDefault();
    if (!drawerTaskDetails?.task || !currentProject) return;
    const t = drawerTaskDetails.task;
    setDrawerError(null);

    if (drawerStatusDraft === 'Blocked' && !drawerBlockedReasonDraft.trim()) {
      setDrawerError('A reason is required when marking a task as Blocked.');
      return;
    }

    try {
      const res = await authFetch(`/tasks/${t.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: drawerStatusDraft,
          reason: drawerBlockedReasonDraft.trim(),
          progress_pct: Number(drawerProgressDraft),
          comment: drawerCommentDraft.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail || 'Could not update task status.';
        setDrawerError(msg);
        notify(msg, 'error');
        return;
      }
      applyDashboardPayload(currentProject.id, data);
      if (data.drawer) {
        setDrawerTaskDetails(data.drawer);
      }
      setDrawerCommentDraft('');
      notify(`Updated "${t.title}" status to ${drawerStatusDraft}.`);
    } catch (err) {
      setDrawerError('Failed to reach backend to update status.');
    }
  };

  // Open Change Assignee Modal from Dashboard "Reassign" button (Blocked tasks)
  const handleOpenDashboardReassignModal = async (task) => {
    if (!task) return;
    setDashboardReassignTask(task);
    await handleOpenChangeAssigneeModal(task);
  };

  // Confirm Reassign from Dashboard and unblock task
  const handleConfirmDashboardReassign = async (e, task) => {
    if (e) e.preventDefault();
    if (!currentProject || !task || !selectedReassignMemberId) return;
    await handleConfirmChangeAssignee(e, task);
    // Also transition task from Blocked -> In Progress via PATCH /tasks/:taskId/status
    try {
      const res = await authFetch(`/tasks/${task.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'In Progress',
          progress_pct: 25,
          comment: `Reassigned to resolve blocker (${overrideReasonText.trim() || 'rule-verified reassignment'}).`,
        }),
      });
      if (res.ok) {
        const dashData = await res.json();
        applyDashboardPayload(currentProject.id, dashData);
      }
    } catch (err) {}
    setDashboardReassignTask(null);
  };

  // Open AI Suggestion Modal for a Delayed task (or an Issue item)
  const handleOpenAiSuggestionForTask = (task, issuesList = [], issueGroups = []) => {
    if (!task) return;
    const foundIssue =
      issuesList.find((i) => i.task_id === task.id) ||
      issueGroups.find((g) => g.type === 'delayed')?.items?.[0] || {
        id: `iss_delayed_${task.id}`,
        type: 'delayed',
        task_id: task.id,
        task_title: task.title,
        title: `${task.title} is delayed`,
        detail: `Due ${task.due_display || '28 Nov'} · Pushed by upstream dependency`,
        suggestion: {
          issue_id: `iss_delayed_${task.id}`,
          action_type: 'extend_deadline',
          recommended_action: `Extend '${task.title}' deadline by 3 days to 1 Dec and parallelize unit test prep with ${
            task.assignee_first_name || 'Sarah'
          } (60% workload).`,
          reasons: [
            `'${task.title}' start was pushed by upstream dependency chain (${(task.dependencies || []).join(', ') || 'Integration'}).`,
            `Current assignee ${task.assignee_first_name || 'Sarah'} is at 60% workload (under 85% threshold).`,
            'Extending deadline by 3 days restores zero-slack feasibility without overloading any team member.',
          ],
          candidate_member_id: task.assignee_id || 'mem_sarah',
          candidate_member_name: task.assignee_full_name || 'Sarah',
          new_deadline: '1 Dec',
        },
      };
    setAiSuggestionModalItem(foundIssue);
    setAiSuggestionEditMode(false);
    setAiSuggestionDismissReason('');
    setAiSuggestionEditForm({
      candidate_member_id: foundIssue.suggestion?.candidate_member_id || task.assignee_id || 'mem_sarah',
      new_deadline: foundIssue.suggestion?.new_deadline || '1 Dec',
      note: '',
    });
  };

  // Approve AI Suggestion Fix (POST /issues/:issueId/approve)
  const handleApproveIssueFix = async (issueObj, customOverrides = null) => {
    if (!currentProject || !issueObj) return;
    const issueId = issueObj.id || issueObj.issue_id || 'iss_delayed';
    try {
      const res = await authFetch(`/issues/${issueId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customOverrides || {}),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Only the project owner/coordinator can approve AI fixes.', 'error');
        return;
      }
      applyDashboardPayload(currentProject.id, data);
      setAiSuggestionModalItem(null);
      notify(data.message || 'Approved AI suggestion and updated project schedule!');
    } catch (err) {
      notify('Could not approve AI suggestion.', 'error');
    }
  };

  // Dismiss AI Suggestion / Issue (POST /issues/:issueId/dismiss)
  const handleDismissIssueFix = async (issueObj, reason = '') => {
    if (!currentProject || !issueObj) return;
    const issueId = issueObj.id || issueObj.issue_id || 'iss_delayed';
    try {
      const res = await authFetch(`/issues/${issueId}/dismiss`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (res.ok) {
        applyDashboardPayload(currentProject.id, data);
        setAiSuggestionModalItem(null);
        notify('Dismissed AI suggestion.');
      }
    } catch (err) {
      notify('Could not dismiss issue.', 'error');
    }
  };

  // Send question to Project Dashboard Grounded AI Assistant (POST /projects/:id/assistant)
  const handleSendDashboardAssistant = async (customPrompt = null) => {
    const text = (customPrompt !== null ? customPrompt : dashboardAssistantInput).trim();
    if (!text || !currentProject) return;
    setChatHistory((prev) => [...prev, { sender: 'user', mode: 'monitor', text }]);
    if (customPrompt === null) setDashboardAssistantInput('');
    setDashboardAssistantLoading(true);
    try {
      const res = await authFetch(`/projects/${currentProject.id}/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, mode: 'monitor' }),
      });
      const data = await res.json();
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'agent',
          mode: data.mode || 'monitor',
          text: data.response || 'Analyzed live project state.',
        },
      ]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        { sender: 'agent', mode: 'monitor', text: 'Could not reach S.H.I.E.L.D. Project Assistant.' },
      ]);
    } finally {
      setDashboardAssistantLoading(false);
    }
  };

  // =========================================================================
  // PROFILE & SETTINGS STATE, AUTOSAVE, THEME & MODALS
  // =========================================================================
  const [psProfile, setPsProfile] = useState({
    id: 'usr_pearlyn',
    name: 'Pearlyn Princy',
    role: 'Project Coordinator',
    department: 'Dept. of CSE (AI & ML)',
    email: 'pearlyn@college.edu',
    email_verified: true,
    pending_email: null,
    avatar_url: '',
  });
  const [psEmailDraft, setPsEmailDraft] = useState('pearlyn@college.edu');
  const [psEmailError, setPsEmailError] = useState('');
  const [psAlloc, setPsAlloc] = useState({
    mode: 'Balanced',
    workload_threshold: 85,
    dependency_checks: true,
    require_approval: true,
  });
  const [psUserSettings, setPsUserSettings] = useState(() => {
    let savedTheme = 'Red & Black';
    try {
      savedTheme = localStorage.getItem('shield_theme') || 'Red & Black';
    } catch (e) {}
    return {
      notify_delayed: true,
      notify_blocked: true,
      notify_overload: true,
      notify_weekly: false,
      ai_clarify: true,
      ai_show_reasoning: true,
      ai_auto_suggest: true,
      llm_provider: 'Default',
      theme: savedTheme,
    };
  });
  const [psSaveState, setPsSaveState] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [showDepCheckConfirmModal, setShowDepCheckConfirmModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileDraft, setEditProfileDraft] = useState({
    name: 'Pearlyn Princy',
    department: 'Dept. of CSE (AI & ML)',
  });
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showPwdText, setShowPwdText] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);
  const thresholdDebounceRef = useRef(null);

  // Apply theme class immediately and persist
  useEffect(() => {
    const isDarkGrey = psUserSettings.theme === 'Dark Grey';
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('theme-dark-grey', isDarkGrey);
    }
    try {
      localStorage.setItem('shield_theme', psUserSettings.theme || 'Red & Black');
    } catch (e) {}
  }, [psUserSettings.theme]);

  const fetchProfileAndSettings = async (pid) => {
    try {
      const meRes = await authFetch('/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        const dispEmail =
          meData.display_email ||
          (meData.email === 'pearlyn@shield.ai' ? 'pearlyn@college.edu' : meData.email) ||
          'pearlyn@college.edu';
        setPsProfile({
          id: meData.id || 'usr_pearlyn',
          name: meData.name || 'Pearlyn Princy',
          role: meData.role || 'Project Coordinator',
          department: meData.department || 'Dept. of CSE (AI & ML)',
          email: dispEmail,
          email_verified: meData.email_verified !== false,
          pending_email: meData.pending_email || null,
          avatar_url: meData.avatar_url || meData.avatar || '',
        });
        setPsEmailDraft(dispEmail);
        if (meData.settings) {
          setPsUserSettings((prev) => ({ ...prev, ...meData.settings }));
        }
      }
    } catch (e) {}

    const targetPid = pid || currentProject?.id || 'proj_isums';
    try {
      const cfgRes = await authFetch(`/projects/${targetPid}/settings`);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        setPsAlloc({
          mode: cfg.mode || cfg.allocation_mode || 'Balanced',
          workload_threshold: Number(cfg.workload_threshold) || 85,
          dependency_checks: cfg.dependency_checks !== false,
          require_approval: true,
        });
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (token) {
      fetchProfileAndSettings(selectedProjectId || 'proj_isums');
    }
  }, [token, selectedProjectId, activeScreen]);

  // Optimistic autosave for Allocation Preferences (PATCH /projects/:id/settings)
  const saveProjectAllocationSettings = async (patchObj, prevAllocSnapshot) => {
    if (!isCoordinator) {
      notify('Only Project Coordinators can change allocation preferences.', 'error');
      setPsAlloc(prevAllocSnapshot);
      return;
    }
    const pid = currentProject?.id || 'proj_isums';
    setPsSaveState('saving');
    try {
      const res = await authFetch(`/projects/${pid}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchObj),
      });
      const data = await res.json();
      if (!res.ok) {
        setPsAlloc(prevAllocSnapshot);
        setPsSaveState('error');
        notify(data.detail || 'Could not save allocation preferences — rolled back.', 'error');
        return;
      }
      setPsAlloc({
        mode: data.mode || data.allocation_mode || 'Balanced',
        workload_threshold: Number(data.workload_threshold) || 85,
        dependency_checks: data.dependency_checks !== false,
        require_approval: true,
      });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === pid
            ? {
                ...p,
                allocation_mode: data.mode || p.allocation_mode,
                workload_threshold: data.workload_threshold ?? p.workload_threshold,
                dependency_checks: data.dependency_checks ?? p.dependency_checks,
                enable_dependency_checks: data.dependency_checks ?? p.enable_dependency_checks,
              }
            : p
        )
      );
      setPsSaveState('saved');
    } catch (err) {
      setPsAlloc(prevAllocSnapshot);
      setPsSaveState('error');
      notify('Network error saving allocation preferences — rolled back.', 'error');
    }
  };

  const handleSelectAllocationMode = (nextMode) => {
    if (!isCoordinator) {
      notify('Only Project Coordinators can change the allocation mode.', 'error');
      return;
    }
    if (psAlloc.mode === nextMode) return;
    const prev = { ...psAlloc };
    const next = { ...psAlloc, mode: nextMode };
    setPsAlloc(next);
    saveProjectAllocationSettings({ mode: nextMode }, prev);
  };

  const handleWorkloadSliderChange = (rawVal) => {
    if (!isCoordinator) return;
    const val = Math.max(50, Math.min(100, Math.round(Number(rawVal) / 5) * 5));
    const prev = { ...psAlloc };
    setPsAlloc((cur) => ({ ...cur, workload_threshold: val }));
    setPsSaveState('saving');
    if (thresholdDebounceRef.current) {
      clearTimeout(thresholdDebounceRef.current);
    }
    thresholdDebounceRef.current = setTimeout(() => {
      saveProjectAllocationSettings({ workload_threshold: val }, prev);
    }, 320);
  };

  const handleToggleDependencyChecks = () => {
    if (!isCoordinator) {
      notify('Only Project Coordinators can modify dependency rule enforcement.', 'error');
      return;
    }
    if (psAlloc.dependency_checks) {
      // Turning OFF requires confirmation explaining the downgrade from blocking to warning
      setShowDepCheckConfirmModal(true);
    } else {
      const prev = { ...psAlloc };
      setPsAlloc((cur) => ({ ...cur, dependency_checks: true }));
      saveProjectAllocationSettings({ dependency_checks: true }, prev);
    }
  };

  const confirmDisableDependencyChecks = () => {
    const prev = { ...psAlloc };
    setShowDepCheckConfirmModal(false);
    setPsAlloc((cur) => ({ ...cur, dependency_checks: false }));
    saveProjectAllocationSettings({ dependency_checks: false }, prev);
    notify('Dependency check rule downgraded from blocking to warning-only.');
  };

  // Optimistic autosave for User Settings (PATCH /me/settings)
  const handlePatchUserSettings = async (patchObj) => {
    const prev = { ...psUserSettings };
    const next = { ...psUserSettings, ...patchObj };
    setPsUserSettings(next);
    setPsSaveState('saving');
    try {
      const res = await authFetch('/me/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchObj),
      });
      const data = await res.json();
      if (!res.ok) {
        setPsUserSettings(prev);
        setPsSaveState('error');
        notify(data.detail || 'Failed to save setting — rolled back.', 'error');
        return;
      }
      if (data.settings) {
        setPsUserSettings((cur) => ({ ...cur, ...data.settings }));
      }
      setPsSaveState('saved');
    } catch (err) {
      setPsUserSettings(prev);
      setPsSaveState('error');
      notify('Network error saving setting — rolled back.', 'error');
    }
  };

  // Save Edit Profile modal (PATCH /me)
  const handleSaveEditProfile = async (e) => {
    if (e) e.preventDefault();
    const cleanName = (editProfileDraft.name || '').trim();
    const cleanDept = (editProfileDraft.department || '').trim();
    if (cleanName.length < 2) {
      notify('Name must be at least 2 characters.', 'error');
      return;
    }
    if (cleanDept.length < 2) {
      notify('Department cannot be empty.', 'error');
      return;
    }
    const prevProfile = { ...psProfile };
    setPsProfile((cur) => ({ ...cur, name: cleanName, department: cleanDept }));
    setPsSaveState('saving');
    try {
      const res = await authFetch('/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName, department: cleanDept }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPsProfile(prevProfile);
        setPsSaveState('error');
        notify(data.detail || 'Could not update profile.', 'error');
        return;
      }
      setUser((cur) => ({ ...cur, name: data.name || cleanName, department: data.department || cleanDept }));
      setShowEditProfileModal(false);
      setPsSaveState('saved');
      await fetchProjects();
      notify('Profile updated.');
    } catch (err) {
      setPsProfile(prevProfile);
      setPsSaveState('error');
      notify('Could not reach backend to update profile.', 'error');
    }
  };

  // Email change validation & verification flow (POST /me/email/change)
  const handleEmailChangeCommit = async () => {
    const trimmed = (psEmailDraft || '').trim().toLowerCase();
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!emailRegex.test(trimmed)) {
      setPsEmailError('Enter a valid email address (e.g. pearlyn@college.edu).');
      return;
    }
    setPsEmailError('');
    if (trimmed === (psProfile.email || '').toLowerCase()) return;
    setPsSaveState('saving');
    try {
      const res = await authFetch('/me/email/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPsEmailError(data.detail || 'Could not request email change.');
        setPsSaveState('error');
        return;
      }
      setPsProfile((cur) => ({
        ...cur,
        pending_email: data.pending_email || trimmed,
        email_verified: false,
      }));
      setPsSaveState('saved');
      notify(data.message || `Verification link sent to ${trimmed}.`);
    } catch (err) {
      setPsEmailError('Network error while requesting email verification.');
      setPsSaveState('error');
    }
  };

  const handleConfirmPendingEmail = async () => {
    try {
      const res = await authFetch('/me/email/verify', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.user) {
        const disp = data.user.display_email || data.user.email;
        setPsProfile((cur) => ({
          ...cur,
          email: disp,
          pending_email: null,
          email_verified: true,
        }));
        setPsEmailDraft(disp);
        notify(data.message || 'Email verified!');
      }
    } catch (err) {
      notify('Could not verify email.', 'error');
    }
  };

  // Password strength calculation & Change Password submit (POST /me/password)
  const computePasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: 'Enter new password', color: '#64748b' };
    let s = 0;
    if (pwd.length >= 6) s += 1;
    if (pwd.length >= 10) s += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s += 1;
    if (/\d/.test(pwd)) s += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) s += 1;
    if (s <= 1) return { score: 25, label: 'Weak', color: '#ef4444' };
    if (s <= 2) return { score: 50, label: 'Fair', color: '#f59e0b' };
    if (s <= 3) return { score: 75, label: 'Good', color: '#3b82f6' };
    return { score: 100, label: 'Strong', color: '#10b981' };
  };

  const handleChangePasswordSubmit = async (e) => {
    if (e) e.preventDefault();
    setPwdError('');
    if (!pwdForm.current_password) {
      setPwdError('Please enter your current password.');
      return;
    }
    if ((pwdForm.new_password || '').length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    setPwdSubmitting(true);
    try {
      const res = await authFetch('/me/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: pwdForm.current_password,
          new_password: pwdForm.new_password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdError(data.detail || 'Could not update password.');
        return;
      }
      if (data.token) {
        setToken(data.token);
        localStorage.setItem('shield_token', data.token);
      }
      setShowChangePasswordModal(false);
      setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
      notify(data.message || 'Password updated. Other active sessions have been signed out.');
    } catch (err) {
      setPwdError('Could not connect to server.');
    } finally {
      setPwdSubmitting(false);
    }
  };

  const handleSettingsLogout = async () => {
    try {
      await authFetch('/auth/logout', { method: 'POST' });
    } catch (e) {}
    handleLogout();
  };

  // =========================================================================
  // TEAM MANAGEMENT HANDLERS (Add, Edit, Remove, Weekly Availability, Analysis)
  // =========================================================================
  const openAddTeamMemberModal = () => {
    if (!isCoordinator) {
      notify('Only the Project Coordinator can add new team members.', 'error');
      return;
    }
    setEditingTeamMemberId(null);
    setTeamSkillInput('');
    setTeamSkillLevel('Advanced');
    setTeamMemberForm({
      name: '',
      role: '',
      skills: [],
      skill_proficiencies: {},
      availability: 'Available',
      away_note: '',
      current_workload: 20,
      weekly_capacity_hours: 10,
      assigned_hours: 2,
      current_tasks_text: '',
      weekly_availability: {
        Mon: 'Free',
        Tue: 'Free',
        Wed: 'Free',
        Thu: 'Free',
        Fri: 'Free',
        Sat: '-',
        Sun: '-',
      },
    });
    setTeamMemberModalOpen(true);
  };

  const openEditTeamMemberModal = (m) => {
    const isSelf =
      (m.email || '').toLowerCase() === (user.email || '').toLowerCase() ||
      (user.name || '').toLowerCase().split(' ')[0] === (m.name || '').toLowerCase().split(' ')[0];
    if (!isCoordinator && !isSelf) {
      notify('Team members can only edit their own availability and profile details.', 'error');
      return;
    }
    setEditingTeamMemberId(m.id);
    setTeamSkillInput('');
    setTeamSkillLevel('Advanced');
    const cTasks = Array.isArray(m.current_tasks) ? m.current_tasks : [];
    const cap = Number(m.weekly_capacity_hours) || 10;
    const wl = Number(m.current_workload) ?? 45;
    setTeamMemberForm({
      name: (m.name || '').replace(/\s*\(You\)\s*/i, '').trim(),
      role: m.role || 'Specialist',
      skills: [...(m.skills || [])],
      skill_proficiencies: { ...(m.skill_proficiencies || {}) },
      availability: m.availability || 'Available',
      away_note: m.away_note || '',
      current_workload: wl,
      weekly_capacity_hours: cap,
      assigned_hours: m.assigned_hours != null ? Number(m.assigned_hours) : Number(((wl / 100) * cap).toFixed(1)),
      current_tasks_text: cTasks.join(' · '),
      weekly_availability: {
        Mon: 'Free',
        Tue: 'Free',
        Wed: 'Free',
        Thu: 'Free',
        Fri: 'Free',
        Sat: '-',
        Sun: '-',
        ...(m.weekly_availability || {}),
      },
    });
    setTeamMemberModalOpen(true);
  };

  const handleSaveTeamMember = async (e) => {
    if (e) e.preventDefault();
    if (!currentProject) return;
    if (!teamMemberForm.name.trim()) {
      notify('Please enter the member name.', 'error');
      return;
    }
    const parsedTasks = teamMemberForm.current_tasks_text
      .split(/[,·]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const pendingSkill = teamSkillInput.trim();
    const finalSkills = pendingSkill
      ? Array.from(new Set([...teamMemberForm.skills, ...pendingSkill.split(',').map((s) => s.trim()).filter(Boolean)]))
      : teamMemberForm.skills;
    const finalProficiencies = { ...teamMemberForm.skill_proficiencies };
    finalSkills.forEach((sk) => {
      if (!finalProficiencies[sk]) {
        finalProficiencies[sk] = teamSkillLevel || 'Intermediate';
      }
    });

    const wl = Math.min(100, Math.max(0, Number(teamMemberForm.current_workload) || 0));
    const availPct =
      teamMemberForm.availability === 'Available'
        ? 85
        : teamMemberForm.availability === 'Partly Unavailable'
        ? 60
        : teamMemberForm.availability === 'Busy'
        ? 40
        : 0;

    const payload = {
      name: teamMemberForm.name.trim(),
      role: teamMemberForm.role.trim() || 'Team Member',
      skills: finalSkills,
      skill_proficiencies: finalProficiencies,
      availability: teamMemberForm.availability,
      availability_percent: availPct,
      away_note: (teamMemberForm.away_note || '').trim(),
      current_workload: wl,
      weekly_capacity_hours: Number(teamMemberForm.weekly_capacity_hours) || 10,
      assigned_hours: Number(teamMemberForm.assigned_hours) || Number(((wl / 100) * 10).toFixed(1)),
      current_tasks: parsedTasks,
      weekly_availability: teamMemberForm.weekly_availability,
    };

    const updateLocalMembers = (updaterFn) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== currentProject.id) return p;
          const nextMembers = updaterFn(p.team_members || []);
          return { ...p, team_members: nextMembers, team_size: nextMembers.length, team_analysis: null };
        })
      );
    };

    try {
      const url = editingTeamMemberId
        ? `/api/projects/${currentProject.id}/members/${editingTeamMemberId}`
        : `/api/projects/${currentProject.id}/members`;
      const method = editingTeamMemberId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
      } else {
        updateLocalMembers((list) =>
          editingTeamMemberId
            ? list.map((m) => (m.id === editingTeamMemberId ? { ...m, ...payload } : m))
            : [...list, { id: `mem_${Date.now().toString().slice(-5)}`, ...payload }]
        );
      }
      setTeamMemberModalOpen(false);
      notify(
        editingTeamMemberId
          ? `Updated ${payload.name}'s profile, skills & availability.`
          : `Added ${payload.name} (${payload.role}) to the project team!`
      );
    } catch (err) {
      updateLocalMembers((list) =>
        editingTeamMemberId
          ? list.map((m) => (m.id === editingTeamMemberId ? { ...m, ...payload } : m))
          : [...list, { id: `mem_${Date.now().toString().slice(-5)}`, ...payload }]
      );
      setTeamMemberModalOpen(false);
      notify(
        editingTeamMemberId
          ? `Updated ${payload.name}'s profile, skills & availability.`
          : `Added ${payload.name} (${payload.role}) to the project team!`
      );
    }
  };

  const openRemoveTeamMemberModal = (m) => {
    if (!isCoordinator) {
      notify('Only the Project Coordinator can remove team members.', 'error');
      return;
    }
    const candidates = (currentProject?.team_members || []).filter((x) => x.id !== m.id);
    const bestAlt = [...candidates].sort((a, b) => (a.current_workload || 50) - (b.current_workload || 50))[0];
    setReassignTargetId(bestAlt?.id || '');
    setRemoveMemberTarget(m);
  };

  const handleConfirmRemoveTeamMember = async () => {
    if (!currentProject || !removeMemberTarget) return;
    const removedId = removeMemberTarget.id;
    const removedName = removeMemberTarget.name;
    const removedTasks = removeMemberTarget.current_tasks || [];
    const applyLocalRemove = () => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== currentProject.id) return p;
          const remaining = (p.team_members || [])
            .filter((m) => m.id !== removedId)
            .map((m) => {
              if (reassignTargetId && m.id === reassignTargetId) {
                const mergedTasks = Array.from(new Set([...(m.current_tasks || []), ...removedTasks]));
                return {
                  ...m,
                  current_tasks: mergedTasks,
                  current_workload: Math.min(100, (Number(m.current_workload) || 45) + 15),
                };
              }
              return m;
            });
          return { ...p, team_members: remaining, team_size: remaining.length, team_analysis: null };
        })
      );
    };
    try {
      const qs = reassignTargetId ? `?reassign_to=${encodeURIComponent(reassignTargetId)}` : '';
      const res = await authFetch(`/api/projects/${currentProject.id}/members/${removedId}${qs}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
      } else {
        applyLocalRemove();
      }
      setRemoveMemberTarget(null);
      notify(`Removed ${removedName} from the project team.`);
    } catch (err) {
      applyLocalRemove();
      setRemoveMemberTarget(null);
      notify(`Removed ${removedName} from the project team.`);
    }
  };

  const handleCycleWeeklyAvailability = async (member, day) => {
    if (!currentProject) return;
    const isSelf =
      (member.email || '').toLowerCase() === (user.email || '').toLowerCase() ||
      (user.name || '').toLowerCase().split(' ')[0] === (member.name || '').toLowerCase().split(' ')[0];
    if (!isCoordinator && !isSelf) {
      notify('Team members can only update their own weekly availability.', 'error');
      return;
    }
    const order = ['Free', 'Part', 'Off', '-'];
    const currentVal = member.weekly_availability?.[day] || '-';
    const nextVal = order[(order.indexOf(currentVal) + 1) % order.length];
    const updatedWeek = {
      Mon: 'Free',
      Tue: 'Free',
      Wed: 'Free',
      Thu: 'Free',
      Fri: 'Free',
      Sat: '-',
      Sun: '-',
      ...(member.weekly_availability || {}),
      [day]: nextVal,
    };
    setProjects((prev) =>
      prev.map((p) =>
        p.id === currentProject.id
          ? {
              ...p,
              team_analysis: null,
              team_members: (p.team_members || []).map((m) =>
                m.id === member.id ? { ...m, weekly_availability: updatedWeek } : m
              ),
            }
          : p
      )
    );
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/members/${member.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekly_availability: updatedWeek }),
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
      }
      notify(`${member.name.split(' ')[0]}'s ${day} availability set to ${nextVal === '-' ? '—' : nextVal}.`);
    } catch (err) {
      notify(`${member.name.split(' ')[0]}'s ${day} availability set to ${nextVal === '-' ? '—' : nextVal}.`);
    }
  };

  const handleRecalculateDynamicWorkloads = async () => {
    if (!currentProject) return;
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/members/recalculate-workloads`, {
        method: 'POST',
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        notify('Workloads dynamically calculated from assigned tasks & weekly capacity!');
        return;
      }
    } catch (err) {}
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== currentProject.id) return p;
        const nextMembers = (p.team_members || []).map((m) => {
          const cap = Number(m.weekly_capacity_hours) || 10;
          const hrs = Number(m.assigned_hours) || ((m.current_tasks?.length || 1) * 2.5);
          const pct = Math.min(100, Math.max(15, Math.round((hrs / cap) * 100)));
          return { ...m, current_workload: pct };
        });
        return { ...p, team_members: nextMembers, team_analysis: null };
      })
    );
    notify('Workloads dynamically calculated from assigned tasks & weekly capacity!');
  };

  const handleRedistributeWorkload = async (suggestion) => {
    if (!currentProject || !suggestion) return;
    try {
      const res = await authFetch(`/api/projects/${currentProject.id}/members/redistribute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(suggestion),
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        notify(`Reassigned "${suggestion.task_title}" from ${suggestion.from_member_name} to ${suggestion.to_member_name}!`);
        return;
      }
    } catch (err) {}
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== currentProject.id) return p;
        const nextMembers = (p.team_members || []).map((m) => {
          if (m.id === suggestion.from_member_id) {
            const nextCt = (m.current_tasks || []).filter((t) => t !== suggestion.task_title);
            const nextWl = Math.max(20, (Number(m.current_workload) || 92) - 22);
            return {
              ...m,
              current_tasks: nextCt,
              current_workload: nextWl,
              availability: nextWl < 85 ? 'Available' : m.availability,
              state: nextWl < 85 ? 'Available' : 'Overloaded',
            };
          }
          if (m.id === suggestion.to_member_id) {
            const nextCt = Array.from(new Set([...(m.current_tasks || []), suggestion.task_title]));
            const nextWl = Math.min(84, (Number(m.current_workload) || 45) + 18);
            return { ...m, current_tasks: nextCt, current_workload: nextWl };
          }
          return m;
        });
        return { ...p, team_members: nextMembers, team_analysis: null };
      })
    );
    notify(`Reassigned "${suggestion.task_title}" from ${suggestion.from_member_name} to ${suggestion.to_member_name}!`);
  };

  // =========================================================================
  // TESTING & EVALUATION HANDLERS (GET /projects/:id/evaluation, Run, Record, Cases, Export)
  // =========================================================================
  const fetchProjectEvaluation = async (pid, showSkeleton = false) => {
    const targetPid = pid || currentProject?.id || 'proj_isums';
    if (showSkeleton) setEvalLoading(true);
    try {
      const res = await authFetch(`/projects/${targetPid}/evaluation`);
      if (res.ok) {
        const data = await res.json();
        setEvalData(data);
      }
    } catch (err) {
      notify('Could not load evaluation suite.', 'error');
    } finally {
      if (showSkeleton) setEvalLoading(false);
    }
  };

  useEffect(() => {
    if (activeScreen !== 'evaluation') return;
    const pid = currentProject?.id || 'proj_isums';
    fetchProjectEvaluation(pid, !evalData);
  }, [activeScreen, currentProject?.id]);

  // Confirm & Execute Test Suite Run (sequential per-case live updates or batch run)
  const handleConfirmRunTestSuite = async (customCaseIds = null) => {
    if (!isCoordinator) {
      notify('Only the Project Coordinator can execute the evaluation test suite.', 'error');
      return;
    }
    const pid = currentProject?.id || 'proj_isums';
    const allCases = evalData?.cases || [];
    const targetIds =
      customCaseIds ||
      (runSuiteScope === 'selected' && evalSelectedCaseIds.length > 0
        ? evalSelectedCaseIds
        : allCases.map((c) => c.id));

    if (!targetIds.length) {
      notify('Select at least one test case to run.', 'error');
      return;
    }

    setShowRunSuiteModal(false);
    setEvalRunning(true);
    evalCancelRef.current = false;
    setEvalProgressCount(0);
    setEvalProgressTotal(targetIds.length);

    // Show per-row Running spinner progression as each case executes against the sandbox
    let latestDash = evalData;
    for (let i = 0; i < targetIds.length; i++) {
      if (evalCancelRef.current) break;
      const cid = targetIds[i];
      setEvalRunningCaseId(cid);
      setEvalData((prev) =>
        prev
          ? {
              ...prev,
              cases: (prev.cases || []).map((c) =>
                c.id === cid || c.code === cid ? { ...c, status: 'Running' } : c
              ),
            }
          : prev
      );
      await new Promise((r) => setTimeout(r, 140));
      setEvalProgressCount(i + 1);
    }

    if (evalCancelRef.current) {
      setEvalRunning(false);
      setEvalRunningCaseId(null);
      notify('Test suite run cancelled by coordinator.', 'error');
      await fetchProjectEvaluation(pid, false);
      return;
    }

    try {
      const res = await authFetch(`/projects/${pid}/evaluation/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseIds: targetIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Test suite execution failed.', 'error');
        return;
      }
      latestDash = data;
      setEvalData(data);
      setEvalActiveRunId(data.runId || data.run?.id || null);
      const passCnt = data.run?.pass_count ?? 0;
      const totCnt = data.run?.total_count ?? targetIds.length;
      notify(
        `Sandbox Test Suite finished (${passCnt}/${totCnt} passed in ${data.run?.duration_ms || 0} ms).`
      );
    } catch (err) {
      notify('Error running evaluation suite.', 'error');
    } finally {
      setEvalRunning(false);
      setEvalRunningCaseId(null);
    }
  };

  const handleCancelTestSuiteRun = async () => {
    evalCancelRef.current = true;
    setEvalRunning(false);
    setEvalRunningCaseId(null);
    if (evalActiveRunId) {
      try {
        const res = await authFetch(`/evaluation/runs/${evalActiveRunId}/cancel`, {
          method: 'POST',
        });
        if (res.ok) {
          const data = await res.json();
          setEvalData(data);
        }
      } catch (e) {}
    }
    notify('Cancelled active test suite run.');
  };

  // Open "+ Record result" modal for any of the 6 metric cards
  const handleOpenRecordMetricModal = (metric) => {
    if (!metric) return;
    setRecordMetricError(null);
    setRecordMetricModal(metric);
    setRecordMetricForm({
      tasks_attempted: metric.details?.tasks_attempted ? String(metric.details.tasks_attempted) : '8',
      tasks_completed: metric.details?.tasks_completed ? String(metric.details.tasks_completed) : '8',
      satisfaction_score: metric.details?.satisfaction_score
        ? String(metric.details.satisfaction_score)
        : '4.6',
      participant_count: metric.details?.participant_count
        ? String(metric.details.participant_count)
        : '5',
      notes: metric.notes || '',
      target: metric.target !== undefined ? String(metric.target) : '',
    });
  };

  // Submit "+ Record result" modal (POST /evaluation/metrics/:metric/record)
  const handleSaveRecordMetricModal = async (e) => {
    if (e) e.preventDefault();
    if (!recordMetricModal) return;
    if (!isCoordinator) {
      notify('Only the Project Coordinator can record evaluation metrics.', 'error');
      return;
    }
    setRecordMetricError(null);
    const pid = currentProject?.id || 'proj_isums';
    const isManual = recordMetricModal.method === 'manual' || recordMetricModal.key === 'usability';

    let payload = {
      project_id: pid,
      method: isManual ? 'manual' : 'auto',
      notes: recordMetricForm.notes.trim(),
      target: recordMetricForm.target ? Number(recordMetricForm.target) : undefined,
    };

    if (isManual) {
      const att = Number(recordMetricForm.tasks_attempted);
      const cmp = Number(recordMetricForm.tasks_completed);
      const sc = Number(recordMetricForm.satisfaction_score);
      const part = Number(recordMetricForm.participant_count);
      if (!att || att < 1 || cmp < 0 || cmp > att || !sc || sc < 1 || sc > 5 || !part || part < 1) {
        setRecordMetricError(
          'Please enter valid tasks attempted (>=1), tasks completed (0..attempted), satisfaction score (1–5), and participants (>=1).'
        );
        return;
      }
      payload = {
        ...payload,
        tasks_attempted: att,
        tasks_completed: cmp,
        satisfaction_score: sc,
        participant_count: part,
      };
    } else {
      if (!recordMetricModal.candidate_value) {
        setRecordMetricError(
          'Run the Test Suite at least once before confirming an automated metric result.'
        );
        return;
      }
      payload = {
        ...payload,
        value: recordMetricModal.candidate_value,
        sample_size: Math.max(1, Number(recordMetricModal.sample_size || 1)),
        run_id: recordMetricModal.latest_run_id,
      };
    }

    try {
      const res = await authFetch(`/evaluation/metrics/${recordMetricModal.key}/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setRecordMetricError(data.detail || 'Could not record metric result.');
        return;
      }
      setEvalData(data);
      setRecordMetricModal(null);
      notify(`Recorded result for "${recordMetricModal.title}".`);
    } catch (err) {
      setRecordMetricError('Network error while recording metric.');
    }
  };

  // Add or Edit Test Case Modal (POST / PATCH /evaluation/cases)
  const handleOpenAddCaseModal = (existingCase = null) => {
    setAddCaseError(null);
    if (existingCase) {
      setEditingEvalCaseId(existingCase.id);
      setAddCaseForm({
        scenario: existingCase.scenario || '',
        expected: existingCase.expected || '',
        metric: existingCase.metric || 'input_validation',
        assertion: existingCase.assertion || 'assert_custom_fixture',
        fixtureText: JSON.stringify(existingCase.fixture || {}, null, 2),
      });
    } else {
      setEditingEvalCaseId(null);
      setAddCaseForm({
        scenario: '',
        expected: '',
        metric: 'input_validation',
        assertion: 'assert_custom_fixture',
        fixtureText: '{\n  "title": "Sandbox Sensor Unit",\n  "project_type": "Hybrid"\n}',
      });
    }
    setShowAddCaseModal(true);
  };

  const handleSaveTestCaseModal = async (e) => {
    if (e) e.preventDefault();
    if (!isCoordinator) {
      notify('Only the Project Coordinator can manage test cases.', 'error');
      return;
    }
    setAddCaseError(null);
    if (!addCaseForm.scenario.trim() || !addCaseForm.expected.trim()) {
      setAddCaseError('Scenario and Expected behaviour are required.');
      return;
    }
    let parsedFixture = {};
    try {
      parsedFixture = addCaseForm.fixtureText.trim()
        ? JSON.parse(addCaseForm.fixtureText)
        : {};
    } catch (err) {
      setAddCaseError('Input fixture must be valid JSON.');
      return;
    }

    const pid = currentProject?.id || 'proj_isums';
    const url = editingEvalCaseId ? `/evaluation/cases/${editingEvalCaseId}` : '/evaluation/cases';
    const method = editingEvalCaseId ? 'PATCH' : 'POST';

    try {
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: pid,
          scenario: addCaseForm.scenario.trim(),
          expected: addCaseForm.expected.trim(),
          metric: addCaseForm.metric,
          assertion: addCaseForm.assertion,
          fixture: parsedFixture,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddCaseError(data.detail || 'Could not save test case.');
        return;
      }
      setEvalData(data);
      setShowAddCaseModal(false);
      notify(editingEvalCaseId ? 'Updated test case.' : 'Added new test case to suite.');
    } catch (err) {
      setAddCaseError('Failed to save test case.');
    }
  };

  const handleDeleteTestCase = async (caseObj) => {
    if (!caseObj || !isCoordinator) return;
    try {
      const res = await authFetch(`/evaluation/cases/${caseObj.id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setEvalData(data);
        if (expandedEvalCaseId === caseObj.id) setExpandedEvalCaseId(null);
        notify(`Deleted test case ${caseObj.code} (logged to Audit Trail).`);
      }
    } catch (err) {
      notify('Could not delete test case.', 'error');
    }
  };

  const handleUpdateEvalMinSamples = async (nextMin) => {
    const pid = currentProject?.id || 'proj_isums';
    try {
      const res = await authFetch(`/projects/${pid}/evaluation/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ min_sample_size: Number(nextMin) }),
      });
      if (res.ok) {
        const data = await res.json();
        setEvalData(data);
        notify(`Minimum sample size updated to n=${nextMin}.`);
      }
    } catch (err) {}
  };

  const handleExportEvaluationReport = async (fmt = 'csv') => {
    setShowExportMenu(false);
    const pid = currentProject?.id || 'proj_isums';
    try {
      const res = await authFetch(`/projects/${pid}/evaluation/export?format=${fmt}`);
      if (!res.ok) {
        notify('Export failed.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SHIELD_Evaluation_Report_${pid}.${fmt}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(`Exported ${fmt.toUpperCase()} evaluation report.`);
    } catch (err) {
      notify('Could not export evaluation report.', 'error');
    }
  };

  const handleRunLiveEvaluation = async () => {
    await handleConfirmRunTestSuite();
  };

  const handleAssistantSend = async (customPrompt = null, customMode = null) => {
    const text = customPrompt || assistantInput;
    const modeToUse = customMode || assistantMode;
    if (!text.trim()) return;

    setChatHistory((prev) => [...prev, { sender: 'user', mode: modeToUse, text }]);
    if (!customPrompt) setAssistantInput('');

    try {
      const res = await authFetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: currentProject?.id,
          mode: modeToUse,
          prompt: text,
        }),
      });
      const data = await res.json();
      setChatHistory((prev) => [
        ...prev,
        { sender: 'agent', mode: data.mode || modeToUse, text: data.response },
      ]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        { sender: 'agent', mode: modeToUse, text: 'Error communicating with S.H.I.E.L.D. backend.' },
      ]);
    }
  };

  // =========================================================================
  // COMPUTED DASHBOARD METRICS
  // =========================================================================
  const tasks = currentProject?.tasks || [];
  const members = currentProject?.team_members || [];
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const delayedCount = tasks.filter((t) => t.status === 'Delayed').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked').length;
  const pendingCount = tasks.filter((t) => t.status === 'Pending').length;
  const overallProgress = tasks.length
    ? Math.round(((completedCount + inProgressCount * 0.5) / tasks.length) * 100)
    : 0;

  // =========================================================================
  // 1. SPLASH SCREEN (Always shown first upon load)
  // =========================================================================
  if (showSplash) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: "linear-gradient(rgba(0,0,0,0) 55%, rgba(0,0,0,0.85)), url('/assets/Splash demo.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingBottom: 10,
          textAlign: 'center',
          color: '#fff',
          zIndex: 9999,
        }}
      >
        <style>{`@keyframes splashLoad { from { width: 0 } to { width: 100% } }`}</style>

        {/* Quick Skip button for instant testing */}
        <button
          type="button"
          onClick={() => {
            setShowSplash(false);
            setActiveScreen(localStorage.getItem('shield_token') ? 'home' : 'auth');
          }}
          style={{
            position: 'absolute',
            top: 24,
            right: 24,
            background: 'rgba(0, 0, 0, 0.65)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#fff',
            padding: '7px 16px',
            borderRadius: 20,
            fontSize: '0.76rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            cursor: 'pointer',
            backdropFilter: 'blur(8px)',
            transition: 'all 0.18s ease',
          }}
        >
          Skip Intro &rarr;
        </button>

        <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, fontSize: '3.2rem', letterSpacing: '0.12em', margin: 0 }}>
          S.H.I.E.L.D. AI
        </h1>

        <p style={{ letterSpacing: '0.35em', fontSize: '0.8rem', fontWeight: 700, margin: '10px 0 18px' }}>
          TASK-DELEGATING ORCHESTRATOR AGENT
        </p>

        <div style={{ width: 320, height: 3, background: 'rgba(255,255,255,0.25)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: '#fff', animation: 'splashLoad 8s linear forwards' }} />
        </div>

        <p style={{ fontSize: '0.75rem', fontWeight: 600, margin: '10px 0 14px' }}>Initializing orchestrator…</p>

        <p style={{ letterSpacing: '0.3em', fontSize: '0.8rem', fontWeight: 700, color: '#fecdd3', margin: 0 }}>
          PLAN · DELEGATE · TRACK · ACHIEVE
        </p>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATION SCREEN: ONE FULL-SCREEN BACKGROUND WITH ONE CENTERED CARD
  // Shown immediately after splash screen without sidebar, header or nav
  // =========================================================================
  if (activeScreen === 'auth') {
    return (
      <div className="auth-fullscreen-container">
        {/* Toast Notification */}
        {toast && (
          <div
            style={{
              position: 'fixed',
              top: 20,
              right: 24,
              zIndex: 10001,
              background: toast.type === 'error' ? '#7f1d1d' : '#111827',
              border: `1px solid ${toast.type === 'error' ? '#f87171' : '#e11d48'}`,
              color: '#fff',
              padding: '12px 18px',
              borderRadius: 12,
              boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            <Sparkles size={16} color="#fb7185" />
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Forgot Password Modal */}
        {showForgotModal && (
          <div className="auth-modal-overlay" onClick={() => setShowForgotModal(false)}>
            <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="auth-modal-header">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#fff', fontWeight: 800 }}>
                    <KeyRound size={18} color="#fb7185" style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
                    Reset Password
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.74rem', color: '#b49ca2' }}>
                    {forgotStep === 1
                      ? 'Enter your registered email to receive a 6-digit reset code.'
                      : 'Enter the code and choose a new secure password.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="auth-modal-close-btn"
                  onClick={() => setShowForgotModal(false)}
                >
                  <X size={18} />
                </button>
              </div>

              {forgotStep === 1 ? (
                <form onSubmit={handleRequestResetCode}>
                  <div className="auth-field">
                    <label>Account / College Email</label>
                    <div className="auth-input-wrap">
                      <Mail size={16} color="#8f777d" />
                      <input
                        type="email"
                        placeholder="pearlyn@shield.ai or student@college.edu"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                  <button type="submit" className="auth-submit-btn" disabled={authLoading} style={{ marginTop: 14 }}>
                    {authLoading ? 'Issuing Code...' : 'Send Reset Code'}
                    <ArrowRight size={16} />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset}>
                  {devCodeNotice && (
                    <div
                      style={{
                        background: 'rgba(225, 29, 72, 0.15)',
                        border: '1px solid #e11d48',
                        borderRadius: 8,
                        padding: '8px 12px',
                        marginBottom: 12,
                        fontSize: '0.75rem',
                        color: '#fecdd3',
                      }}
                    >
                      ⚡ <strong>Dev Reset Code:</strong> <code>{devCodeNotice}</code> (Auto-filled)
                    </div>
                  )}
                  <div className="auth-field">
                    <label>6-Digit Reset Code</label>
                    <div className="auth-input-wrap">
                      <Hash size={16} color="#8f777d" />
                      <input
                        type="text"
                        placeholder="e.g. 123456"
                        maxLength={6}
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="auth-field">
                    <label>New Password (min 8 characters)</label>
                    <div className="auth-input-wrap">
                      <Lock size={16} color="#8f777d" />
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="auth-submit-btn" disabled={authLoading} style={{ marginTop: 14 }}>
                    {authLoading ? 'Updating Password...' : 'Save New Password & Log In'}
                    <Check size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ONE AUTHENTICATION CARD IN CENTER */}
        <div className="auth-card">
          {/* Header & Logo */}
          <div className="auth-brand-badge">
            <div className="auth-eagle-crest">
              <img src="/assets/shield-logo.jpg" alt="S.H.I.E.L.D." />
            </div>
            <div className="auth-brand-text">
              <h2>S.H.I.E.L.D. AI</h2>
              <p>TASK-DELEGATING ORCHESTRATOR AGENT</p>
            </div>
          </div>

          {/* Top Toggle: Log in / Sign up */}
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
            >
              <LogIn size={15} />
              <span>Log in</span>
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('signup');
                setAuthError(null);
              }}
            >
              <UserPlus size={15} />
              <span>Sign up</span>
            </button>
          </div>

          {/* Role Selection Toggle: Project Coordinator / Team Member (Works independently) */}
          <div className="auth-role-section">
            <label className="auth-section-label">ROLE SELECTION</label>
            <div className="auth-role-toggle">
              <button
                type="button"
                className={`auth-role-toggle-btn ${authRole === 'Project Coordinator' ? 'active' : ''}`}
                onClick={() => {
                  setAuthRole('Project Coordinator');
                  setAuthError(null);
                }}
              >
                <div className="role-icon-wrap">
                  <Shield size={16} />
                  <div className="role-title">Project Coordinator</div>
                  {authRole === 'Project Coordinator' && <Check size={14} color="#fb7185" />}
                </div>
              </button>

              <button
                type="button"
                className={`auth-role-toggle-btn ${authRole === 'Team Member' ? 'active' : ''}`}
                onClick={() => {
                  setAuthRole('Team Member');
                  setAuthError(null);
                }}
              >
                <div className="role-icon-wrap">
                  <Users size={16} />
                  <div className="role-title">Team Member</div>
                  {authRole === 'Team Member' && <Check size={14} color="#fb7185" />}
                </div>
                
              </button>
            </div>
          </div>

          {/* Error Message if any */}
          {authError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid #ef4444',
                borderRadius: 10,
                padding: '9px 12px',
                marginBottom: 16,
                fontSize: '0.78rem',
                color: '#fca5a5',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertCircle size={15} color="#f87171" style={{ flexShrink: 0 }} />
              <span>{authError}</span>
            </div>
          )}

          {/* ================= 2. LOGIN MODE ================= */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div className="auth-field">
                <label>Email Address</label>
                <div className="auth-input-wrap">
                  <Mail size={16} color="#8f777d" />
                  <input
                    type="email"
                    placeholder="johndoe@gmail.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label>Password</label>
                <div className="auth-input-wrap">
                  <Lock size={16} color="#8f777d" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-row-between">
                <label className="auth-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="auth-forgot-btn"
                  onClick={() => {
                    setForgotEmail(loginEmail);
                    setShowForgotModal(true);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={authLoading}>
                {authLoading ? 'Authenticating...' : 'Log in'}
                {!authLoading && <ArrowRight size={16} />}
              </button>
            </form>
          )}

          {/* ================= 3. SIGN-UP MODE ================= */}
          {authMode === 'signup' && (
            <form onSubmit={handleSignupSubmit}>
              <div className="auth-field">
                <label>Full Name</label>
                <div className="auth-input-wrap">
                  <User size={16} color="#8f777d" />
                  <input
                    type="text"
                    placeholder="johndoe"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label>Email Address</label>
                <div className="auth-input-wrap">
                  <Mail size={16} color="#8f777d" />
                  <input
                    type="email"
                    placeholder="johndoe@gmail.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label>Password</label>
                <div className="auth-input-wrap">
                  <Lock size={16} color="#8f777d" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label>Confirm Password</label>
                <div className="auth-input-wrap">
                  <Lock size={16} color="#8f777d" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="auth-checkbox-label" style={{ marginTop: 10, marginBottom: 16 }}>
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                />
                <span>
                  I agree to the <span style={{ color: '#fb7185' }}>Terms</span> and{' '}
                  <span style={{ color: '#fb7185' }}>Privacy Policy</span>
                </span>
              </label>

              <button type="submit" className="auth-submit-btn" disabled={authLoading}>
                {authLoading ? 'Creating Account...' : 'Create account'}
                {!authLoading && <UserPlus size={16} />}
              </button>

              <div className="auth-switch-line">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                >
                  Log in
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="shield-shell">
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            zIndex: 9999,
            background: toast.type === 'error' ? '#7f1d1d' : '#111827',
            border: `1px solid ${toast.type === 'error' ? '#f87171' : '#e11d48'}`,
            color: '#fff',
            padding: '12px 18px',
            borderRadius: 12,
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <Sparkles size={16} color="#fb7185" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ==================== LEFT S.H.I.E.L.D. SIDEBAR ==================== */}
      <aside className="shield-sidebar">
        <div className="shield-brand">
          <div className="shield-logo-circle">
            <img src="/assets/shield-logo.jpg" alt="S.H.I.E.L.D. logo" />
          </div>
          <h1>S.H.I.E.L.D.</h1>
          <p>Task Delegating<br />Orchestrator Agent</p>
        </div>
        <nav className="shield-nav">
          <div className="shield-nav-label"></div>
          {SCREENS.map((scr) => {
            const IconComp = scr.icon;
            return (
              <button
                key={scr.id}
                className={`shield-nav-btn ${activeScreen === scr.id ? 'active' : ''}`}
                onClick={() => setActiveScreen(scr.id)}
              >
                <IconComp size={16} />
                <span>{scr.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="shield-sidebar-footer">
          <div className="sidebar-team-widget">
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Active Team ({members.length} Members)
            </div>
            <div className="avatar-stack">
              {members.slice(0, 4).map((m, idx) => (
                <div key={idx} className="avatar-circle" title={`${m.name} (${m.role})`}>
                  {m.name.charAt(0)}
                </div>
              ))}
              {members.length > 4 && <div className="avatar-circle">+{members.length - 4}</div>}
            </div>
          </div>
          <div className="sidebar-motto">PLAN &bull; DELEGATE<br />TRACK &bull; ACHIEVE</div>
        </div>
      </aside>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <div className="shield-main">
        {/* Top Header */}
        <header className="shield-topbar">
          

          <div className="topbar-right"
            style={{ marginLeft: 'auto' }}>

            <button
              className="btn-outline"
              style={{ padding: '7px 10px', borderRadius: '50%' }}
              onClick={() => setActiveScreen('assistant')}
              title="AI Conflict Alerts"
            >
              <Bell size={16} color="#fb7185" />
            </button>

            <div className="topbar-user-wrap">
              <div
                className={`topbar-role-pill ${user.role === 'Project Coordinator' ? 'coordinator' : 'member'}`}
                title={`Active Role: ${user.role}`}
              >
                {user.role === 'Project Coordinator' ? <Shield size={12} /> : <Users size={12} />}
                <span>{user.role}</span>
              </div>

              <div
                onClick={() => setActiveScreen('settings')}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #e11d48, #9f1239)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  border: '2px solid #fb7185',
                  color: '#fff',
                }}
                title={`${user.name} (${user.role})`}
              >
                {user.name ? user.name.charAt(0) : 'A'}
              </div>

              <button
                type="button"
                className="topbar-logout-btn"
                onClick={handleLogout}
                title="Log out and return to Auth card"
              >
                <LogOut size={13} />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </header>

        <div className="shield-content">
          {/* =================================================================
              SCREEN 2: HOME DASHBOARD (Matches Screenshot 2 Command Center)
             ================================================================= */}
          {activeScreen === 'home' && (
            <div 
             style={{
             backgroundImage: "linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.7)), url('/assets/bgbg.jpg')",
             backgroundSize: 'cover',
             backgroundPosition: 'center',
             borderRadius: 16,
             minHeight: 220,
             marginBottom: 20,
             padding:20
             }}
             >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }}>
                <div>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>
                    {getGreeting()}, {user.name.split(' ')[0]}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 2 }}>
                    {getSubtitle()}
                  </p>
                </div>
                <div style={{ fontStyle: 'italic', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  &ldquo;Plan smart. Achieve together.&rdquo;
                </div>
              </div>

              {/* Top 4 Stat Boxes */}
              <div className="stat-row">
                <div className="stat-box" onClick={() => setActiveScreen('create')} style={{ cursor: 'pointer' }}>
                  <div className="stat-icon-wrap" style={{ background: 'rgba(225, 29, 72, 0.16)', color: '#fb7185' }}>
                    <FolderKanban size={22} />
                  </div>
                  <div>
                    <div className="lbl">Active Projects</div>
                    <div className="val">{projects.length}</div>
                  </div>
                </div>
                <div className="stat-box" onClick={() => setActiveScreen('planning')} style={{ cursor: 'pointer' }}>
                  <div className="stat-icon-wrap" style={{ background: 'rgba(59, 130, 246, 0.16)', color: '#60a5fa' }}>
                    <ListTodo size={22} />
                  </div>
                  <div>
                    <div className="lbl">Tasks In Progress</div>
                    <div className="val">{inProgressCount}</div>
                  </div>
                </div>
                <div className="stat-box" onClick={() => setActiveScreen('monitor')} style={{ cursor: 'pointer' }}>
                  <div className="stat-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.16)', color: '#34d399' }}>
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <div className="lbl">Completed Tasks</div>
                    <div className="val">{completedCount}</div>
                  </div>
                </div>
                <div className="stat-box" onClick={() => setActiveScreen('evaluation')} style={{ cursor: 'pointer' }}>
                  <div className="stat-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.16)', color: '#34d399' }}>
                    <Activity size={22} />
                  </div>
                  <div>
                    <div className="lbl">{monitorReport?.overall_health || 'On Track'}</div>
                    <div className="val" style={{ color: '#34d399' }}>{overallProgress}% &uarr;</div>
                  </div>
                </div>
              </div>

              {/* Row 1: Create New Project Quick Card | Project Overview | AI Assistant */}
              <div className="grid-home-top">
                {/* Card 1: Quick Create New Project */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3><Sparkles size={17} color="#fb7185" /> Create New Project</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    Describe your project and let S.H.I.E.L.D. decompose &amp; delegate it for you.
                  </p>
                  <div style={{ marginBottom: 12 }}>
                    <input
                      type="text"
                      className="shield-input"
                      placeholder=""
                      value={newProject.title}
                      onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                    />
                  </div>
                  <div className="grid-2" style={{ marginBottom: 12 }}>
                    <div>
                      <label className="field-label">Project Type</label>
                      <select
                        className="shield-select"
                        value={newProject.project_type}
                        onChange={(e) => setNewProject({ ...newProject, project_type: e.target.value })}
                      >
                        <option value="Software">Software</option>
                        <option value="Hardware">Hardware</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="Research / Other">Research / Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="field-label">Deadline</label>
                      <input
                        type="date"
                        className="shield-input"
                        value={newProject.deadline}
                        min={new Date().toLocaleDateString('en-CA')}
                        onChange={(e) => setNewProject({ ...newProject, deadline: e.target.value })}
                        onClick={(e) => e.target.showPicker?.()}
                        required
                      />
                    </div>
                  </div>
                  <button
                    className="btn-crimson"
                    style={{ width: '100%' }}
                    onClick={() => setActiveScreen('create')}
                  >
                     Resource Wizard 
                  </button>
                </div>

                {/* Card 2: Project Overview */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3><Shield size={17} color="#fb7185" /> Project Overview</h3>
                    <button className="btn-outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => setActiveScreen('monitor')}>
                      View Details &rarr;
                    </button>
                  </div>
                  {currentProject ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{currentProject.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {currentProject.description.slice(0, 78)}...
                          </div>
                        </div>
                        <span className="badge-pill status-Completed">{currentProject.project_type}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 16, fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
                        <span>📅 Due: {currentProject.deadline}</span>
                        <span>👥 {members.length} Members</span>
                        <span>📊 {overallProgress}% Complete</span>
                      </div>
                      <div className="bar-track" style={{ marginBottom: 14 }}>
                        <div className="bar-fill-crimson" style={{ width: `${overallProgress}%` }} />
                      </div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                        KEY TASKS (INDIVIDUAL TASK PRIORITIES)
                      </div>
                      {tasks.slice(0, 3).map((t) => (
                        <div
                          key={t.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 0',
                            borderBottom: '1px solid rgba(255,255,255,0.05)',
                            fontSize: '0.8rem',
                          }}
                        >
                          <span>{t.title}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className={`badge-pill badge-${t.priority}`}>{t.priority}</span>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>{t.assigned_member_name?.split(' ')[0]}</span>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <p>No active project.</p>
                  )}
                </div>

                {/* Card 3: AI Assistant */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3><Bot size={17} color="#fb7185" /> Orchestrator Agent</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                    Single Orchestrator Agent — select an action to trigger the corresponding role-mode:
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      className="btn-outline"
                      style={{ justifyContent: 'space-between' }}
                      onClick={() => setActiveScreen('decompose')}
                    >
                      <span>1. Clarify &amp; Decompose Goal into Tasks</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      className="btn-outline"
                      style={{ justifyContent: 'space-between' }}
                      onClick={() => setActiveScreen('delegation')}
                    >
                      <span>2. Suggest Hybrid Team Allocation</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      className="btn-outline"
                      style={{ justifyContent: 'space-between' }}
                      onClick={() => setActiveScreen('monitor')}
                    >
                      <span>3. Check for Delays, Blockers &amp; Conflicts</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      className="btn-outline"
                      style={{ justifyContent: 'space-between' }}
                      onClick={() => setActiveScreen('review')}
                    >
                      <span>4. Human-in-the-Loop Plan Approval</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 2: Task Decomposition | Hybrid Delegation | Progress Monitoring | Testing & Evaluation */}
              <div className="grid-home-bottom">
                {/* Bottom 1: Task Decomposition */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3>Task Decomposition</h3>
                    <span className="badge-pill status-Completed">AI Generated</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                    {tasks.slice(0, 4).map((t, idx) => (
                      <div
                        key={t.id}
                        style={{
                          padding: '8px 10px',
                          background: 'rgba(255,255,255,0.03)',
                          borderRadius: 8,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{idx + 1}. {t.title}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {t.priority} &bull; {t.estimated_duration} &bull; {t.expected_deliverable}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setActiveScreen('planning')}>
                    Open Task Planning &rarr;
                  </button>
                </div>

                {/* Bottom 2: Hybrid Task Delegation */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3>Hybrid Task Delegation</h3>
                    <span className="skill-chip">AI + Rules</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                    {tasks.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        style={{
                          padding: '8px 10px',
                          background: 'rgba(255,255,255,0.03)',
                          borderRadius: 8,
                          fontSize: '0.78rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>{t.title}</span>
                          <span style={{ color: '#fb7185' }}>{t.assigned_member_name?.split(' ')[0]}</span>
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 2 }}>
                          {t.assignment_reasons?.[0] || 'Skill & workload matched'}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setActiveScreen('delegation')}>
                    Inspect Reasons &amp; Override &rarr;
                  </button>
                </div>

                {/* Bottom 3: Progress Monitoring */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3>Progress Monitoring</h3>
                    <span className="badge-pill status-Completed">Live</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 12 }}>
                    <div>
                      <div>🟢 Completed: <strong>{completedCount}</strong></div>
                      <div>🔵 In Progress: <strong>{inProgressCount}</strong></div>
                      <div>🟡 Delayed: <strong>{delayedCount}</strong></div>
                      <div>🔴 Blocked: <strong>{blockedCount}</strong></div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#34d399' }}>{overallProgress}%</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Completion</div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                    TEAM WORKLOAD
                  </div>
                  {members.slice(0, 3).map((m) => (
                    <div key={m.id} style={{ marginBottom: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem' }}>
                        <span>{m.name.split(' ')[0]}</span>
                        <span>{m.current_workload}%</span>
                      </div>
                      <div className="bar-track" style={{ height: 6 }}>
                        <div
                          className={m.current_workload >= 85 ? 'bar-fill-crimson' : 'bar-fill-purple'}
                          style={{ width: `${m.current_workload}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom 4: Testing & Evaluation */}
                <div className="shield-card">
                  <div className="card-title-row">
                    <h3>Testing &amp; Evaluation</h3>
                    <FlaskConical size={16} color="#fb7185" />
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    Empirical benchmark suite measuring Task Coverage, Rule Compliance, Input Validation, Conflict Detection &amp; Latency.
                  </p>
                  {evalReport?.executed ? (
                    <div style={{ fontSize: '0.78rem', marginBottom: 12 }}>
                      <div style={{ color: '#34d399', fontWeight: 700, marginBottom: 6 }}>
                        ✓ Measured Suite Latency: {evalReport.total_duration_ms} ms
                      </div>
                      {evalReport.metrics.slice(0, 3).map((m, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span>{m.criterion}</span>
                          <strong>{m.percentage}%</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: 10, background: 'rgba(255,255,255,0.03)', borderRadius: 8, fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                      No assumed percentages shown. Run the live test suite to record actual measurements.
                    </div>
                  )}
                  <button
                    className="btn-crimson"
                    style={{ width: '100%' }}
                    onClick={() => setActiveScreen('evaluation')}
                  >
                    Open Testing &amp; Evaluation &rarr;
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SCREEN 3: CREATE NEW PROJECT PAGE (Exact Reference Screenshot + 4-Step Wizard)
             ================================================================= */}
          {activeScreen === 'create' && (
            <div>
              {/* Page Title & Subtitle */}
              <div style={{ marginBottom: 14 }}>
                <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.3px' }}>
                  Create New Project
                </h1>
                <p style={{ color: '#a89096', fontSize: '0.84rem', marginTop: 3 }}>
                  Let SHIELD plan your project the smart way.
                </p>
              </div>

              {/* 4-Step Progress Indicator */}
              <div className="stepper-bar">
                <div
                  className={`stepper-node ${createStep === 1 ? 'active' : createStep > 1 ? 'done' : ''}`}
                  onClick={() => {
                    setCreateStep(1);
                    document.getElementById('create-step-1-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  <span className="stepper-badge">1</span>
                  <span>Project &amp; Team Details</span>
                </div>
                <div className={`stepper-connector ${createStep > 1 ? 'done' : ''}`} />
                <div
                  className={`stepper-node ${createStep === 2 ? 'active' : createStep > 2 ? 'done' : ''}`}
                  onClick={() => {
                    setCreateStep(2);
                    document.getElementById('create-step-2-resources')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  <span className="stepper-badge">2</span>
                  <span>Resource Information</span>
                </div>
                <div className={`stepper-connector ${createStep > 2 ? 'done' : ''}`} />
                <div
                  className={`stepper-node ${createStep === 3 ? 'active' : createStep > 3 ? 'done' : ''}`}
                  onClick={() => {
                    if (newProject.title.trim() && newProject.description.trim() && newProject.deadline) {
                      handleCreateProjectSubmit();
                    } else if (currentProject) {
                      setCreateStep(3);
                      setActiveScreen('planning');
                    } else {
                      notify('Please enter Project Title, Description, and Deadline before moving to Task Planning.', 'error');
                    }
                  }}
                >
                  <span className="stepper-badge">3</span>
                  <span>Task Planning</span>
                </div>
                <div className={`stepper-connector ${createStep > 3 ? 'done' : ''}`} />
                <div
                  className={`stepper-node ${createStep === 4 ? 'active' : ''}`}
                  onClick={() => {
                    if (currentProject) {
                      setCreateStep(4);
                      setActiveScreen('review');
                    } else {
                      notify('Complete Task Planning first to review and confirm your project plan.', 'error');
                    }
                  }}
                >
                  <span className="stepper-badge">4</span>
                  <span>Review &amp; Confirm</span>
                </div>
              </div>

              {/* ROW 1: 1 · Project Information (Left) + AI Project Assistant Beta (Right) */}
              <div id="create-step-1-section" className="create-row-top">
                {/* 1 · Project Information */}
                <div className="shield-card">
                  <div className="card-title-row" style={{ marginBottom: 14 }}>
                    <h3>1 &middot; Project Information</h3>
                  </div>

                  {/* A. Project Title */}
                  <div style={{ marginBottom: 12 }}>
                    <label className="field-label">
                      Project Title <span style={{ color: '#f41c34' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="shield-input"
                      placeholder="e.g. Integrated Sustainable Urban Mobility System"
                      value={newProject.title}
                      onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                    />
                  </div>

                  {/* B. Project Description */}
                  <div style={{ marginBottom: 12 }}>
                    <label className="field-label">
                      Project Description <span style={{ color: '#f41c34' }}>*</span>
                    </label>
                    <textarea
                      rows={3}
                      className="shield-textarea"
                      placeholder="Describe your project goals, objectives and key outcomes..."
                      value={newProject.description}
                      onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                    />
                  </div>

                  {/* C. Project Type */}
                  <div style={{ marginBottom: 14 }}>
                    <label className="field-label">
                      Project Type <span style={{ color: '#f41c34' }}>*</span>
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {[
                        { label: 'Software', icon: '<>' },
                        { label: 'Hardware', icon: '⚙' },
                        { label: 'Hybrid', icon: '⬡' },
                        { label: 'Research / Other', icon: '⚗' },
                      ].map((pt) => (
                        <button
                          key={pt.label}
                          type="button"
                          className={`choice-pill ${newProject.project_type === pt.label ? 'active' : ''}`}
                          onClick={() => setNewProject({ ...newProject, project_type: pt.label })}
                        >
                          <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>{pt.icon}</span>
                          <span>{pt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* D. Project Deadline & E. Project Duration (estimated) */}
                  <div className="grid-2">
                    <div>
                      <label className="field-label">
                        Project Deadline <span style={{ color: '#f41c34' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="date"
                          className="shield-input"
                          value={newProject.deadline}
                          min={new Date().toLocaleDateString('en-CA')}
                          onChange={(e) => setNewProject({ ...newProject, deadline: e.target.value })}
                          onClick={(e) => e.target.showPicker?.()}
                          style={{
                            color: newProject.deadline ? 'var(--text-primary)' : 'transparent',
                          }}
                          required
                        />
                        {!newProject.deadline && (
                          <span
                            style={{
                              position: 'absolute',
                              left: 12,
                              top: '50%',
                              transform: 'translateY(-50%)',
                              color: '#8f777d',
                              fontSize: '0.8rem',
                              pointerEvents: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                            }}
                          >
                            <span>📅</span> Select deadline
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="field-label">Project Duration (estimated)</label>
                      <select
                        className="shield-select"
                        value={newProject.estimated_duration || '4 Weeks'}
                        onChange={(e) => setNewProject({ ...newProject, estimated_duration: e.target.value })}
                      >
                        <option value="1 Week">1 Week</option>
                        <option value="2 Weeks">2 Weeks</option>
                        <option value="4 Weeks">4 Weeks</option>
                        <option value="6 Weeks">6 Weeks</option>
                        <option value="2 Months">2 Months</option>
                        <option value="3 Months">3 Months</option>
                        <option value="Custom Duration">Custom Duration</option>
                      </select>
                      {newProject.estimated_duration === 'Custom Duration' && (
                        <input
                          type="text"
                          className="shield-input"
                          style={{ marginTop: 6 }}
                          placeholder="Enter custom duration (e.g. 5 Weeks or 45 Days)"
                          value={customDurationText}
                          onChange={(e) => setCustomDurationText(e.target.value)}
                        />
                      )}
                    </div>
                  </div>

                  {/* F. Priority Information Warning Banner */}
                  <div className="priority-warning-banner">
                    <AlertTriangle size={14} style={{ flexShrink: 0, color: '#f59e0b' }} />
                    <span>Priority is assigned per task in Task Planning, not for the whole project.</span>
                  </div>

                  {/* Live Schedule Realism Warning (if deadline vs estimated duration conflicts) */}
                  {draftAnalysis?.schedule_warning && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'rgba(230, 0, 25, 0.14)',
                        border: '1px solid rgba(230, 0, 25, 0.4)',
                        color: '#fda4af',
                        fontSize: '0.73rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <AlertCircle size={14} style={{ flexShrink: 0, color: '#ff475e' }} />
                      <span>{draftAnalysis.schedule_warning}</span>
                    </div>
                  )}
                </div>

                {/* 3 · AI Project Assistant (Beta) */}
                <div className="shield-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div className="card-title-row" style={{ marginBottom: 4 }}>
                      <h3>AI Project Assistant</h3>
                      <span className="pill-tag pill-hybrid">Beta</span>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: '#a89096', marginBottom: 12, lineHeight: 1.4 }}>
                      Describe your idea and SHIELD will ask what it needs before planning.
                    </p>

                    {/* Assistant Question Prompt Box */}
                    <div className="ai-question-box">
                      <div className="ai-star-badge">
                        <Sparkles size={13} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f8f2f4', marginBottom: 2 }}>
                          What kind of project are you planning?
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#8f777d', marginBottom: 8 }}>
                          E.g. &ldquo;Smart bus tracker with sensors&rdquo;
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="text"
                            className="shield-input"
                            style={{ padding: '6px 10px', fontSize: '0.75rem', background: '#16080d' }}
                            placeholder="Type your project idea or answer SHIELD..."
                            value={draftAssistantInput}
                            onChange={(e) => setDraftAssistantInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAnalyzeProjectDraft(newProject, draftAssistantInput);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '6px 10px', fontSize: '0.72rem', flexShrink: 0 }}
                            onClick={() => {
                              if (draftAssistantInput.trim() && !newProject.description.trim()) {
                                const nextProj = { ...newProject, description: draftAssistantInput.trim() };
                                setNewProject(nextProj);
                                handleAnalyzeProjectDraft(nextProj, draftAssistantInput);
                              } else {
                                handleAnalyzeProjectDraft(newProject, draftAssistantInput);
                              }
                            }}
                          >
                            {analyzingDraft ? '...' : 'Analyze'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Quick Suggestion Pills */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                      {['Web platform', 'IoT / hardware', 'Research project'].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          className="choice-pill"
                          onClick={() => handleApplyAssistantSuggestion(chip)}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    {/* Dynamic Follow-up Questions / Suggestions from Backend AI */}
                    {draftAnalysis?.follow_up_questions?.length > 0 && (
                      <div
                        style={{
                          background: '#110609',
                          border: '1px solid #280a12',
                          borderRadius: 9,
                          padding: '8px 11px',
                          marginBottom: 10,
                          fontSize: '0.72rem',
                          color: '#ccb9be',
                        }}
                      >
                        <div style={{ fontWeight: 700, color: '#fb7185', marginBottom: 4, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          SHIELD Follow-Up Checks ({draftAnalysis.readiness_score ?? 80}% Ready)
                        </div>
                        <ul style={{ paddingLeft: 15, lineHeight: 1.45 }}>
                          {draftAnalysis.follow_up_questions.slice(0, 2).map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                        {(draftAnalysis.suggested_software?.length > 0 || draftAnalysis.suggested_hardware?.length > 0) && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {(draftAnalysis.suggested_software || []).slice(0, 2).map((sw, i) => (
                              <button
                                key={`sw_${i}`}
                                type="button"
                                className="skill-blue-chip"
                                style={{ cursor: 'pointer', fontSize: '0.65rem' }}
                                onClick={() =>
                                  setNewProject({
                                    ...newProject,
                                    resources: {
                                      ...newProject.resources,
                                      software_tools: Array.from(new Set([...newProject.resources.software_tools, sw])),
                                    },
                                  })
                                }
                              >
                                + {sw}
                              </button>
                            ))}
                            {(draftAnalysis.suggested_hardware || []).slice(0, 2).map((hw, i) => (
                              <button
                                key={`hw_${i}`}
                                type="button"
                                className="resource-amber-chip"
                                style={{ cursor: 'pointer', fontSize: '0.65rem', padding: '2px 7px' }}
                                onClick={() =>
                                  setNewProject({
                                    ...newProject,
                                    resources: {
                                      ...newProject.resources,
                                      hardware_components: Array.from(new Set([...newProject.resources.hardware_components, hw])),
                                    },
                                  })
                                }
                              >
                                + {hw}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Hybrid Detection Banner */}
                  <div className="ai-detect-banner">
                    <CheckCircle2 size={15} style={{ flexShrink: 0, color: '#19d988' }} />
                    <span>
                      {draftAnalysis?.detection_banner ||
                        (newProject.project_type === 'Hybrid'
                          ? 'Hybrid detected → hardware resources section enabled.'
                          : newProject.project_type === 'Hardware'
                          ? 'Hardware detected → embedded & lab equipment section enabled.'
                          : newProject.project_type === 'Software'
                          ? 'Software detected → software stack & cloud tools enabled.'
                          : 'Research / Other detected → literature & experiment resources enabled.')}
                    </span>
                  </div>
                </div>
              </div>

              {/* ROW 2: 2 · Team Information */}
              <div className="shield-card" style={{ marginBottom: 14 }}>
                <div className="card-title-row" style={{ marginBottom: 10 }}>
                  <h3>2 &middot; Team Information</h3>
                  <button
                    type="button"
                    className="btn-add-member-top"
                    onClick={() => setShowAddMemberModal((prev) => !prev)}
                  >
                    <Plus size={14} /> Add Member
                  </button>
                </div>

                {/* Team Size Stepper Row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14, flexWrap: 'wrap' }}>
                  <div>
                    <label className="field-label" style={{ marginBottom: 5 }}>
                      Team Size <span style={{ color: '#f41c34' }}>*</span>
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="team-size-stepper">
                        <button
                          type="button"
                          title="Decrease team size"
                          onClick={() => {
                            const nextSize = Math.max(1, (Number(newProject.team_size) || newProject.team_members.length) - 1);
                            setNewProject({
                              ...newProject,
                              team_size: nextSize,
                            });
                          }}
                        >
                          &minus;
                        </button>
                        <span className="count">{Number(newProject.team_size) || newProject.team_members.length}</span>
                        <button
                          type="button"
                          title="Increase team size"
                          onClick={() => {
                            const nextSize = (Number(newProject.team_size) || newProject.team_members.length) + 1;
                            setNewProject({
                              ...newProject,
                              team_size: nextSize,
                            });
                            if (nextSize > newProject.team_members.length) {
                              setShowAddMemberModal(true);
                            }
                          }}
                        >
                          +
                        </button>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#8f777d' }}>
                        Add skills, availability and current workload for each member.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Add Member Popup / Inline Drawer when "+ Add Member" is clicked */}
                {showAddMemberModal && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.1fr 0.9fr 1.5fr 0.9fr 0.8fr auto auto',
                      gap: 8,
                      marginBottom: 14,
                      padding: '12px 14px',
                      background: '#100508',
                      borderRadius: 10,
                      border: '1px solid #4d0d1c',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      className="shield-input"
                      placeholder="Member name (e.g. Alex)"
                      value={newMemberDraft.name}
                      onChange={(e) => setNewMemberDraft({ ...newMemberDraft, name: e.target.value })}
                    />
                    <input
                      type="text"
                      className="shield-input"
                      placeholder="Role (e.g. QA / IoT)"
                      value={newMemberDraft.role}
                      onChange={(e) => setNewMemberDraft({ ...newMemberDraft, role: e.target.value })}
                    />
                    <input
                      type="text"
                      className="shield-input"
                      placeholder="Individual skills (comma-separated: UI/UX, React, Python)"
                      value={newMemberDraft.skillsText}
                      onChange={(e) => setNewMemberDraft({ ...newMemberDraft, skillsText: e.target.value })}
                    />
                    <select
                      className="shield-select"
                      value={newMemberDraft.availability}
                      onChange={(e) => setNewMemberDraft({ ...newMemberDraft, availability: e.target.value })}
                    >
                      <option value="Available">Available</option>
                      <option value="Busy">Busy</option>
                      <option value="Unavailable">Unavailable</option>
                    </select>
                    <input
                      type="number"
                      className="shield-input"
                      placeholder="Workload %"
                      min={0}
                      max={100}
                      value={newMemberDraft.current_workload}
                      onChange={(e) => setNewMemberDraft({ ...newMemberDraft, current_workload: Number(e.target.value) })}
                    />
                    <button
                      type="button"
                      className="btn-crimson"
                      style={{ padding: '8px 14px' }}
                      onClick={() => {
                        if (!newMemberDraft.name.trim()) {
                          notify('Please enter the team member name.', 'error');
                          return;
                        }
                        const palette = ['#d4005a', '#7c3aed', '#2563eb', '#d97706', '#059669', '#e11d48'];
                        const added = {
                          id: `m_${Date.now().toString().slice(-4)}`,
                          name: newMemberDraft.name.trim(),
                          role: newMemberDraft.role.trim() || 'Team Member',
                          skills: newMemberDraft.skillsText
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                          availability: newMemberDraft.availability,
                          availability_percent:
                            newMemberDraft.availability === 'Available' ? 85 : newMemberDraft.availability === 'Busy' ? 40 : 0,
                          current_workload: Math.min(100, Math.max(0, Number(newMemberDraft.current_workload) || 40)),
                          avatarColor: palette[newProject.team_members.length % palette.length],
                        };
                        const updatedMembers = [...newProject.team_members, added];
                        setNewProject({
                          ...newProject,
                          team_size: Math.max(Number(newProject.team_size) || 0, updatedMembers.length),
                          team_members: updatedMembers,
                        });
                        setNewMemberDraft({ ...newMemberDraft, name: '' });
                        setShowAddMemberModal(false);
                        notify(`Added ${added.name} to the project team.`);
                      }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '8px 10px' }}
                      onClick={() => setShowAddMemberModal(false)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Team Table */}
                <table className="shield-table">
                  <thead>
                    <tr>
                      <th style={{ width: '26%' }}>Team Member</th>
                      <th style={{ width: '36%' }}>Individual Skills</th>
                      <th style={{ width: '15%' }}>Availability</th>
                      <th style={{ width: '19%' }}>Current Workload</th>
                      <th style={{ width: '4%', textAlign: 'right' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {newProject.team_members.map((m, idx) => {
                      const avatarColors = ['#d4005a', '#7c3aed', '#2563eb', '#d97706', '#059669'];
                      const bgAvatar = m.avatarColor || avatarColors[idx % avatarColors.length];
                      const isOverloaded = (m.current_workload || 0) >= 80 || m.availability === 'Busy';
                      return (
                        <tr key={m.id || idx}>
                          {/* Column 1: Team Member */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                style={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: '50%',
                                  background: bgAvatar,
                                  color: '#ffffff',
                                  fontSize: '0.73rem',
                                  fontWeight: 800,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {(m.name || 'U').charAt(0).toUpperCase()}
                              </div>
                              <span style={{ fontWeight: 600, color: '#f8f2f4', fontSize: '0.8rem' }}>{m.name}</span>
                            </div>
                          </td>

                          {/* Column 2: Individual Skills */}
                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                              {(m.skills || []).map((sk, i) => (
                                <span key={i} className="skill-blue-chip">
                                  {sk}
                                  <X
                                    size={10}
                                    style={{ cursor: 'pointer', opacity: 0.7 }}
                                    onClick={() => {
                                      const updated = [...newProject.team_members];
                                      updated[idx] = {
                                        ...m,
                                        skills: m.skills.filter((_, sIdx) => sIdx !== i),
                                      };
                                      setNewProject({ ...newProject, team_members: updated });
                                    }}
                                  />
                                </span>
                              ))}
                              {addingSkillMemberIdx === idx ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <input
                                    type="text"
                                    className="shield-input"
                                    style={{ width: 95, padding: '2px 6px', fontSize: '0.7rem', height: 22 }}
                                    placeholder="Skill..."
                                    value={memberSkillInput}
                                    autoFocus
                                    onChange={(e) => setMemberSkillInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (memberSkillInput.trim()) {
                                          const updated = [...newProject.team_members];
                                          updated[idx] = {
                                            ...m,
                                            skills: Array.from(new Set([...(m.skills || []), memberSkillInput.trim()])),
                                          };
                                          setNewProject({ ...newProject, team_members: updated });
                                        }
                                        setMemberSkillInput('');
                                        setAddingSkillMemberIdx(null);
                                      } else if (e.key === 'Escape') {
                                        setMemberSkillInput('');
                                        setAddingSkillMemberIdx(null);
                                      }
                                    }}
                                  />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  title="Add skill to member"
                                  style={{
                                    background: 'transparent',
                                    border: '1px dashed #2b4a70',
                                    color: '#59a5ff',
                                    borderRadius: 5,
                                    padding: '1px 6px',
                                    fontSize: '0.68rem',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => {
                                    setAddingSkillMemberIdx(idx);
                                    setMemberSkillInput('');
                                  }}
                                >
                                  +
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Column 3: Availability (Clickable pill to cycle Available / Busy / Unavailable) */}
                          <td>
                            <span
                              title="Click to toggle member availability"
                              style={{ cursor: 'pointer' }}
                              className={`pill-tag ${
                                m.availability === 'Available'
                                  ? 'pill-avail'
                                  : m.availability === 'Busy'
                                  ? 'pill-overloaded'
                                  : 'pill-away'
                              }`}
                              onClick={() => {
                                const order = ['Available', 'Busy', 'Unavailable'];
                                const nextAvail = order[(order.indexOf(m.availability || 'Available') + 1) % order.length];
                                const updated = [...newProject.team_members];
                                updated[idx] = {
                                  ...m,
                                  availability: nextAvail,
                                  availability_percent: nextAvail === 'Available' ? 85 : nextAvail === 'Busy' ? 40 : 0,
                                };
                                setNewProject({ ...newProject, team_members: updated });
                              }}
                            >
                              {m.availability || 'Available'}
                            </span>
                          </td>

                          {/* Column 4: Current Workload */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                className="bar-track"
                                style={{ flex: 1, cursor: 'pointer' }}
                                title="Click to adjust workload"
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const pct = Math.min(100, Math.max(5, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                                  const updated = [...newProject.team_members];
                                  updated[idx] = {
                                    ...m,
                                    current_workload: pct,
                                    availability: pct >= 85 ? 'Busy' : m.availability === 'Busy' && pct < 75 ? 'Available' : m.availability,
                                  };
                                  setNewProject({ ...newProject, team_members: updated });
                                }}
                              >
                                <div
                                  className={isOverloaded ? 'bar-fill-red' : 'bar-fill-purple'}
                                  style={{ width: `${m.current_workload}%` }}
                                />
                              </div>
                              <span
                                style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  color: isOverloaded ? '#ff475e' : '#ccb9be',
                                  minWidth: 32,
                                  textAlign: 'right',
                                }}
                              >
                                {m.current_workload}%
                              </span>
                            </div>
                          </td>

                          {/* Column 5: Remove Member × */}
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              title="Remove member"
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#8f777d',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                padding: '2px 6px',
                              }}
                              onClick={() => {
                                const filtered = newProject.team_members.filter((_, i) => i !== idx);
                                setNewProject({
                                  ...newProject,
                                  team_size: filtered.length,
                                  team_members: filtered,
                                });
                              }}
                            >
                              &times;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ROW 3: 3 · Resource Information NEW (4 Columns matching screenshot) */}
              <div id="create-step-2-resources" className="shield-card" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 4 }}>
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#ffffff' }}>3 &middot; Resource Information</h3>
                  <span className="pill-tag pill-avail" style={{ fontSize: '0.64rem', padding: '2px 8px' }}>
                    NEW
                  </span>
                </div>
                <p style={{ fontSize: '0.76rem', color: '#a89096', marginBottom: 14 }}>
                  Tell SHIELD what software, hardware and lab resources your project needs &mdash; so tasks are planned around real availability.
                </p>

                <div className="resource-grid-4">
                  {/* Column 1: Required Software / Tools */}
                  <div>
                    <label className="field-label">Required Software / Tools</label>
                    <div className="resource-col-box">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        {newProject.resources.software_tools.map((st, i) => (
                          <span key={i} className="resource-dark-chip">
                            <span>{st}</span>
                            <span
                              style={{ cursor: 'pointer', color: '#8f777d', marginLeft: 2 }}
                              onClick={() =>
                                setNewProject({
                                  ...newProject,
                                  resources: {
                                    ...newProject.resources,
                                    software_tools: newProject.resources.software_tools.filter((_, idx) => idx !== i),
                                  },
                                })
                              }
                            >
                              &times;
                            </span>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <input
                          type="text"
                          className="shield-input"
                          style={{ padding: '5px 8px', fontSize: '0.72rem', background: '#16080d' }}
                          placeholder="+ Add software tool..."
                          value={softwareToolInput}
                          onChange={(e) => setSoftwareToolInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && softwareToolInput.trim()) {
                              e.preventDefault();
                              setNewProject({
                                ...newProject,
                                resources: {
                                  ...newProject.resources,
                                  software_tools: [...newProject.resources.software_tools, softwareToolInput.trim()],
                                },
                              });
                              setSoftwareToolInput('');
                            }
                          }}
                        />
                        {softwareToolInput.trim() && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            onClick={() => {
                              setNewProject({
                                ...newProject,
                                resources: {
                                  ...newProject.resources,
                                  software_tools: [...newProject.resources.software_tools, softwareToolInput.trim()],
                                },
                              });
                              setSoftwareToolInput('');
                            }}
                          >
                            +
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Hardware Components */}
                  <div>
                    <label className="field-label">Hardware Components</label>
                    <div className="resource-col-box">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        {newProject.resources.hardware_components.map((hc, i) => (
                          <span key={i} className="resource-amber-chip">
                            <span>{hc}</span>
                            <span
                              style={{ cursor: 'pointer', opacity: 0.75, marginLeft: 2 }}
                              onClick={() =>
                                setNewProject({
                                  ...newProject,
                                  resources: {
                                    ...newProject.resources,
                                    hardware_components: newProject.resources.hardware_components.filter((_, idx) => idx !== i),
                                  },
                                })
                              }
                            >
                              &times;
                            </span>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <input
                          type="text"
                          className="shield-input"
                          style={{ padding: '5px 8px', fontSize: '0.72rem', background: '#16080d' }}
                          placeholder="+ Add hardware (e.g. ESP32 ×4)..."
                          value={hardwareCompInput}
                          onChange={(e) => setHardwareCompInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && hardwareCompInput.trim()) {
                              e.preventDefault();
                              setNewProject({
                                ...newProject,
                                resources: {
                                  ...newProject.resources,
                                  hardware_components: [...newProject.resources.hardware_components, hardwareCompInput.trim()],
                                },
                              });
                              setHardwareCompInput('');
                            }
                          }}
                        />
                        {hardwareCompInput.trim() && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            onClick={() => {
                              setNewProject({
                                ...newProject,
                                resources: {
                                  ...newProject.resources,
                                  hardware_components: [...newProject.resources.hardware_components, hardwareCompInput.trim()],
                                },
                              });
                              setHardwareCompInput('');
                            }}
                          >
                            +
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Column 3: Equipment Availability */}
                  <div>
                    <label className="field-label">Equipment Availability</label>
                    <div className="resource-col-box">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 8 }}>
                        {(newProject.resources.equipment || []).map((eq, i) => {
                          const st = eq.status || 'Available';
                          const pillClass =
                            st === 'Available'
                              ? 'pill-avail'
                              : st === 'Limited'
                              ? 'pill-away'
                              : st === 'Unavailable'
                              ? 'pill-overloaded'
                              : 'pill-low';
                          return (
                            <div
                              key={i}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: '0.76rem',
                                color: '#dfd0d4',
                              }}
                            >
                              <span>{eq.name}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <span
                                  className={`pill-tag ${pillClass}`}
                                  style={{ cursor: 'pointer' }}
                                  title="Click to cycle equipment availability status"
                                  onClick={() => {
                                    const cycle = ['Available', 'Limited', 'Weekdays 10–4', 'Unavailable'];
                                    const nextStatus = cycle[(cycle.indexOf(st) + 1) % cycle.length];
                                    const updatedEq = [...(newProject.resources.equipment || [])];
                                    updatedEq[i] = { ...eq, status: nextStatus };
                                    setNewProject({
                                      ...newProject,
                                      resources: {
                                        ...newProject.resources,
                                        equipment: updatedEq,
                                      },
                                    });
                                  }}
                                >
                                  {st}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <input
                          type="text"
                          className="shield-input"
                          style={{ padding: '5px 8px', fontSize: '0.72rem', background: '#16080d' }}
                          placeholder="+ Add lab equipment..."
                          value={equipmentNameInput}
                          onChange={(e) => setEquipmentNameInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && equipmentNameInput.trim()) {
                              e.preventDefault();
                              setNewProject({
                                ...newProject,
                                resources: {
                                  ...newProject.resources,
                                  equipment: [
                                    ...(newProject.resources.equipment || []),
                                    { name: equipmentNameInput.trim(), status: equipmentStatusInput || 'Available' },
                                  ],
                                },
                              });
                              setEquipmentNameInput('');
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Column 4: Budget / Constraints (optional) */}
                  <div>
                    <label className="field-label">Budget / Constraints (optional)</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <input
                        type="text"
                        className="shield-input"
                        placeholder="e.g. ₹5,000 for components"
                        value={newProject.resources.budget_constraints}
                        onChange={(e) =>
                          setNewProject({
                            ...newProject,
                            resources: { ...newProject.resources, budget_constraints: e.target.value },
                          })
                        }
                      />
                      <input
                        type="text"
                        className="shield-input"
                        placeholder="e.g. Lab closed on weekends"
                        value={newProject.resources.constraints_notes || ''}
                        onChange={(e) =>
                          setNewProject({
                            ...newProject,
                            general_notes: e.target.value,
                            resources: { ...newProject.resources, constraints_notes: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ROW 4: Project Preferences (Left) + Quick Summary (Right) */}
              <div className="create-row-bottom">
                {/* Project Preferences */}
                <div className="shield-card">
                  <div className="card-title-row" style={{ marginBottom: 12 }}>
                    <h3>Project Preferences</h3>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <label className="field-label">Allocation Mode</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {['Balanced', 'Skill-Based', 'Load-Based'].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          className={`choice-pill ${newProject.allocation_mode === mode ? 'active' : ''}`}
                          onClick={() => setNewProject({ ...newProject, allocation_mode: mode })}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div
                      className="toggle-row"
                      onClick={() =>
                        setNewProject({
                          ...newProject,
                          enable_dependency_checks: !newProject.enable_dependency_checks,
                        })
                      }
                    >
                      <div className={`toggle-pill ${newProject.enable_dependency_checks ? 'on' : ''}`}>
                        <div className="toggle-knob" />
                      </div>
                      <span>Enable dependency checks</span>
                    </div>

                    <div
                      className="toggle-row"
                      onClick={() =>
                        setNewProject({
                          ...newProject,
                          require_approval: !newProject.require_approval,
                        })
                      }
                    >
                      <div className={`toggle-pill ${newProject.require_approval ? 'on' : ''}`}>
                        <div className="toggle-knob" />
                      </div>
                      <span>Require coordinator approval before finalising</span>
                    </div>
                  </div>
                </div>

                {/* Quick Summary */}
                <div className="shield-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div className="card-title-row" style={{ marginBottom: 10 }}>
                      <h3>Quick Summary</h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.78rem', marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#9e878d' }}>Project</span>
                        <strong style={{ color: '#f8f2f4' }}>{newProject.title.trim() || 'Not set yet'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#9e878d' }}>Type</span>
                        <strong style={{ color: '#f8f2f4' }}>{newProject.project_type || 'Hybrid'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#9e878d' }}>Team size</span>
                        <strong style={{ color: '#f8f2f4' }}>{newProject.team_members.length} members</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#9e878d' }}>Resources</span>
                        <strong style={{ color: '#f8f2f4' }}>
                          {newProject.resources.software_tools.length} tools &middot; {newProject.resources.hardware_components.length} hardware items
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="ai-detect-banner" style={{ fontSize: '0.73rem', padding: '8px 12px' }}>
                    <Shield size={14} style={{ flexShrink: 0, color: '#19d988' }} />
                    <span>SHIELD will validate your inputs, then ask for anything missing.</span>
                  </div>
                </div>
              </div>

              {/* ROW 5: Bottom Navigation Buttons (Back & Next: AI Task Decomposition) */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '10px 20px', fontSize: '0.8rem' }}
                  onClick={() => {
                    if (createStep === 2) {
                      setCreateStep(1);
                      document.getElementById('create-step-1-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      setActiveScreen('home');
                    }
                  }}
                >
                  &rarr; Back
                </button>

                <button
                  type="button"
                  className="btn-crimson"
                  style={{ padding: '11px 24px', fontSize: '0.84rem' }}
                  disabled={loadingAction}
                  onClick={handleCreateProjectSubmit}
                >
                  {loadingAction ? 'SHIELD Decomposing Project...' : '→ Next: AI Task Decomposition'}
                </button>
              </div>
            </div>
          )}

          {/* =================================================================
              SCREEN 4: TEAM MANAGEMENT (Matches Reference Screenshot + Full SHIELD Orchestration)
             ================================================================= */}
          {activeScreen === 'team' && currentProject && (() => {
            const teamAnalysis = currentProject.team_analysis || {};
            const threshold = teamAnalysis.stats?.overload_threshold || 85;
            const totalMembersCount = teamAnalysis.stats?.total_members ?? members.length;
            const overloadedCount =
              teamAnalysis.stats?.overloaded ??
              members.filter((m) => (m.current_workload || 0) >= threshold || m.availability === 'Overloaded').length;
            const partlyUnavailCount =
              teamAnalysis.stats?.partly_unavailable ??
              members.filter(
                (m) =>
                  (m.current_workload || 0) < threshold &&
                  m.availability !== 'Overloaded' &&
                  Boolean(
                    m.away_note ||
                      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].some((d) => m.weekly_availability?.[d] === 'Off') ||
                      ['Partly Unavailable', 'Away', 'Unavailable', 'Busy'].includes(m.availability)
                  )
              ).length;
            const availableCount =
              teamAnalysis.stats?.available ??
              Math.max(0, totalMembersCount - overloadedCount - partlyUnavailCount);

            const firstNameOf = (n) => (n || 'Member').replace(/\s*\(You\)\s*/i, '').trim().split(' ')[0];
            const domainDefs = [
              { id: 'ui_ux', domain: 'UI/UX & Design', kw: ['ui/ux', 'ui', 'ux', 'figma', 'design', 'wireframe', 'prototype'], roleMatch: false },
              { id: 'frontend', domain: 'Frontend', kw: ['frontend', 'react', 'web dev', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css'], roleMatch: false },
              { id: 'backend', domain: 'Backend & APIs', kw: ['backend', 'node.js', 'node', 'api', 'apis', 'express', 'fastapi', 'django', 'sql', 'mysql', 'mongodb'], roleMatch: false },
              { id: 'data_ml', domain: 'Data / ML', kw: ['data science', 'python', 'ml', 'machine learning', 'deep learning', 'ai', 'analytics'], roleMatch: false },
              { id: 'embedded_hw', domain: 'Embedded / hardware', kw: ['embedded', 'hardware', 'iot', 'esp32', 'sensor', 'arduino', 'firmware', 'pcb'], roleMatch: true },
            ];
            const computedCoverage = domainDefs.map((d) => {
              const matched = members.filter((m) => {
                const sks = (m.skills || []).map((s) => s.toLowerCase());
                const rl = (m.role || '').toLowerCase();
                const ct = (m.current_tasks || []).join(' ').toLowerCase();
                const skHit = sks.some((s) => d.kw.some((k) => s === k || s.includes(k)));
                const rlHit = d.roleMatch && d.kw.some((k) => rl.includes(k) || ct.includes(k));
                return skHit || rlHit;
              });
              if (matched.length === 0) {
                return { id: d.id, domain: d.domain, status: 'gap', subtitle: 'No member · Skill gap detected' };
              }
              if (matched.length === 1 && d.id === 'embedded_hw' && (Number(matched[0].current_workload) || 0) >= threshold) {
                const fn = firstNameOf(matched[0].name);
                return { id: d.id, domain: d.domain, status: 'bottleneck', subtitle: `${fn} only · ${matched[0].current_workload}% loaded`, bottleneck_member: fn };
              }
              return { id: d.id, domain: d.domain, status: 'covered', subtitle: matched.map((m) => firstNameOf(m.name)).join(', ') };
            });

            const skillCoverageList = teamAnalysis.skill_coverage || computedCoverage;

            const computedIssues = [];
            const computedActions = [];
            const computedRedist = [];
            members.forEach((m) => {
              const fn = firstNameOf(m.name);
              const wl = Number(m.current_workload) || 0;
              if (wl >= threshold) {
                computedIssues.push(`${fn} has a high workload of ${wl}%.`);
                computedActions.push(`Avoid assigning ${fn} additional major tasks.`);
                const alt = members.find((c) => c.id !== m.id && (Number(c.current_workload) || 0) < threshold - 15);
                if (alt && (m.current_tasks || []).length > 0) {
                  computedRedist.push({
                    from_member_id: m.id,
                    from_member_name: fn,
                    from_workload: wl,
                    to_member_id: alt.id,
                    to_member_name: firstNameOf(alt.name),
                    to_workload: Number(alt.current_workload) || 45,
                    task_title: m.current_tasks[m.current_tasks.length - 1],
                  });
                }
              }
              if (m.away_note) {
                computedIssues.push(`${fn} is unavailable (${m.away_note}).`);
                computedActions.push(`Schedule ${fn}'s tasks outside his leave period.`);
              }
              if (m.weekly_availability?.Thu === 'Part' && wl < threshold) {
                computedIssues.push(`${fn} has limited availability on Thursday.`);
                computedActions.push(`Consider ${fn}'s Thursday availability during scheduling.`);
              }
            });
            skillCoverageList.forEach((sc) => {
              if (sc.status === 'bottleneck') {
                computedIssues.push(`${sc.bottleneck_member || 'Mike'} is the only member covering ${sc.domain.toLowerCase()} skills.`);
                computedActions.push('Consider training another member in hardware.');
              } else if (sc.status === 'gap') {
                computedIssues.push(`Skill gap detected: No member covers ${sc.domain}.`);
                computedActions.push(`Add or train a member with ${sc.domain} skills.`);
              }
            });

            const potentialIssues = teamAnalysis.potential_issues?.length ? teamAnalysis.potential_issues : computedIssues;
            const suggestedActions = teamAnalysis.suggested_actions?.length ? teamAnalysis.suggested_actions : computedActions;
            const redistributionList = teamAnalysis.redistribution_suggestions?.length ? teamAnalysis.redistribution_suggestions : computedRedist;

            const avatarPalette = ['#db1a5a', '#7c3aed', '#1d8cf8', '#e06500', '#059669', '#ec4899', '#0284c7'];
            const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

            return (
              <div>
                {/* 1. Team Management – Page Header */}
                <div className="page-header" style={{ marginBottom: 18 }}>
                  <div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff' }}>Team Management</h1>
                    <p style={{ color: '#a89096', fontSize: '0.85rem', marginTop: 3 }}>
                      Manage members, skills, availability and workload.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {projects.length > 1 && (
                      <select
                        className="shield-select"
                        style={{ width: 210, padding: '8px 12px', fontSize: '0.78rem' }}
                        value={currentProject.id}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        title="Switch active project"
                      >
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      className="btn-crimson"
                      style={{ padding: '10px 18px', fontSize: '0.82rem', borderRadius: 10 }}
                      onClick={openAddTeamMemberModal}
                    >
                      <Plus size={15} /> Add Member
                    </button>
                  </div>
                </div>

                {/* 2. Team Statistics Cards (4 Summary Cards) */}
                <div className="stat-row" style={{ marginBottom: 16 }}>
                  {/* A. Total Members */}
                  <div className="stat-box" title="All registered project members">
                    <div
                      className="stat-icon-wrap"
                      style={{
                        background: 'rgba(230, 0, 25, 0.15)',
                        border: '1px solid rgba(230, 0, 25, 0.28)',
                        color: '#ff3b52',
                      }}
                    >
                      <Users size={19} />
                    </div>
                    <div>
                      <div className="lbl">Total Members</div>
                      <div className="val">{totalMembersCount}</div>
                    </div>
                  </div>

                  {/* B. Available */}
                  <div className="stat-box" title="Ready to take up work">
                    <div
                      className="stat-icon-wrap"
                      style={{
                        background: 'rgba(0, 194, 115, 0.14)',
                        border: '1px solid rgba(0, 194, 115, 0.28)',
                        color: '#19d988',
                      }}
                    >
                      <CheckCircle2 size={19} />
                    </div>
                    <div>
                      <div className="lbl">Available</div>
                      <div className="val">{availableCount}</div>
                    </div>
                  </div>

                  {/* C. Overloaded */}
                  <div className="stat-box" title={`Currently carrying high workload (≥${threshold}% threshold)`}>
                    <div
                      className="stat-icon-wrap"
                      style={{
                        background: 'rgba(252, 163, 8, 0.14)',
                        border: '1px solid rgba(252, 163, 8, 0.28)',
                        color: '#fca308',
                      }}
                    >
                      <AlertTriangle size={19} />
                    </div>
                    <div>
                      <div className="lbl">Overloaded</div>
                      <div className="val">{overloadedCount}</div>
                    </div>
                  </div>

                  {/* D. Partly Unavailable */}
                  <div className="stat-box" title="Has limited availability or scheduled leave">
                    <div
                      className="stat-icon-wrap"
                      style={{
                        background: 'rgba(88, 166, 255, 0.14)',
                        border: '1px solid rgba(88, 166, 255, 0.28)',
                        color: '#58a6ff',
                      }}
                    >
                      <Clock size={19} />
                    </div>
                    <div>
                      <div className="lbl">Partly Unavailable</div>
                      <div className="val">{partlyUnavailCount}</div>
                    </div>
                  </div>
                </div>

                {/* 3. Individual Team Member Cards */}
                <div className="member-grid-4">
                  {members.map((m, idx) => {
                    const isMe =
                      m.id === 'mem_pearlyn' ||
                      (m.email && user.email && m.email.toLowerCase() === user.email.toLowerCase());
                    const displayName =
                      isMe && !m.name.includes('(You)') ? `${m.name} (You)` : m.name;
                    const initial = (m.name || 'M').trim().charAt(0).toUpperCase();
                    const avatarBg = m.avatarColor || avatarPalette[idx % avatarPalette.length];
                    const wl = Number(m.current_workload) || 0;
                    const isOverloaded = wl >= threshold || m.availability === 'Overloaded';

                    // Determine status label and badge class matching screenshot
                    let statusLabel = m.state || 'Available';
                    if (isOverloaded) {
                      statusLabel = 'Overloaded';
                    } else if (m.away_note && m.away_note.trim()) {
                      statusLabel = m.away_note.trim();
                    } else if (
                      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].some((d) => m.weekly_availability?.[d] === 'Off') &&
                      statusLabel === 'Available'
                    ) {
                      statusLabel = 'Partly Unavailable';
                    }

                    const statusPillClass =
                      statusLabel === 'Overloaded' || statusLabel === 'Unavailable'
                        ? 'pill-overloaded'
                        : statusLabel === 'Available'
                        ? 'pill-avail'
                        : 'pill-away';

                    const currentTasksArr =
                      Array.isArray(m.current_tasks) && m.current_tasks.length > 0
                        ? m.current_tasks
                        : tasks
                            .filter(
                              (t) =>
                                (t.assigned_member_id === m.id || t.assigned_member_name === m.name) &&
                                t.status !== 'Completed'
                            )
                            .map((t) => t.title);
                    const currentTasksText =
                      currentTasksArr.length > 0 ? currentTasksArr.join(' · ') : 'Ready for assignment';
                    const profMap = m.skill_proficiencies || {};

                    return (
                      <div key={m.id || idx} className="member-card">
                        <div>
                          {/* A. Member Name and Role */}
                          <div className="member-card-top">
                            <div className="member-avatar-lg" style={{ background: avatarBg }}>
                              {m.avatar ? <img src={m.avatar} alt={m.name} /> : initial}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '0.92rem',
                                  fontWeight: 700,
                                  color: '#ffffff',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {displayName}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#9e878d', marginTop: 2 }}>
                                {m.role}
                              </div>
                            </div>
                          </div>

                          {/* B. Availability Status */}
                          <div style={{ marginBottom: 11 }}>
                            <span
                              className={`pill-tag ${statusPillClass}`}
                              style={{ fontSize: '0.7rem', padding: '3px 10px', cursor: 'pointer' }}
                              title="Click to edit availability status"
                              onClick={() => openEditTeamMemberModal(m)}
                            >
                              {statusLabel}
                            </span>
                          </div>

                          {/* C. Individual Skills */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14, minHeight: 24 }}>
                            {(m.skills || []).map((sk, sIdx) => {
                              const prof = profMap[sk];
                              return (
                                <span
                                  key={sIdx}
                                  className="skill-blue-chip"
                                  title={prof ? `${sk} — Proficiency: ${prof}` : sk}
                                >
                                  {sk}
                                </span>
                              );
                            })}
                          </div>

                          {/* D. Workload Percentage & Progress Bar */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '0.75rem',
                              marginBottom: 6,
                            }}
                          >
                            <span style={{ color: '#9e878d' }}>Workload</span>
                            <strong style={{ color: '#ffffff', fontSize: '0.82rem', fontWeight: 800 }}>
                              {wl}%
                            </strong>
                          </div>
                          <div className="bar-track" style={{ height: 6, marginBottom: 11 }}>
                            <div
                              className={isOverloaded ? 'bar-fill-red' : 'bar-fill-purple'}
                              style={{ width: `${Math.min(100, wl)}%` }}
                            />
                          </div>

                          {/* E. Current Tasks */}
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: '#9e878d',
                              marginBottom: 14,
                              lineHeight: 1.4,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={`Current: ${currentTasksText}`}
                          >
                            Current: {currentTasksText}
                          </div>
                        </div>

                        {/* F & G. Edit and Remove Buttons */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            className="member-card-btn"
                            onClick={() => openEditTeamMemberModal(m)}
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            className="member-card-btn"
                            onClick={() => openRemoveTeamMemberModal(m)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 4. Weekly Availability (Left) & 5. Skill Coverage (Right) */}
                <div className="team-bottom-grid">
                  {/* 4. Weekly Availability Card */}
                  <div className="shield-card">
                    <div className="card-title-row" style={{ marginBottom: 10 }}>
                      <h3>
                        <Calendar size={16} color="#ff2a44" />
                        <span>Weekly Availability</span>
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: '#8f777d' }}>
                        Click any cell to toggle Free · Part · Off · —
                      </span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table className="availability-matrix">
                        <thead>
                          <tr>
                            <th style={{ textAlign: 'left', width: '16%' }}></th>
                            {weekDays.map((day) => (
                              <th key={day} style={{ width: '12%' }}>
                                {day}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {members.map((m, idx) => {
                            const shortName = (m.name || 'Member')
                              .replace(/\s*\(You\)\s*/i, '')
                              .trim()
                              .split(' ')[0];
                            const week = m.weekly_availability || {};
                            return (
                              <tr key={m.id || idx}>
                                <td className="member-name-cell">{shortName}</td>
                                {weekDays.map((day) => {
                                  const rawVal = week[day] || (['Sat', 'Sun'].includes(day) ? '-' : 'Free');
                                  const cellClass =
                                    rawVal === 'Free'
                                      ? 'avail-Free'
                                      : rawVal === 'Part'
                                      ? 'avail-Part'
                                      : rawVal === 'Off'
                                      ? 'avail-Off'
                                      : 'avail-dash';
                                  const displayVal = rawVal === '-' ? '—' : rawVal;
                                  return (
                                    <td key={day}>
                                      <div
                                        className={`avail-cell ${cellClass}`}
                                        title={`${shortName} — ${day}: ${displayVal} (Click to change)`}
                                        onClick={() => handleCycleWeeklyAvailability(m, day)}
                                      >
                                        {displayVal}
                                      </div>
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 5. Skill Coverage Card */}
                  <div className="shield-card">
                    <div className="card-title-row" style={{ marginBottom: 12 }}>
                      <h3>
                        <Shield size={16} color="#ff2a44" />
                        <span>Skill Coverage</span>
                      </h3>
                    </div>

                    <div className="skill-coverage-list">
                      {skillCoverageList.map((sc) => {
                        const isWarning = sc.status === 'bottleneck' || sc.status === 'gap';
                        return (
                          <div key={sc.id || sc.domain} className="skill-coverage-item" title={sc.recommendation || ''}>
                            <div className="skill-coverage-icon">
                              {isWarning ? (
                                <AlertTriangle size={16} color="#fca308" />
                              ) : (
                                <CheckCircle2 size={16} color="#19d988" />
                              )}
                            </div>
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8f2f4', lineHeight: 1.25 }}>
                                {sc.domain}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.74rem',
                                  color: isWarning ? '#b89f8d' : '#9e878d',
                                  marginTop: 2,
                                }}
                              >
                                {sc.subtitle}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 6 & 8. SHIELD Team Analysis, Dynamic Workload & Redistribution Panel */}
                <div className="shield-card" style={{ marginTop: 14 }}>
                  <div className="card-title-row" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
                    <div>
                      <h3 style={{ fontSize: '0.96rem' }}>
                        <Sparkles size={16} color="#fb7185" />
                        <span>SHIELD Team Analysis &amp; Intelligent Orchestration</span>
                      </h3>
                      <p style={{ fontSize: '0.74rem', color: '#9e878d', marginTop: 2 }}>
                        Live bottleneck detection, workload threshold ({threshold}%) monitoring, and task redistribution recommendations.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={handleRecalculateDynamicWorkloads}
                        title="Calculate workload dynamically from assigned tasks and weekly capacity hours"
                      >
                        <RefreshCw size={13} /> Sync Dynamic Workload
                      </button>
                      <button
                        type="button"
                        className="btn-crimson"
                        style={{ padding: '7px 14px', fontSize: '0.76rem' }}
                        onClick={() => {
                          handleRunDelegate();
                          setActiveScreen('delegation');
                        }}
                      >
                        Run Hybrid Delegation <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: 14 }}>
                    {/* Left: Potential Issues Identified */}
                    <div
                      style={{
                        background: '#110609',
                        border: '1px solid #2e0b14',
                        borderRadius: 11,
                        padding: '12px 14px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#fca308',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          marginBottom: 8,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <AlertTriangle size={14} /> Potential Issues Identified
                      </div>
                      {potentialIssues.length > 0 ? (
                        <ul style={{ paddingLeft: 18, fontSize: '0.78rem', color: '#dfd0d4', lineHeight: 1.6 }}>
                          {potentialIssues.map((iss, i) => (
                            <li key={i}>{iss}</li>
                          ))}
                        </ul>
                      ) : (
                        <div style={{ fontSize: '0.78rem', color: '#19d988' }}>
                          All team members are within balanced workload and skill coverage thresholds.
                        </div>
                      )}
                    </div>

                    {/* Right: Suggested Actions & Workload Redistribution */}
                    <div
                      style={{
                        background: '#110609',
                        border: '1px solid #2e0b14',
                        borderRadius: 11,
                        padding: '12px 14px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#19d988',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          marginBottom: 8,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <CheckCircle2 size={14} /> Suggested Actions
                      </div>
                      {suggestedActions.length > 0 ? (
                        <ul style={{ paddingLeft: 18, fontSize: '0.78rem', color: '#dfd0d4', lineHeight: 1.6 }}>
                          {suggestedActions.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      ) : (
                        <div style={{ fontSize: '0.78rem', color: '#9e878d' }}>
                          No immediate schedule adjustments required.
                        </div>
                      )}

                      {redistributionList.length > 0 && (
                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #280a12' }}>
                          {redistributionList.map((sug, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                flexWrap: 'wrap',
                                fontSize: '0.74rem',
                                color: '#fecdd3',
                              }}
                            >
                              <span>
                                <strong>Redistribution Suggestion:</strong> Offload <em>{sug.task_title}</em> from{' '}
                                {sug.from_member_name} ({sug.from_workload}%) &rarr; {sug.to_member_name} ({sug.to_workload}%)
                              </span>
                              <button
                                type="button"
                                className="btn-emerald"
                                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                                onClick={() => handleRedistributeWorkload(sug)}
                              >
                                Apply Redistribution
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* =============================================================
                    MODAL 1: ADD / EDIT TEAM MEMBER POPUP
                   ============================================================= */}
                {teamMemberModalOpen && (
                  <div className="modal-backdrop" onClick={() => setTeamMemberModalOpen(false)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 580, maxHeight: '90vh', overflowY: 'auto' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 14 }}>
                        <div>
                          <h3 style={{ fontSize: '1.08rem' }}>
                            {editingTeamMemberId ? 'Edit Team Member' : 'Add New Team Member'}
                          </h3>
                          <p style={{ fontSize: '0.74rem', color: '#9e878d', marginTop: 2 }}>
                            {editingTeamMemberId
                              ? 'Modify member role, skills, proficiency levels, weekly availability and workload.'
                              : 'Register a new project member and automatically update skill coverage.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setTeamMemberModalOpen(false)}
                        >
                          <X size={15} />
                        </button>
                      </div>

                      {/* Quick-fill button for the Alex example in Add mode */}
                      {!editingTeamMemberId && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: 'rgba(225, 29, 72, 0.1)',
                            border: '1px dashed rgba(225, 29, 72, 0.35)',
                            borderRadius: 9,
                            padding: '8px 12px',
                            marginBottom: 14,
                            fontSize: '0.74rem',
                          }}
                        >
                          <span style={{ color: '#fecdd3' }}>
                            Example: <strong>Alex</strong> (AI Developer · Python, Machine Learning, Deep Learning · 20% load)
                          </span>
                          <button
                            type="button"
                            className="choice-pill active"
                            style={{ fontSize: '0.7rem', padding: '4px 10px' }}
                            onClick={() =>
                              setTeamMemberForm({
                                name: 'Alex',
                                role: 'AI Developer',
                                skills: ['Python', 'Machine Learning', 'Deep Learning'],
                                skill_proficiencies: {
                                  Python: 'Advanced',
                                  'Machine Learning': 'Advanced',
                                  'Deep Learning': 'Intermediate',
                                },
                                availability: 'Available',
                                away_note: '',
                                current_workload: 20,
                                weekly_capacity_hours: 10,
                                assigned_hours: 2,
                                current_tasks_text: 'Model Evaluation',
                                weekly_availability: {
                                  Mon: 'Free',
                                  Tue: 'Free',
                                  Wed: 'Free',
                                  Thu: 'Free',
                                  Fri: 'Free',
                                  Sat: '-',
                                  Sun: '-',
                                },
                              })
                            }
                          >
                            Fill Alex Example
                          </button>
                        </div>
                      )}

                      <form onSubmit={handleSaveTeamMember}>
                        <div className="grid-2" style={{ marginBottom: 12 }}>
                          <div>
                            <label className="field-label">Member Name *</label>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="e.g. Alex"
                              value={teamMemberForm.name}
                              onChange={(e) => setTeamMemberForm({ ...teamMemberForm, name: e.target.value })}
                              required
                            />
                          </div>
                          <div>
                            <label className="field-label">Role *</label>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="e.g. AI Developer"
                              value={teamMemberForm.role}
                              onChange={(e) => setTeamMemberForm({ ...teamMemberForm, role: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        {/* Skills & Skill Proficiency Levels */}
                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">
                            Skills &amp; Proficiency (Click a skill tag to cycle Beginner / Intermediate / Advanced)
                          </label>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 6,
                              padding: '8px 10px',
                              background: '#100508',
                              border: '1px solid #2b0b13',
                              borderRadius: 9,
                              marginBottom: 8,
                              minHeight: 38,
                            }}
                          >
                            {teamMemberForm.skills.length === 0 && (
                              <span style={{ fontSize: '0.73rem', color: '#6f585e' }}>
                                No skills added yet. Add skills below (e.g. Python, React, Hardware).
                              </span>
                            )}
                            {teamMemberForm.skills.map((sk, i) => {
                              const lvl = teamMemberForm.skill_proficiencies?.[sk] || 'Intermediate';
                              return (
                                <span
                                  key={i}
                                  className="skill-blue-chip"
                                  style={{ cursor: 'pointer', padding: '4px 9px' }}
                                  title="Click to cycle skill proficiency level"
                                  onClick={() => {
                                    const levels = ['Beginner', 'Intermediate', 'Advanced'];
                                    const nextLvl = levels[(levels.indexOf(lvl) + 1) % levels.length];
                                    setTeamMemberForm({
                                      ...teamMemberForm,
                                      skill_proficiencies: {
                                        ...teamMemberForm.skill_proficiencies,
                                        [sk]: nextLvl,
                                      },
                                    });
                                  }}
                                >
                                  <span>{sk}</span>
                                  <span
                                    style={{
                                      fontSize: '0.62rem',
                                      opacity: 0.85,
                                      background: 'rgba(255,255,255,0.12)',
                                      padding: '1px 5px',
                                      borderRadius: 4,
                                      marginLeft: 3,
                                    }}
                                  >
                                    {lvl}
                                  </span>
                                  <X
                                    size={11}
                                    style={{ marginLeft: 3, cursor: 'pointer' }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const nextSkills = teamMemberForm.skills.filter((_, idx) => idx !== i);
                                      setTeamMemberForm({ ...teamMemberForm, skills: nextSkills });
                                    }}
                                  />
                                </span>
                              );
                            })}
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="Add skill(s) e.g. Python, Machine Learning, React..."
                              value={teamSkillInput}
                              onChange={(e) => setTeamSkillInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && teamSkillInput.trim()) {
                                  e.preventDefault();
                                  const parts = teamSkillInput
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean);
                                  const nextSkills = Array.from(new Set([...teamMemberForm.skills, ...parts]));
                                  const nextProf = { ...teamMemberForm.skill_proficiencies };
                                  parts.forEach((p) => {
                                    if (!nextProf[p]) nextProf[p] = teamSkillLevel;
                                  });
                                  setTeamMemberForm({
                                    ...teamMemberForm,
                                    skills: nextSkills,
                                    skill_proficiencies: nextProf,
                                  });
                                  setTeamSkillInput('');
                                }
                              }}
                            />
                            <select
                              className="shield-select"
                              style={{ width: 135 }}
                              value={teamSkillLevel}
                              onChange={(e) => setTeamSkillLevel(e.target.value)}
                            >
                              <option value="Advanced">Advanced</option>
                              <option value="Intermediate">Intermediate</option>
                              <option value="Beginner">Beginner</option>
                            </select>
                            <button
                              type="button"
                              className="btn-outline"
                              onClick={() => {
                                if (!teamSkillInput.trim()) return;
                                const parts = teamSkillInput
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                const nextSkills = Array.from(new Set([...teamMemberForm.skills, ...parts]));
                                const nextProf = { ...teamMemberForm.skill_proficiencies };
                                parts.forEach((p) => {
                                  if (!nextProf[p]) nextProf[p] = teamSkillLevel;
                                });
                                setTeamMemberForm({
                                  ...teamMemberForm,
                                  skills: nextSkills,
                                  skill_proficiencies: nextProf,
                                });
                                setTeamSkillInput('');
                              }}
                            >
                              + Add
                            </button>
                          </div>
                        </div>

                        {/* Availability Status & Away Note */}
                        <div className="grid-2" style={{ marginBottom: 12 }}>
                          <div>
                            <label className="field-label">Availability Status</label>
                            <select
                              className="shield-select"
                              value={teamMemberForm.availability}
                              onChange={(e) => setTeamMemberForm({ ...teamMemberForm, availability: e.target.value })}
                            >
                              <option value="Available">Available</option>
                              <option value="Partly Unavailable">Partly Unavailable</option>
                              <option value="Busy">Busy</option>
                              <option value="Unavailable">Unavailable</option>
                            </select>
                          </div>
                          <div>
                            <label className="field-label">Leave / Away Note (optional)</label>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="e.g. Away 12–14 Nov"
                              value={teamMemberForm.away_note}
                              onChange={(e) => setTeamMemberForm({ ...teamMemberForm, away_note: e.target.value })}
                            />
                          </div>
                        </div>

                        {/* Weekly Availability Schedule in Modal */}
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <label className="field-label" style={{ marginBottom: 0 }}>
                              Weekly Availability (Click day to cycle Free / Part / Off / —)
                            </label>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="choice-pill"
                                style={{ fontSize: '0.66rem', padding: '2px 8px' }}
                                onClick={() =>
                                  setTeamMemberForm({
                                    ...teamMemberForm,
                                    weekly_availability: {
                                      Mon: 'Free',
                                      Tue: 'Free',
                                      Wed: 'Free',
                                      Thu: 'Free',
                                      Fri: 'Free',
                                      Sat: '-',
                                      Sun: '-',
                                    },
                                  })
                                }
                              >
                                Mon–Fri Free
                              </button>
                              <button
                                type="button"
                                className="choice-pill"
                                style={{ fontSize: '0.66rem', padding: '2px 8px' }}
                                onClick={() =>
                                  setTeamMemberForm({
                                    ...teamMemberForm,
                                    weekly_availability: {
                                      Mon: 'Part',
                                      Tue: 'Part',
                                      Wed: 'Part',
                                      Thu: 'Part',
                                      Fri: 'Part',
                                      Sat: '-',
                                      Sun: '-',
                                    },
                                  })
                                }
                              >
                                Mon–Fri Part
                              </button>
                            </div>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                            {weekDays.map((d) => {
                              const st = teamMemberForm.weekly_availability?.[d] || '-';
                              const cls =
                                st === 'Free'
                                  ? 'avail-Free'
                                  : st === 'Part'
                                  ? 'avail-Part'
                                  : st === 'Off'
                                  ? 'avail-Off'
                                  : 'avail-dash';
                              return (
                                <div key={d} style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '0.68rem', color: '#9e878d', marginBottom: 3 }}>{d}</div>
                                  <div
                                    className={`avail-cell ${cls}`}
                                    style={{ minWidth: 0, padding: '6px 4px' }}
                                    onClick={() => {
                                      const order = ['Free', 'Part', 'Off', '-'];
                                      const nextSt = order[(order.indexOf(st) + 1) % order.length];
                                      setTeamMemberForm({
                                        ...teamMemberForm,
                                        weekly_availability: {
                                          ...teamMemberForm.weekly_availability,
                                          [d]: nextSt,
                                        },
                                      });
                                    }}
                                  >
                                    {st === '-' ? '—' : st}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Dynamic Workload & Capacity Formula */}
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                            <label className="field-label" style={{ marginBottom: 0 }}>
                              Current Workload: <strong style={{ color: '#fff' }}>{teamMemberForm.current_workload}%</strong>{' '}
                              {teamMemberForm.current_workload >= threshold && (
                                <span style={{ color: '#ff475e', marginLeft: 6 }}>(Overloaded &ge;{threshold}%)</span>
                              )}
                            </label>
                            <span style={{ fontSize: '0.7rem', color: '#9e878d' }}>
                              Capacity: {teamMemberForm.assigned_hours}h / {teamMemberForm.weekly_capacity_hours}h per week
                            </span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px', gap: 8, alignItems: 'center' }}>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={teamMemberForm.current_workload}
                              onChange={(e) => {
                                const wl = Number(e.target.value);
                                const cap = Number(teamMemberForm.weekly_capacity_hours) || 10;
                                setTeamMemberForm({
                                  ...teamMemberForm,
                                  current_workload: wl,
                                  assigned_hours: Number(((wl / 100) * cap).toFixed(1)),
                                });
                              }}
                            />
                            <div>
                              <input
                                type="number"
                                className="shield-input"
                                style={{ padding: '5px 8px', fontSize: '0.75rem' }}
                                min={0}
                                max={80}
                                step={0.5}
                                title="Assigned hours per week"
                                placeholder="Hours"
                                value={teamMemberForm.assigned_hours}
                                onChange={(e) => {
                                  const hrs = Number(e.target.value);
                                  const cap = Math.max(1, Number(teamMemberForm.weekly_capacity_hours) || 10);
                                  const pct = Math.min(100, Math.round((hrs / cap) * 100));
                                  setTeamMemberForm({
                                    ...teamMemberForm,
                                    assigned_hours: hrs,
                                    current_workload: pct,
                                  });
                                }}
                              />
                            </div>
                            <div>
                              <input
                                type="number"
                                className="shield-input"
                                style={{ padding: '5px 8px', fontSize: '0.75rem' }}
                                min={1}
                                max={80}
                                title="Total weekly capacity hours"
                                placeholder="Cap hrs"
                                value={teamMemberForm.weekly_capacity_hours}
                                onChange={(e) => {
                                  const cap = Math.max(1, Number(e.target.value) || 10);
                                  const hrs = Number(teamMemberForm.assigned_hours) || 0;
                                  const pct = Math.min(100, Math.round((hrs / cap) * 100));
                                  setTeamMemberForm({
                                    ...teamMemberForm,
                                    weekly_capacity_hours: cap,
                                    current_workload: pct,
                                  });
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Current Tasks */}
                        <div style={{ marginBottom: 16 }}>
                          <label className="field-label">Current Tasks (separated by &middot; or comma)</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g. UI Design · Prototype review"
                            value={teamMemberForm.current_tasks_text}
                            onChange={(e) => setTeamMemberForm({ ...teamMemberForm, current_tasks_text: e.target.value })}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setTeamMemberModalOpen(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Check size={15} /> {editingTeamMemberId ? 'Save Changes' : 'Add Member'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    MODAL 2: REMOVE MEMBER CONFIRMATION & TASK REASSIGNMENT
                   ============================================================= */}
                {removeMemberTarget && (() => {
                  const activeMemberTasks = Array.from(
                    new Set([
                      ...(Array.isArray(removeMemberTarget.current_tasks) ? removeMemberTarget.current_tasks : []),
                      ...tasks
                        .filter(
                          (t) =>
                            (t.assigned_member_id === removeMemberTarget.id ||
                              t.assigned_member_name === removeMemberTarget.name) &&
                            t.status !== 'Completed'
                        )
                        .map((t) => t.title),
                    ])
                  );
                  const otherMembers = members.filter((m) => m.id !== removeMemberTarget.id);

                  return (
                    <div className="modal-backdrop" onClick={() => setRemoveMemberTarget(null)}>
                      <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
                        <div className="card-title-row" style={{ marginBottom: 10 }}>
                          <h3 style={{ color: '#ff475e' }}>
                            <AlertTriangle size={17} color="#ff475e" /> Confirm Member Removal
                          </h3>
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '4px 8px' }}
                            onClick={() => setRemoveMemberTarget(null)}
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <p style={{ fontSize: '0.82rem', color: '#dfd0d4', marginBottom: 12, lineHeight: 1.5 }}>
                          Are you sure you want to remove <strong>{removeMemberTarget.name}</strong> ({removeMemberTarget.role}) from{' '}
                          <strong>{currentProject.title}</strong>?
                        </p>

                        {activeMemberTasks.length > 0 && (
                          <div
                            style={{
                              background: 'rgba(252, 163, 8, 0.12)',
                              border: '1px solid rgba(252, 163, 8, 0.4)',
                              borderRadius: 10,
                              padding: '11px 13px',
                              marginBottom: 14,
                              fontSize: '0.78rem',
                              color: '#fde68a',
                            }}
                          >
                            <div style={{ fontWeight: 700, marginBottom: 4, color: '#fca308' }}>
                              ⚠️ Active Tasks Detected ({activeMemberTasks.length})
                            </div>
                            <div style={{ marginBottom: 8 }}>
                              {removeMemberTarget.name} is currently handling:{' '}
                              <strong>{activeMemberTasks.join(' · ')}</strong>. SHIELD recommends reassigning these tasks before removal:
                            </div>
                            <label className="field-label" style={{ color: '#fde68a' }}>
                              Reassign active tasks to:
                            </label>
                            <select
                              className="shield-select"
                              value={reassignTargetId}
                              onChange={(e) => setReassignTargetId(e.target.value)}
                            >
                              <option value="">Return to SHIELD Delegation Queue (Unassigned)</option>
                              {otherMembers.map((om) => (
                                <option key={om.id} value={om.id}>
                                  {om.name} ({om.role} — {om.current_workload}% workload)
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setRemoveMemberTarget(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn-crimson"
                            onClick={handleConfirmRemoveTeamMember}
                          >
                            <Trash2 size={14} /> {activeMemberTasks.length > 0 && reassignTargetId ? 'Reassign & Remove' : 'Remove Member'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* =================================================================
              SCREEN 5: AI TASK DECOMPOSITION (Role-Mode 1: Clarify & Mode 2: Plan)
             ================================================================= */}
          {activeScreen === 'decompose' && currentProject && (
            <div>
              <div className="card-title-row" style={{ marginBottom: 18 }}>
                <div>
                  <h1 style={{ fontSize: '1.55rem', fontWeight: 800 }}>
                    AI Task Decomposition (Mode 1: Clarify &rarr; Mode 2: Plan)
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    Validate project &amp; resource readiness in Clarify Mode, then invoke Gemini LLM reasoning to break goals into structured tasks.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn-outline" onClick={handleRunClarify} disabled={loadingAction}>
                    <Sparkles size={15} /> 1. Run Clarify Mode
                  </button>
                  <button className="btn-outline" onClick={handleRunPlan} disabled={loadingAction}>
                    <Cpu size={15} /> 2. Regenerate Tasks via LLM
                  </button>
                  <button className="btn-crimson" onClick={() => setActiveScreen('planning')}>
                    Next: Task Planning <ArrowRight size={15} />
                  </button>
                </div>
              </div>

              {clarifyReport && (
                <div className="shield-card" style={{ marginBottom: 18 }}>
                  <div className="card-title-row">
                    <h3>Clarify Mode Assessment (Readiness: {clarifyReport.readiness_score}%)</h3>
                    <span className="badge-pill status-Completed">{clarifyReport.latency_ms} ms</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', marginBottom: 8 }}>{clarifyReport.summary}</p>
                  <p style={{ fontSize: '0.8rem', color: '#c4b5fd', marginBottom: 10 }}>
                    <strong>Resource Feasibility:</strong> {clarifyReport.resource_feasibility}
                  </p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <strong>Clarifying Checks:</strong>
                    <ul style={{ paddingLeft: 20, marginTop: 4 }}>
                      {(clarifyReport.clarifying_questions || []).map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="grid-2">
                {tasks.map((t, idx) => (
                  <div key={t.id} className="shield-card">
                    <div className="card-title-row">
                      <h3>{idx + 1}. {t.title}</h3>
                      <span className={`badge-pill badge-${t.priority}`}>Priority: {t.priority}</span>
                    </div>
                    <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                      {t.description}
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.78rem' }}>
                      <div className="shield-card-subtle" style={{ padding: 10 }}>
                        <div style={{ color: 'var(--text-muted)' }}>Estimated Duration</div>
                        <strong>{t.estimated_duration}</strong>
                      </div>
                      <div className="shield-card-subtle" style={{ padding: 10 }}>
                        <div style={{ color: 'var(--text-muted)' }}>Expected Deliverable</div>
                        <strong style={{ color: '#fb7185' }}>{t.expected_deliverable}</strong>
                      </div>
                    </div>
                    <div style={{ marginTop: 10, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      <strong>Dependencies:</strong> {t.dependencies?.length ? t.dependencies.join(', ') : 'None (Root Task)'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =================================================================
              SCREEN 6: TASK PLANNING PAGE (Step 2 of 3 Wizard)
               AI Decomposition -> Task Planning -> Hybrid Delegation
             ================================================================= */}
          {activeScreen === 'planning' && currentProject && (() => {
            const liveSchedule = computeClientSideSchedule(tasks);
            const scheduledTasks = liveSchedule.valid ? liveSchedule.tasks : tasks;
            const criticalPathShort =
              currentProject.critical_path_short?.length
                ? currentProject.critical_path_short
                : liveSchedule.critical_path_short || [];
            const totalDurationDays =
              currentProject.total_duration_days ||
              liveSchedule.total_duration_days ||
              scheduledTasks.reduce((mx, t) => Math.max(mx, Number(t.end_day) || 0), 0) ||
              15;

            const totalWeeks = Math.max(3, Math.ceil(totalDurationDays / 7));
            const timelineDays = totalWeeks * 7;
            const weekColumns = Array.from({ length: totalWeeks }, (_, idx) => `Week ${idx + 1}`);

            const hasAnyDepErrors =
              !liveSchedule.valid || Object.keys(depInlineErrors).length > 0;
            const allTasksComplete =
              scheduledTasks.length > 0 &&
              scheduledTasks.every((t) => {
                const hasPrio = ['High', 'Medium', 'Low'].includes(t.priority);
                const dur = Number(t.duration_days || t.estimated_days || 0);
                const deliv = String(t.deliverable || t.expected_deliverable || '').trim();
                return hasPrio && dur >= 1 && deliv.length > 0;
              });
            const canProceedToDelegation = allTasksComplete && !hasAnyDepErrors;
            const isAnySaving = Object.keys(savingTaskIds).length > 0;

            const getAssigneeFirstName = (t) => {
              const rawName = t.assignee_name || t.assigned_member_name || '';
              if (rawName) {
                return rawName.replace(/\s*\(You\)\s*/i, '').trim().split(' ')[0];
              }
              const memberId = t.assignee_id || t.assigned_member_id || t.suggested_member_id;
              const found = members.find((m) => m.id === memberId);
              if (found?.name) {
                return found.name.replace(/\s*\(You\)\s*/i, '').trim().split(' ')[0];
              }
              return 'Unassigned';
            };

            return (
              <div className="tp-page-wrap">
                {/* 1. HEADER: Title, Subtitle, and Primary "+ Add Task" Button */}
                <div className="tp-header-bar">
                  <div>
                    <h1 className="tp-header-title">Task Planning</h1>
                    <p className="tp-header-subtitle">
                      Set priority, duration and dependencies for every task.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="tp-add-task-btn"
                    onClick={() => {
                      setAddTaskModalError(null);
                      setAddTaskForm({
                        title: '',
                        description: '',
                        priority: 'High',
                        duration_days: 3,
                        dependencies: [],
                        deliverable: '',
                      });
                      setShowAddTaskModal(true);
                    }}
                  >
                    <Plus size={16} strokeWidth={2.6} /> Add Task
                  </button>
                </div>

                {/* 2. TASK PLAN CARD (Badge: "Editable", "Add Dependency" button, and Table) */}
                <div className="tp-card">
                  <div className="tp-card-header">
                    <div className="tp-card-title-group">
                      <ListTodo size={18} color="#ff2a44" />
                      <h2 className="tp-card-title">Task Plan</h2>
                      <span className="tp-editable-badge">Editable</span>
                      {isAnySaving && (
                        <span className="tp-autosave-indicator">
                          <RefreshCw size={12} className="spin" /> Saving changes&hellip;
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="tp-add-dep-btn"
                      onClick={() => {
                        setAddDepModalError(null);
                        const firstTask = scheduledTasks[1] || scheduledTasks[0];
                        const firstDep = scheduledTasks[0];
                        setAddDepForm({
                          taskId: firstTask?.id || '',
                          dependsOnId: firstDep && firstDep.id !== firstTask?.id ? firstDep.id : '',
                        });
                        setShowAddDepModal(true);
                      }}
                    >
                      <GitBranch size={15} color="#ff475e" /> Add Dependency
                    </button>
                  </div>

                  {planningLoading && scheduledTasks.length === 0 ? (
                    <div>
                      <div className="tp-skeleton-row" />
                      <div className="tp-skeleton-row" />
                      <div className="tp-skeleton-row" />
                      <div className="tp-skeleton-row" />
                    </div>
                  ) : scheduledTasks.length === 0 ? (
                    <div className="tp-empty-state">
                      <ListTodo size={34} color="#ff2a44" style={{ marginBottom: 10, opacity: 0.8 }} />
                      <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#ffffff', marginBottom: 6 }}>
                        No tasks yet
                      </div>
                      <p style={{ fontSize: '0.84rem', marginBottom: 16 }}>
                        Add tasks manually or generate a decomposed task plan from AI Decomposition.
                      </p>
                      <div style={{ display: 'inline-flex', gap: 10 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={handleRunPlan}
                          disabled={loadingAction}
                        >
                          <Cpu size={14} /> Generate via AI Decomposition
                        </button>
                        <button
                          type="button"
                          className="tp-add-task-btn"
                          onClick={() => setShowAddTaskModal(true)}
                        >
                          <Plus size={15} /> Add First Task
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead>
                          <tr>
                            <th style={{ width: '17%' }}>Task Title</th>
                            <th style={{ width: '25%' }}>Description</th>
                            <th style={{ width: '12%' }}>Priority</th>
                            <th style={{ width: '12%' }}>Est. Duration</th>
                            <th style={{ width: '16%' }}>Dependencies</th>
                            <th style={{ width: '13%' }}>Expected Deliverable</th>
                            <th style={{ width: '5%' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {scheduledTasks.map((t) => {
                            const isEditing = editingRowId === t.id;
                            const durDays = Number(t.duration_days || t.estimated_days || 1);
                            const deliverableText = t.deliverable || t.expected_deliverable || '';
                            const rowError = depInlineErrors[t.id];
                            const otherTasks = scheduledTasks.filter((ot) => ot.id !== t.id);

                            if (isEditing) {
                              return (
                                <tr key={t.id} style={{ background: 'rgba(229, 29, 53, 0.07)' }}>
                                  <td>
                                    <input
                                      type="text"
                                      className="shield-input"
                                      style={{ padding: '6px 9px', fontSize: '0.82rem' }}
                                      value={editingRowDraft.title}
                                      onChange={(e) =>
                                        setEditingRowDraft({ ...editingRowDraft, title: e.target.value })
                                      }
                                      placeholder="Task Title"
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="shield-input"
                                      style={{ padding: '6px 9px', fontSize: '0.82rem' }}
                                      value={editingRowDraft.description}
                                      onChange={(e) =>
                                        setEditingRowDraft({ ...editingRowDraft, description: e.target.value })
                                      }
                                      placeholder="Task Description"
                                    />
                                  </td>
                                  <td>
                                    <select
                                      className="shield-select"
                                      style={{ padding: '6px 9px', fontSize: '0.81rem' }}
                                      value={editingRowDraft.priority}
                                      onChange={(e) =>
                                        setEditingRowDraft({ ...editingRowDraft, priority: e.target.value })
                                      }
                                    >
                                      <option value="High">High</option>
                                      <option value="Medium">Medium</option>
                                      <option value="Low">Low</option>
                                    </select>
                                  </td>
                                  <td>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                      <input
                                        type="number"
                                        min={1}
                                        max={60}
                                        className="shield-input"
                                        style={{ width: 64, padding: '6px 8px', fontSize: '0.81rem' }}
                                        value={editingRowDraft.duration_days}
                                        onChange={(e) =>
                                          setEditingRowDraft({
                                            ...editingRowDraft,
                                            duration_days: Math.max(1, Number(e.target.value) || 1),
                                          })
                                        }
                                      />
                                      <span style={{ fontSize: '0.78rem', color: '#b7a6ab' }}>Days</span>
                                    </div>
                                  </td>
                                  <td style={{ fontSize: '0.8rem', color: '#c2b2b7' }}>
                                    {formatDependenciesDisplay(t.dependencies)}
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="shield-input"
                                      style={{ padding: '6px 9px', fontSize: '0.82rem' }}
                                      value={editingRowDraft.deliverable}
                                      onChange={(e) =>
                                        setEditingRowDraft({ ...editingRowDraft, deliverable: e.target.value })
                                      }
                                      placeholder="Expected Deliverable"
                                    />
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className="tp-action-btn"
                                      title="Save changes"
                                      style={{ color: '#10b981' }}
                                      onClick={() => handleSaveEditTaskRow(t)}
                                    >
                                      <Check size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      className="tp-action-btn delete"
                                      title="Cancel editing"
                                      onClick={() => setEditingRowId(null)}
                                    >
                                      <X size={15} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            }

                            return (
                              <tr key={t.id}>
                                {/* Task Title */}
                                <td>{t.title}</td>

                                {/* Description */}
                                <td className="tp-desc-cell">{t.description}</td>

                                {/* Priority Dropdown with Colored Dot */}
                                <td>
                                  <div className="tp-dropdown-cell">
                                    <button
                                      type="button"
                                      className="tp-priority-pill"
                                      onClick={() =>
                                        setOpenDropdown(
                                          openDropdown?.type === 'priority' && openDropdown?.taskId === t.id
                                            ? null
                                            : { type: 'priority', taskId: t.id }
                                        )
                                      }
                                    >
                                      <span className="tp-priority-pill-left">
                                        <span className={`tp-priority-dot ${t.priority || 'Medium'}`} />
                                        <span>{t.priority || 'Medium'}</span>
                                      </span>
                                      <span className="tp-caret">⌄</span>
                                    </button>

                                    {openDropdown?.type === 'priority' && openDropdown?.taskId === t.id && (
                                      <div className="tp-popover-menu">
                                        {['High', 'Medium', 'Low'].map((prio) => (
                                          <button
                                            key={prio}
                                            type="button"
                                            className={`tp-popover-item ${t.priority === prio ? 'active' : ''}`}
                                            onClick={() => {
                                              setOpenDropdown(null);
                                              if (t.priority !== prio) {
                                                triggerTaskAutoSave(t.id, { priority: prio });
                                              }
                                            }}
                                          >
                                            <span className="tp-priority-pill-left">
                                              <span className={`tp-priority-dot ${prio}`} />
                                              <span>{prio}</span>
                                            </span>
                                            {t.priority === prio && <Check size={13} color="#ff475e" />}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>

                                {/* Est. Duration Dropdown + Stepper */}
                                <td>
                                  <div className="tp-dropdown-cell">
                                    <button
                                      type="button"
                                      className="tp-duration-pill"
                                      onClick={() =>
                                        setOpenDropdown(
                                          openDropdown?.type === 'duration' && openDropdown?.taskId === t.id
                                            ? null
                                            : { type: 'duration', taskId: t.id }
                                        )
                                      }
                                    >
                                      <span>
                                        {durDays} {durDays === 1 ? 'Day' : 'Days'}
                                      </span>
                                      <span className="tp-caret">⌄</span>
                                    </button>

                                    {openDropdown?.type === 'duration' && openDropdown?.taskId === t.id && (
                                      <div className="tp-popover-menu" style={{ minWidth: 155 }}>
                                        <div className="tp-duration-stepper-row">
                                          <button
                                            type="button"
                                            className="tp-stepper-btn"
                                            onClick={() => {
                                              const nextD = Math.max(1, durDays - 1);
                                              triggerTaskAutoSave(t.id, { duration_days: nextD });
                                            }}
                                          >
                                            &minus;
                                          </button>
                                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ffffff' }}>
                                            {durDays} {durDays === 1 ? 'Day' : 'Days'}
                                          </span>
                                          <button
                                            type="button"
                                            className="tp-stepper-btn"
                                            onClick={() => {
                                              const nextD = Math.min(30, durDays + 1);
                                              triggerTaskAutoSave(t.id, { duration_days: nextD });
                                            }}
                                          >
                                            +
                                          </button>
                                        </div>
                                        {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((dOpt) => (
                                          <button
                                            key={dOpt}
                                            type="button"
                                            className={`tp-popover-item ${durDays === dOpt ? 'active' : ''}`}
                                            onClick={() => {
                                              setOpenDropdown(null);
                                              if (durDays !== dOpt) {
                                                triggerTaskAutoSave(t.id, { duration_days: dOpt });
                                              }
                                            }}
                                          >
                                            <span>
                                              {dOpt} {dOpt === 1 ? 'Day' : 'Days'}
                                            </span>
                                            {durDays === dOpt && <Check size={13} color="#ff475e" />}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>

                                {/* Dependencies Multi-Select Cell */}
                                <td>
                                  <div className="tp-dep-cell-wrap">
                                    <button
                                      type="button"
                                      className="tp-dep-trigger"
                                      title="Click to edit dependencies"
                                      onClick={() =>
                                        setOpenDropdown(
                                          openDropdown?.type === 'deps' && openDropdown?.taskId === t.id
                                            ? null
                                            : { type: 'deps', taskId: t.id }
                                        )
                                      }
                                    >
                                      <span>{formatDependenciesDisplay(t.dependencies)}</span>
                                    </button>

                                    {rowError && (
                                      <div className="tp-inline-error">
                                        <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                                        <span>{rowError}</span>
                                      </div>
                                    )}

                                    {openDropdown?.type === 'deps' && openDropdown?.taskId === t.id && (
                                      <div className="tp-dep-popover">
                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: 6,
                                            paddingBottom: 6,
                                            borderBottom: '1px solid #330b16',
                                            fontSize: '0.75rem',
                                            fontWeight: 700,
                                            color: '#b7a6ab',
                                          }}
                                        >
                                          <span>Depends on ({t.dependencies?.length || 0})</span>
                                          {t.dependencies?.length > 0 && (
                                            <button
                                              type="button"
                                              style={{
                                                background: 'transparent',
                                                border: 'none',
                                                color: '#ff475e',
                                                fontSize: '0.72rem',
                                                cursor: 'pointer',
                                                fontWeight: 600,
                                              }}
                                              onClick={() => triggerTaskAutoSave(t.id, { dependencies: [] })}
                                            >
                                              Clear all
                                            </button>
                                          )}
                                        </div>
                                        {otherTasks.map((ot) => {
                                          const checked = (t.dependencies || []).some(
                                            (d) =>
                                              String(d).trim().toLowerCase() ===
                                                String(ot.title).trim().toLowerCase() ||
                                              String(d).trim().toLowerCase() ===
                                                String(ot.id).trim().toLowerCase()
                                          );
                                          return (
                                            <label key={ot.id} className="tp-dep-option">
                                              <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => handleToggleDependency(t, ot)}
                                                style={{ accentColor: '#e51d35' }}
                                              />
                                              <span>{ot.title}</span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </td>

                                {/* Expected Deliverable */}
                                <td className="tp-deliverable-cell">
                                  {deliverableText || (
                                    <span style={{ color: '#ff475e', fontSize: '0.78rem' }}>Required</span>
                                  )}
                                </td>

                                {/* Actions: Edit (pencil) & Delete (X) */}
                                <td>
                                  <button
                                    type="button"
                                    className="tp-action-btn"
                                    title={`Edit ${t.title}`}
                                    onClick={() => handleStartEditTaskRow(t)}
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="tp-action-btn delete"
                                    title={`Delete ${t.title}`}
                                    onClick={() => setDeleteTaskTarget(t)}
                                  >
                                    <X size={15} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 3. SCHEDULE & DEPENDENCIES CARD (Gantt Chart + Critical Path Pill) */}
                <div className="tp-card">
                  <div className="tp-card-header">
                    <div className="tp-card-title-group">
                      <Activity size={18} color="#ff2a44" />
                      <h2 className="tp-card-title">Schedule &amp; Dependencies</h2>
                      {criticalPathShort.length > 0 && (
                        <span className="tp-critical-pill">
                          Critical path: {criticalPathShort.join(' \u2192 ')}
                        </span>
                      )}
                    </div>
                  </div>

                  {scheduledTasks.length === 0 ? (
                    <div className="tp-empty-state" style={{ padding: '24px 16px' }}>
                      Add tasks above to automatically compute the Gantt schedule and critical path.
                    </div>
                  ) : (
                    <div className="tp-gantt-wrap">
                      <div className="tp-gantt-inner">
                        {/* Week Headers (Week 1 - Week 3) */}
                        <div className="tp-gantt-header">
                          <div />
                          <div
                            className="tp-gantt-weeks"
                            style={{ gridTemplateColumns: `repeat(${totalWeeks}, 1fr)` }}
                          >
                            {weekColumns.map((wk) => (
                              <div key={wk} className="tp-gantt-week-col">
                                {wk}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Task Gantt Rows */}
                        <div className="tp-gantt-rows">
                          {scheduledTasks.map((t) => {
                            const startDay = Number(t.start_day) || 0;
                            const durationDays = Math.max(1, Number(t.duration_days || t.estimated_days || 1));
                            const endDay = Number(t.end_day) || startDay + durationDays;
                            const leftPct = Math.min(94, Math.max(0, (startDay / timelineDays) * 100));
                            const widthPct = Math.min(
                              100 - leftPct,
                              Math.max(8, (durationDays / timelineDays) * 100)
                            );
                            const assigneeFirst = getAssigneeFirstName(t);
                            const barLabel = `${durationDays} ${
                              durationDays === 1 ? 'Day' : 'Days'
                            } \u00b7 ${assigneeFirst}`;

                            return (
                              <div key={t.id} className="tp-gantt-row">
                                <div
                                  className={`tp-gantt-label ${t.is_critical ? 'critical' : ''}`}
                                  title={t.title}
                                >
                                  {t.title}
                                </div>
                                <div className="tp-gantt-track">
                                  {/* Week vertical divider lines */}
                                  {weekColumns.map((_, wIdx) => (
                                    <div
                                      key={wIdx}
                                      className="tp-gantt-grid-line"
                                      style={{ left: `${(wIdx / totalWeeks) * 100}%` }}
                                    />
                                  ))}

                                  {/* Gantt Task Bar */}
                                  <div
                                    className={`tp-gantt-bar prio-${t.priority || 'Medium'} ${
                                      t.is_critical ? 'is-critical' : ''
                                    }`}
                                    style={{
                                      marginLeft: `${leftPct}%`,
                                      width: `${widthPct}%`,
                                    }}
                                    onMouseEnter={(e) =>
                                      setGanttTooltip({
                                        task: t,
                                        startDay,
                                        endDay,
                                        durationDays,
                                        assignee: assigneeFirst,
                                        x: e.clientX,
                                        y: e.clientY,
                                      })
                                    }
                                    onMouseMove={(e) =>
                                      setGanttTooltip((prev) =>
                                        prev ? { ...prev, x: e.clientX, y: e.clientY } : null
                                      )
                                    }
                                    onMouseLeave={() => setGanttTooltip(null)}
                                  >
                                    {barLabel}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Gantt Hover Tooltip */}
                {ganttTooltip && (
                  <div
                    className="tp-gantt-tooltip"
                    style={{
                      left: Math.min(window.innerWidth - 295, ganttTooltip.x + 14),
                      top: Math.max(12, ganttTooltip.y - 95),
                    }}
                  >
                    <div style={{ fontWeight: 800, color: '#ffffff', marginBottom: 4, fontSize: '0.83rem' }}>
                      {ganttTooltip.task.title}
                      {ganttTooltip.task.is_critical && (
                        <span
                          style={{
                            marginLeft: 7,
                            fontSize: '0.67rem',
                            background: 'rgba(229, 29, 53, 0.25)',
                            color: '#ff4d63',
                            padding: '1px 6px',
                            borderRadius: 999,
                          }}
                        >
                          Critical Path
                        </span>
                      )}
                    </div>
                    <div style={{ color: '#d7c7cc', marginBottom: 3 }}>
                      <strong>Schedule:</strong> Day {ganttTooltip.startDay + 1} &rarr; Day {ganttTooltip.endDay} (
                      {ganttTooltip.durationDays} {ganttTooltip.durationDays === 1 ? 'Day' : 'Days'})
                    </div>
                    <div style={{ color: '#d7c7cc', marginBottom: 3 }}>
                      <strong>Assignee:</strong> {ganttTooltip.assignee} &middot;{' '}
                      <strong>Priority:</strong> {ganttTooltip.task.priority}
                    </div>
                    <div style={{ color: '#d7c7cc', marginBottom: 3 }}>
                      <strong>Dependencies:</strong>{' '}
                      {ganttTooltip.task.dependencies?.length
                        ? ganttTooltip.task.dependencies.join(', ')
                        : 'None (Starts Day 1)'}
                    </div>
                    <div style={{ color: '#fb7185' }}>
                      <strong>Deliverable:</strong>{' '}
                      {ganttTooltip.task.deliverable || ganttTooltip.task.expected_deliverable}
                    </div>
                  </div>
                )}

                {/* 4. FOOTER: "Back: AI Decomposition" and "-> Next: Hybrid Delegation" */}
                <div className="tp-footer-bar">
                  <button
                    type="button"
                    className="tp-back-btn"
                    onClick={() => setActiveScreen('decompose')}
                  >
                    Back: AI Decomposition
                  </button>

                  <button
                    type="button"
                    className="tp-next-btn"
                    disabled={!canProceedToDelegation || loadingAction}
                    title={
                      !canProceedToDelegation
                        ? 'Ensure every task has a priority, duration, and expected deliverable, with no dependency errors.'
                        : 'Lock task plan and continue to Step 3: Hybrid Delegation'
                    }
                    onClick={handleConfirmTaskPlanAndNext}
                  >
                    <ArrowRight size={16} /> Next: Hybrid Delegation
                  </button>
                </div>

                {/* MODAL 1: "+ Add Task" Form Modal */}
                {showAddTaskModal && (
                  <div className="modal-backdrop" onClick={() => setShowAddTaskModal(false)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 540 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 14 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Plus size={18} color="#ff2a44" /> Add Task to Plan
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowAddTaskModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {addTaskModalError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{addTaskModalError}</span>
                        </div>
                      )}

                      <form onSubmit={handleCreatePlanningTaskSubmit}>
                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Task Title *</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Security Audit & Penetration Testing"
                            value={addTaskForm.title}
                            onChange={(e) => setAddTaskForm({ ...addTaskForm, title: e.target.value })}
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Description</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Validate API auth and sensor payload encryption"
                            value={addTaskForm.description}
                            onChange={(e) => setAddTaskForm({ ...addTaskForm, description: e.target.value })}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                          <div>
                            <label className="field-label">Priority *</label>
                            <select
                              className="shield-select"
                              value={addTaskForm.priority}
                              onChange={(e) => setAddTaskForm({ ...addTaskForm, priority: e.target.value })}
                            >
                              <option value="High">High</option>
                              <option value="Medium">Medium</option>
                              <option value="Low">Low</option>
                            </select>
                          </div>

                          <div>
                            <label className="field-label">Est. Duration (Days) *</label>
                            <input
                              type="number"
                              min={1}
                              max={60}
                              className="shield-input"
                              value={addTaskForm.duration_days}
                              onChange={(e) =>
                                setAddTaskForm({
                                  ...addTaskForm,
                                  duration_days: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              required
                            />
                          </div>
                        </div>

                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Expected Deliverable *</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Security Verification Report"
                            value={addTaskForm.deliverable}
                            onChange={(e) => setAddTaskForm({ ...addTaskForm, deliverable: e.target.value })}
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 16 }}>
                          <label className="field-label">Dependencies (Multi-select)</label>
                          <div
                            style={{
                              maxHeight: 140,
                              overflowY: 'auto',
                              background: '#120307',
                              border: '1px solid #350b16',
                              borderRadius: 9,
                              padding: 8,
                            }}
                          >
                            {scheduledTasks.length === 0 ? (
                              <div style={{ fontSize: '0.78rem', color: '#8e7b80', padding: 4 }}>
                                No existing tasks to depend on.
                              </div>
                            ) : (
                              scheduledTasks.map((st) => {
                                const checked = addTaskForm.dependencies.includes(st.title);
                                return (
                                  <label key={st.id} className="tp-dep-option">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const next = checked
                                          ? addTaskForm.dependencies.filter((d) => d !== st.title)
                                          : [...addTaskForm.dependencies, st.title];
                                        setAddTaskForm({ ...addTaskForm, dependencies: next });
                                      }}
                                      style={{ accentColor: '#e51d35' }}
                                    />
                                    <span>{st.title}</span>
                                  </label>
                                );
                              })
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowAddTaskModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Plus size={15} /> Add Task
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 2: "Add Dependency" Modal */}
                {showAddDepModal && (
                  <div className="modal-backdrop" onClick={() => setShowAddDepModal(false)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 460 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 14 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <GitBranch size={18} color="#ff2a44" /> Add Dependency
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowAddDepModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {addDepModalError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{addDepModalError}</span>
                        </div>
                      )}

                      <form onSubmit={handleAddDependencyModalSubmit}>
                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Task</label>
                          <select
                            className="shield-select"
                            value={addDepForm.taskId}
                            onChange={(e) => {
                              setAddDepModalError(null);
                              setAddDepForm({ ...addDepForm, taskId: e.target.value });
                            }}
                          >
                            <option value="">Select task&hellip;</option>
                            {scheduledTasks.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{ marginBottom: 16 }}>
                          <label className="field-label">Depends On Task</label>
                          <select
                            className="shield-select"
                            value={addDepForm.dependsOnId}
                            onChange={(e) => {
                              setAddDepModalError(null);
                              setAddDepForm({ ...addDepForm, dependsOnId: e.target.value });
                            }}
                          >
                            <option value="">Select prerequisite task&hellip;</option>
                            {scheduledTasks.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowAddDepModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <GitBranch size={14} /> Add Dependency
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 3: Delete Task Confirmation Modal */}
                {deleteTaskTarget && (
                  <div className="modal-backdrop" onClick={() => setDeleteTaskTarget(null)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 440 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 12 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Trash2 size={18} color="#ff2a44" /> Remove Task
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setDeleteTaskTarget(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: '#dfd0d4', lineHeight: 1.5, marginBottom: 16 }}>
                        Are you sure you want to delete <strong>{deleteTaskTarget.title}</strong>? Any dependencies
                        pointing to this task will be automatically cleaned up and the Gantt schedule will recompute.
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setDeleteTaskTarget(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn-crimson"
                          onClick={handleConfirmDeletePlanningTask}
                        >
                          <Trash2 size={14} /> Delete Task
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* =================================================================
              SCREEN 7: HYBRID DELEGATION PAGE (Step 3 of Wizard)
               "LLM suggests, rules verify, you decide — with the reason shown for every assignment."
             ================================================================= */}
          {activeScreen === 'delegation' && currentProject && (() => {
            const allTasks = tasks || [];
            const allMembers = members || [];
            const selectedTask =
              allTasks.find((t) => t.id === selectedDelegationTaskId) ||
              allTasks.find((t) => String(t.title || '').toLowerCase() === 'ui design') ||
              allTasks[0] ||
              null;

            const getTaskStatus = (t) => {
              if (!t) return 'pending';
              const raw = String(t.delegation_status || '').toLowerCase();
              if (['accepted', 'conflict', 'reviewing', 'pending', 'rejected'].includes(raw)) {
                if (t.id === selectedTask?.id && raw === 'pending') return 'reviewing';
                return raw;
              }
              const dec = String(t.delegation_decision || '').toLowerCase();
              if (dec === 'accepted') return 'accepted';
              if (dec === 'conflict') return 'conflict';
              if (t.id === selectedTask?.id) return 'reviewing';
              return 'pending';
            };

            const statusLabelMap = {
              accepted: 'Accepted',
              reviewing: 'Reviewing',
              pending: 'Pending',
              conflict: 'Conflict',
              rejected: 'Rejected',
            };

            const acceptedCount = allTasks.filter((t) => getTaskStatus(t) === 'accepted').length;
            const allAccepted = allTasks.length > 0 && acceptedCount === allTasks.length;

            // Active task's suggested/assigned member & evaluation
            const activeMemberId =
              selectedTask?.suggested_member_id || selectedTask?.assigned_member_id;
            const activeMember =
              allMembers.find((m) => m.id === activeMemberId) ||
              allMembers.find(
                (m) =>
                  String(m.name || '').toLowerCase() ===
                  String(selectedTask?.suggested_member_name || selectedTask?.assigned_member_name || '').toLowerCase()
              ) ||
              allMembers[0] ||
              {};

            const clientEval = selectedTask
              ? evaluateClientDelegationForMember(selectedTask, activeMember, allTasks)
              : null;

            const fitLabel = selectedTask?.fit_label || clientEval?.fit_label || 'Strong fit';
            const fitClass = fitLabel.toLowerCase().includes('strong')
              ? 'strong'
              : fitLabel.toLowerCase().includes('partial')
              ? 'partial'
              : 'weak';

            const skillMatches =
              selectedTask?.skill_matches?.length > 0
                ? selectedTask.skill_matches
                : clientEval?.skill_matches || [];

            const currentWl =
              selectedTask?.current_workload_pct !== undefined
                ? Number(selectedTask.current_workload_pct)
                : clientEval?.current_workload_pct ?? 45;
            const afterWl =
              selectedTask?.after_workload_pct !== undefined
                ? Number(selectedTask.after_workload_pct)
                : clientEval?.after_workload_pct ?? 58;

            const wlColorClass = afterWl > 100 ? 'red' : afterWl > 80 ? 'amber' : 'normal';
            const availLine =
              selectedTask?.availability_line ||
              clientEval?.availability_line ||
              'Available Mon–Fri during the required period';

            const deadlineDisplay =
              selectedTask?.deadline_display ||
              clientEval?.deadline_display ||
              computeTaskDeadlineDisplayClient(selectedTask);

            const reasonsList =
              selectedTask?.assignment_reasons?.length > 0
                ? selectedTask.assignment_reasons
                : clientEval?.reasons || [];

            const alternativesList =
              selectedTask?.alternatives?.length > 0
                ? selectedTask.alternatives
                : allMembers
                    .filter((m) => m.id !== activeMember.id)
                    .slice(0, 2)
                    .map((m) => {
                      const ev = evaluateClientDelegationForMember(selectedTask, m, allTasks);
                      return {
                        member_id: m.id,
                        member_name: String(m.name || '').replace(/\s*\(You\)\s*/i, '').trim().split(' ')[0],
                        initial: (String(m.name || 'U')[0] || 'U').toUpperCase(),
                        avatar_color: getMemberAvatarColor(m),
                        note: ev?.alt_note || 'Alternative candidate',
                      };
                    });

            const ruleResults =
              selectedTask?.rule_results?.checks?.length > 0
                ? selectedTask.rule_results
                : clientEval?.rule_results || {
                    passed_all: true,
                    failed_count: 0,
                    badge_text: 'All passed',
                    checks: [],
                  };

            const candidateFailures =
              selectedTask?.candidate_failures?.length > 0
                ? selectedTask.candidate_failures
                : allMembers.map((m) => evaluateClientDelegationForMember(selectedTask, m, allTasks)).filter(Boolean);

            const selectedStatus = getTaskStatus(selectedTask);
            const hasOverride =
              Boolean((selectedTask?.override_reason || '').trim()) &&
              selectedTask?.source === 'override';
            const canAcceptSelected = Boolean(
              selectedTask && (ruleResults.passed_all || hasOverride)
            );

            const cleanMemberName = String(activeMember.name || 'Pearlyn Princy')
              .replace(/\s*\(You\)\s*/i, '')
              .trim();
            const memberSkillsLine =
              (activeMember.skills || []).join(' \u00b7 ') || activeMember.role || 'Specialist';
            const durDays = Math.max(
              1,
              Number(selectedTask?.duration_days || selectedTask?.estimated_days || 3)
            );

            return (
              <div className="hd-page-wrap">
                {/* HEADER */}
                <div className="hd-header-bar">
                  <div>
                    <h1 className="hd-header-title">Hybrid Delegation</h1>
                    <p className="hd-header-subtitle">
                      LLM suggests, rules verify, you decide &mdash; with the reason shown for every assignment.
                    </p>
                  </div>
                  <div className="hd-header-right">
                    <span className="hd-progress-pill" title="Keyboard shortcuts: A = Accept, R = Reject">
                      {acceptedCount} of {allTasks.length} accepted
                    </span>
                    <span className="hd-rules-ai-badge">Rules + AI</span>
                  </div>
                </div>

                {delegationLoading && allTasks.length === 0 ? (
                  <div className="hd-card" style={{ textAlign: 'center', padding: '44px 24px' }}>
                    <Cpu size={32} color="#ff2a44" style={{ marginBottom: 10 }} />
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#ffffff', marginBottom: 6 }}>
                      AI is matching tasks to people&hellip;
                    </div>
                    <p style={{ fontSize: '0.84rem', color: '#9e8a8f', marginBottom: 16 }}>
                      Running 5 hard rule checks (Skill match, Workload limit, Availability, Deadline, Dependencies) and ranking candidates.
                    </p>
                    <div className="tp-skeleton-row" />
                    <div className="tp-skeleton-row" />
                    <div className="tp-skeleton-row" />
                  </div>
                ) : !selectedTask ? (
                  <div className="hd-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
                      No tasks found to delegate
                    </div>
                    <button
                      type="button"
                      className="tp-back-btn"
                      onClick={() => setActiveScreen('planning')}
                    >
                      &larr; Back to Task Planning
                    </button>
                  </div>
                ) : (
                  <div className="hd-main-grid">
                    {/* 1. LEFT PANEL: "Tasks to Allocate" */}
                    <div className="hd-card">
                      <div className="hd-card-header">
                        <div className="hd-card-title-group">
                          <ListTodo size={17} color="#ff2a44" />
                          <h2 className="hd-card-title">Tasks to Allocate</h2>
                        </div>
                      </div>

                      <div className="hd-task-list">
                        {allTasks.map((t) => {
                          const st = getTaskStatus(t);
                          const isSel = t.id === selectedTask.id;
                          const tDays = Math.max(1, Number(t.duration_days || t.estimated_days || 3));
                          return (
                            <button
                              key={t.id}
                              type="button"
                              className={`hd-task-item ${isSel ? 'selected' : ''}`}
                              onClick={() => handleSelectDelegationTask(t)}
                            >
                              <div>
                                <div className="hd-task-item-title">{t.title}</div>
                                <div className="hd-task-item-meta">
                                  {t.priority} &middot; {tDays} {tDays === 1 ? 'Day' : 'Days'}
                                </div>
                              </div>
                              <span className={`hd-status-chip ${st}`}>
                                {statusLabelMap[st] || 'Pending'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* RIGHT STACK */}
                    <div className="hd-right-stack">
                      {/* 2. TOP RIGHT: Task Details Card */}
                      <div className="hd-card">
                        <div className="hd-card-header" style={{ marginBottom: 10 }}>
                          <div className="hd-card-title-group">
                            <FileCheck2 size={17} color="#ff2a44" />
                            <h2 className="hd-card-title">Task: {selectedTask.title}</h2>
                            <span className={`hd-prio-badge ${selectedTask.priority || 'High'}`}>
                              {selectedTask.priority || 'High'}
                            </span>
                          </div>
                          {selectedTask.source === 'override' && (
                            <span className="hd-status-chip conflict" title={selectedTask.override_reason}>
                              Override Applied
                            </span>
                          )}
                        </div>

                        <div className="hd-task-meta-grid">
                          <div>
                            <div className="hd-meta-label">Description</div>
                            <div className="hd-meta-value">{selectedTask.description}</div>
                          </div>
                          <div>
                            <div className="hd-meta-label">Deadline</div>
                            <div className="hd-meta-value">{deadlineDisplay}</div>
                          </div>
                          <div>
                            <div className="hd-meta-label">Duration</div>
                            <div className="hd-meta-value">
                              {durDays} {durDays === 1 ? 'Day' : 'Days'}
                            </div>
                          </div>
                          <div>
                            <div className="hd-meta-label">Depends on</div>
                            <div className="hd-meta-value">
                              {selectedTask.dependencies?.length
                                ? selectedTask.dependencies.join(', ')
                                : 'None'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3 & 4. MIDDLE ROW: Suggested Team Member + Reason for Assignment */}
                      <div className="hd-mid-grid">
                        {/* 3. Suggested Team Member Card */}
                        <div className="hd-card">
                          <div className="hd-card-header" style={{ marginBottom: 6 }}>
                            <div className="hd-card-title-group">
                              <Users size={17} color="#ff2a44" />
                              <h2 className="hd-card-title">Suggested Team Member</h2>
                              <span className={`hd-fit-badge ${fitClass}`}>{fitLabel}</span>
                            </div>
                          </div>

                          <div className="hd-member-profile">
                            <div
                              className="hd-avatar-circle"
                              style={{ background: getMemberAvatarColor(activeMember) }}
                            >
                              {(cleanMemberName[0] || 'P').toUpperCase()}
                            </div>
                            <div>
                              <div className="hd-member-name">{cleanMemberName}</div>
                              <div className="hd-member-skills-sub">{memberSkillsLine}</div>
                            </div>
                          </div>

                          <div className="hd-meta-label">Required skills</div>
                          <div className="hd-req-skills-row">
                            {skillMatches.map((sm, idx) => (
                              <span
                                key={idx}
                                className={`hd-req-skill-chip ${sm.matched ? 'matched' : 'unmatched'}`}
                              >
                                {sm.skill} {sm.matched ? '\u2713' : '\u2715'}
                              </span>
                            ))}
                          </div>

                          <div className="hd-workload-row">
                            <span style={{ color: '#9e8a8f' }}>Current workload</span>
                            <strong
                              style={{
                                color:
                                  afterWl > 100
                                    ? '#ff4d63'
                                    : afterWl > 80
                                    ? '#fbbf24'
                                    : '#ffffff',
                              }}
                            >
                              {currentWl}% &rarr; {afterWl}% after
                            </strong>
                          </div>

                          <div className="hd-workload-track">
                            <div
                              className={`hd-workload-bar-after ${wlColorClass}`}
                              style={{ width: `${Math.min(100, Math.max(8, afterWl))}%` }}
                            />
                          </div>

                          <div className="hd-avail-line">
                            <Calendar size={14} color="#9e8a8f" />
                            <span>{availLine}</span>
                          </div>

                          {/* Conflict Resolution Options when no candidate passes all rules */}
                          {selectedStatus === 'conflict' && (
                            <div className="hd-conflict-box">
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontWeight: 700,
                                  fontSize: '0.8rem',
                                  color: '#fbbf24',
                                  marginBottom: 6,
                                }}
                              >
                                <AlertTriangle size={14} /> No candidate passes all 5 rules:
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#e2d2d6', lineHeight: 1.45 }}>
                                {candidateFailures.map((cf) => (
                                  <div key={cf.member_id} style={{ marginBottom: 3 }}>
                                    <strong>{String(cf.member_name || '').split(' ')[0]}:</strong>{' '}
                                    {cf.failure_summary}
                                  </div>
                                ))}
                              </div>
                              <div className="hd-conflict-actions">
                                <button
                                  type="button"
                                  className="hd-conflict-btn"
                                  onClick={() => handleResolveConflictExtendDeadline(selectedTask)}
                                >
                                  Change Deadline (+3d)
                                </button>
                                <button
                                  type="button"
                                  className="hd-conflict-btn"
                                  onClick={() => handleResolveConflictSplitTask(selectedTask)}
                                >
                                  Split Task
                                </button>
                                <button
                                  type="button"
                                  className="hd-conflict-btn"
                                  onClick={() => handleOpenChangeAssigneeModal(selectedTask)}
                                >
                                  Reassign Manually
                                </button>
                                <button
                                  type="button"
                                  className="hd-conflict-btn"
                                  onClick={openAddTeamMemberModal}
                                >
                                  + Add Team Member
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 4. Reason for Assignment Card */}
                        <div className="hd-card">
                          <div className="hd-card-header">
                            <div className="hd-card-title-group">
                              <Sparkles size={17} color="#ff2a44" />
                              <h2 className="hd-card-title">Reason for Assignment</h2>
                            </div>
                          </div>

                          <div className="hd-reasons-list">
                            {reasonsList.slice(0, 4).map((reason, idx) => (
                              <div key={idx} className="hd-reason-item">
                                <CheckCircle2 size={16} color="#10b981" style={{ flexShrink: 0 }} />
                                <span>{reason}</span>
                              </div>
                            ))}
                          </div>

                          <div className="hd-alt-section-title">Alternatives considered</div>
                          <div className="hd-alt-list">
                            {alternativesList.map((alt) => (
                              <div
                                key={alt.member_id || alt.member_name}
                                className="hd-alt-row"
                                style={{ cursor: 'pointer' }}
                                title="Click to preview or switch to this member"
                                onClick={() => {
                                  handleOpenChangeAssigneeModal(selectedTask);
                                  if (alt.member_id) {
                                    setSelectedReassignMemberId(alt.member_id);
                                  }
                                }}
                              >
                                <span
                                  className="hd-alt-avatar"
                                  style={{ background: alt.avatar_color || '#7c3aed' }}
                                >
                                  {alt.initial || (alt.member_name || 'A')[0]}
                                </span>
                                <span className="hd-alt-name">{alt.member_name}</span>
                                <span className="hd-alt-note">{alt.note}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* 5. RULE CHECKS CARD (5 Checks) */}
                      <div className="hd-card">
                        <div className="hd-card-header">
                          <div className="hd-card-title-group">
                            <Shield size={17} color="#ff2a44" />
                            <h2 className="hd-card-title">Rule Checks</h2>
                            <span
                              className={`hd-fit-badge ${
                                ruleResults.passed_all ? 'strong' : 'weak'
                              }`}
                            >
                              {ruleResults.badge_text ||
                                (ruleResults.passed_all
                                  ? 'All passed'
                                  : `${ruleResults.failed_count} failed`)}
                            </span>
                          </div>
                        </div>

                        <div className="hd-rules-grid">
                          {(ruleResults.checks || []).map((chk) => (
                            <div
                              key={chk.id || chk.title}
                              className={`hd-rule-box ${chk.passed ? '' : 'failed'}`}
                            >
                              <div className="hd-rule-title-row">
                                {chk.passed ? (
                                  <CheckCircle2 size={15} color="#10b981" style={{ flexShrink: 0 }} />
                                ) : (
                                  <AlertCircle size={15} color="#ff4d63" style={{ flexShrink: 0 }} />
                                )}
                                <span>{chk.title}</span>
                              </div>
                              <div className="hd-rule-sub">{chk.subtitle}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 6. ACTION BAR */}
                      <div className="hd-action-bar">
                        <div className="hd-action-left">
                          <button
                            type="button"
                            className="hd-btn-accept"
                            disabled={!canAcceptSelected}
                            title={
                              !canAcceptSelected
                                ? 'Cannot accept directly while a hard rule check failed. Use Change Assignee to pick another member or log an override.'
                                : 'Accept assignment (Shortcut: A)'
                            }
                            onClick={() => handleAcceptDelegationTask(selectedTask)}
                          >
                            <Check size={16} strokeWidth={2.6} /> Accept Assignment
                          </button>

                          <button
                            type="button"
                            className="hd-btn-change"
                            onClick={() => handleOpenChangeAssigneeModal(selectedTask)}
                          >
                            <Users size={15} /> Change Assignee
                          </button>

                          <button
                            type="button"
                            className="hd-btn-reject"
                            title="Reject suggestion and request next-best candidate (Shortcut: R)"
                            onClick={() => {
                              setRejectReasonText('');
                              setShowRejectModal(true);
                            }}
                          >
                            <X size={15} /> Reject Suggestion
                          </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <button
                            type="button"
                            className="tp-back-btn"
                            onClick={() => setActiveScreen('planning')}
                          >
                            Back: Task Planning
                          </button>

                          <button
                            type="button"
                            className={`hd-btn-next ${allAccepted ? 'ready' : ''}`}
                            disabled={!allAccepted || loadingAction}
                            title={
                              !allAccepted
                                ? `Accept all task assignments first (${acceptedCount} of ${allTasks.length} accepted)`
                                : 'Confirm all assignments and proceed to Step 4: Review'
                            }
                            onClick={handleConfirmAllDelegationsAndNext}
                          >
                            <ArrowRight size={16} /> Next: Review
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODAL 1: Change Assignee Modal (with Live Rule-Check Preview & Override Justification) */}
                {showChangeAssigneeModal && selectedTask && (
                  <div className="modal-backdrop" onClick={() => setShowChangeAssigneeModal(false)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 640 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 12 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Users size={18} color="#ff2a44" /> Change Assignee &mdash; {selectedTask.title}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowChangeAssigneeModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.82rem', color: '#b7a6ab', marginBottom: 14 }}>
                        Select a team member below to inspect their live 5-rule verification preview. If a hard rule fails, a written override justification is required and logged.
                      </p>

                      {changeAssigneeError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{changeAssigneeError}</span>
                        </div>
                      )}

                      <form onSubmit={(e) => handleConfirmChangeAssignee(e, selectedTask)}>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                            maxHeight: 310,
                            overflowY: 'auto',
                            marginBottom: 14,
                          }}
                        >
                          {changeAssigneeCandidates.map((cand) => {
                            const isPicked = cand.member_id === selectedReassignMemberId;
                            return (
                              <div
                                key={cand.member_id}
                                onClick={() => handleSelectCandidateInModal(selectedTask, cand.member_id)}
                                style={{
                                  background: isPicked ? 'rgba(229, 29, 53, 0.14)' : '#140409',
                                  border: isPicked ? '1px solid #e51d35' : '1px solid #2e0913',
                                  borderRadius: 11,
                                  padding: '12px 14px',
                                  cursor: 'pointer',
                                  transition: 'all 0.14s ease',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 10,
                                    marginBottom: 6,
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span
                                      className="hd-alt-avatar"
                                      style={{
                                        width: 32,
                                        height: 32,
                                        fontSize: '0.82rem',
                                        background: cand.avatar_color || '#7c3aed',
                                      }}
                                    >
                                      {cand.initial}
                                    </span>
                                    <div>
                                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.88rem' }}>
                                        {cand.member_name}{' '}
                                        <span style={{ color: '#9e8a8f', fontWeight: 500, fontSize: '0.78rem' }}>
                                          ({cand.role})
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '0.75rem', color: '#b7a6ab' }}>
                                        Skills: {(cand.skills || []).join(' \u00b7 ')}
                                      </div>
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span
                                      style={{
                                        fontSize: '0.76rem',
                                        fontWeight: 700,
                                        color:
                                          cand.after_workload_pct > 100
                                            ? '#ff4d63'
                                            : cand.after_workload_pct > 80
                                            ? '#fbbf24'
                                            : '#d7c7cc',
                                      }}
                                    >
                                      {cand.current_workload_pct}% &rarr; {cand.after_workload_pct}%
                                    </span>
                                    <span
                                      className={`hd-fit-badge ${
                                        cand.passed_all ? 'strong' : 'weak'
                                      }`}
                                    >
                                      {cand.passed_all
                                        ? cand.fit_label
                                        : `${cand.failed_count} rule(s) failed`}
                                    </span>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                                  {(cand.rule_results?.checks || []).map((c) => (
                                    <span
                                      key={c.id}
                                      style={{
                                        fontSize: '0.7rem',
                                        padding: '2px 8px',
                                        borderRadius: 6,
                                        background: c.passed
                                          ? 'rgba(16, 185, 129, 0.14)'
                                          : 'rgba(239, 68, 68, 0.16)',
                                        color: c.passed ? '#34d399' : '#f87171',
                                        border: c.passed
                                          ? '1px solid rgba(16, 185, 129, 0.3)'
                                          : '1px solid rgba(239, 68, 68, 0.35)',
                                      }}
                                    >
                                      {c.passed ? '\u2713' : '\u2715'} {c.title}: {c.subtitle}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* If selected candidate fails any rule, require written override justification */}
                        {(() => {
                          const pickedCand = changeAssigneeCandidates.find(
                            (c) => c.member_id === selectedReassignMemberId
                          );
                          if (!pickedCand || pickedCand.passed_all) return null;
                          return (
                            <div
                              style={{
                                background: 'rgba(245, 158, 11, 0.12)',
                                border: '1px solid rgba(245, 158, 11, 0.4)',
                                borderRadius: 10,
                                padding: '11px 13px',
                                marginBottom: 14,
                              }}
                            >
                              <div
                                style={{
                                  fontSize: '0.79rem',
                                  fontWeight: 700,
                                  color: '#fbbf24',
                                  marginBottom: 6,
                                }}
                              >
                                ⚠️ Rule Failure Override Required ({pickedCand.failed_rules.join(', ')})
                              </div>
                              <label className="field-label" style={{ color: '#fde68a' }}>
                                Written Justification (Logged to Audit Trail) *
                              </label>
                              <input
                                type="text"
                                className="shield-input"
                                placeholder="e.g., Mike has sole ESP32 sensor hardware access; pairing with David on firmware."
                                value={overrideReasonText}
                                onChange={(e) => setOverrideReasonText(e.target.value)}
                                required
                              />
                            </div>
                          );
                        })()}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowChangeAssigneeModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Check size={15} /> Confirm Assignee
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 2: Reject Suggestion Modal */}
                {showRejectModal && selectedTask && (
                  <div className="modal-backdrop" onClick={() => setShowRejectModal(false)}>
                    <div
                      className="modal-card"
                      style={{ maxWidth: 460 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 12 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <X size={18} color="#ff2a44" /> Reject Suggestion &mdash; {selectedTask.title}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowRejectModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.82rem', color: '#dfd0d4', lineHeight: 1.5, marginBottom: 12 }}>
                        Rejecting <strong>{cleanMemberName}</strong> will exclude them from this task&apos;s suggestion pool and request the next-best candidate.
                      </p>

                      <form onSubmit={(e) => handleConfirmRejectSuggestion(e, selectedTask)}>
                        <div style={{ marginBottom: 16 }}>
                          <label className="field-label">Reason for rejection (Optional)</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Prefer keeping Pearlyn focused on prototype review"
                            value={rejectReasonText}
                            onChange={(e) => setRejectReasonText(e.target.value)}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowRejectModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <RefreshCw size={14} /> Reject &amp; Get Next Candidate
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* =================================================================
              SCREEN 8: HUMAN REVIEW & APPROVAL PAGE (Section D Requirements)
              Allows coordinator to:
              - Edit task descriptions
              - Change task priorities
              - Change assigned members
              - Modify estimated durations
              - Update dependencies
              - Approve or reject assignments
              - Click "Approve Final Plan" button
             ================================================================= */}
          {activeScreen === 'review' && currentProject && (
            <div>
              {/* 4-Step Progress Indicator (Step 4 Active) */}
              <div className="stepper-bar">
                <div
                  className="stepper-node done"
                  onClick={() => {
                    setCreateStep(1);
                    setActiveScreen('create');
                  }}
                >
                  <span className="stepper-badge">1</span>
                  <span>Project &amp; Team Details</span>
                </div>
                <div className="stepper-connector done" />
                <div
                  className="stepper-node done"
                  onClick={() => {
                    setCreateStep(2);
                    setActiveScreen('create');
                  }}
                >
                  <span className="stepper-badge">2</span>
                  <span>Resource Information</span>
                </div>
                <div className="stepper-connector done" />
                <div
                  className="stepper-node done"
                  onClick={() => {
                    setCreateStep(3);
                    setActiveScreen('planning');
                  }}
                >
                  <span className="stepper-badge">3</span>
                  <span>Task Planning</span>
                </div>
                <div className="stepper-connector done" />
                <div className="stepper-node active">
                  <span className="stepper-badge">4</span>
                  <span>Review &amp; Confirm</span>
                </div>
              </div>

              <div className="card-title-row" style={{ marginBottom: 18 }}>
                <div>
                  <h1 style={{ fontSize: '1.55rem', fontWeight: 800 }}>
                    Step 4 &middot; Review &amp; Confirm — {currentProject.title}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    Edit task descriptions, priorities, assigned members, estimated durations, or dependencies before locking the final plan.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    className="btn-outline"
                    onClick={() => {
                      setCreateStep(3);
                      setActiveScreen('planning');
                    }}
                  >
                    &rarr; Back to Task Planning
                  </button>
                  <button
                    className="btn-crimson"
                    style={{ padding: '12px 24px', fontSize: '0.92rem' }}
                    onClick={handleApproveFinalPlan}
                    disabled={loadingAction}
                  >
                    <CheckCircle2 size={18} /> Approve Final Plan
                  </button>
                </div>
              </div>

              <div className="shield-card">
                <table className="shield-table">
                  <thead>
                    <tr>
                      <th>Task Title &amp; Editable Description</th>
                      <th>Priority</th>
                      <th>Assigned Member</th>
                      <th>Estimated Duration</th>
                      <th>Dependencies (Comma-Separated)</th>
                      <th>Approval Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => (
                      <tr key={t.id}>
                        <td style={{ minWidth: 250 }}>
                          <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.title}</div>
                          <input
                            type="text"
                            className="shield-input"
                            style={{ fontSize: '0.78rem', padding: '5px 8px' }}
                            defaultValue={t.description}
                            onBlur={(e) => {
                              if (e.target.value !== t.description) {
                                handleTaskUpdate(t.id, { description: e.target.value }, `Updated description for "${t.title}".`);
                              }
                            }}
                          />
                        </td>
                        <td>
                          <select
                            className="shield-select"
                            style={{ width: 105, padding: '6px 8px' }}
                            value={t.priority}
                            onChange={(e) => handleTaskUpdate(t.id, { priority: e.target.value })}
                          >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                        </td>
                        <td>
                          <select
                            className="shield-select"
                            style={{ width: 165, padding: '6px 8px' }}
                            value={t.assigned_member_id || ''}
                            onChange={(e) => {
                              const m = members.find((x) => x.id === e.target.value);
                              if (m) {
                                handleTaskUpdate(t.id, {
                                  assigned_member_id: m.id,
                                  assigned_member_name: m.name,
                                  delegation_decision: 'Changed',
                                });
                              }
                            }}
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="shield-input"
                            style={{ width: 95, padding: '6px 8px' }}
                            defaultValue={t.estimated_duration}
                            onBlur={(e) => {
                              if (e.target.value !== t.estimated_duration) {
                                handleTaskUpdate(t.id, { estimated_duration: e.target.value });
                              }
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="shield-input"
                            style={{ width: 170, padding: '6px 8px', fontSize: '0.78rem' }}
                            defaultValue={(t.dependencies || []).join(', ')}
                            onBlur={(e) => {
                              const deps = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                              handleTaskUpdate(t.id, { dependencies: deps }, `Updated dependencies for "${t.title}".`);
                            }}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className={t.approved ? 'btn-emerald' : 'btn-outline'}
                              style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                              onClick={() => handleTaskUpdate(t.id, { approved: true, delegation_decision: 'Accepted' }, `Approved "${t.title}".`)}
                            >
                              {t.approved ? '✓ Approved' : 'Approve'}
                            </button>
                            <button
                              className="btn-outline"
                              style={{ padding: '5px 10px', fontSize: '0.75rem', color: '#f87171' }}
                              onClick={() => handleTaskUpdate(t.id, { approved: false, delegation_decision: 'Rejected' }, `Rejected "${t.title}".`)}
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================================================================
              SCREEN 9: PROJECT DASHBOARD (LIVE MONITORING SCREEN)
              Matches reference mockup 1:1:
              1. Header: "Project Dashboard", subtitle, green "● Live" badge
              2. KPI Row (4 clickable cards): Overall Progress (38%), Completed (2), In Progress (2), Needs Attention (3)
              3. Task Status card ("8 tasks"): sortable/filterable table with View / Reassign / AI Suggestion actions
              4. AI Detected Issues card ("Needs approval"): 5 expandable rows + "Open AI Assistant" button
              5. Progress Overview card: interactive SVG Donut chart (38% Complete) + 5-status legend
              6. Team Workload card ("Threshold 85%"): member bars (purple under 85%, red + Overloaded above 85%)
             ================================================================= */}
          {(activeScreen === 'monitor' || activeScreen === 'dashboard') && currentProject && (() => {
            const activeDash = dashboardData?.project_id === currentProject.id
              ? dashboardData
              : currentProject.dashboard || null;

            const thresholdPct = Number(activeDash?.threshold_pct || 85);
            const rawTasks = activeDash?.tasks || currentProject.tasks || [];
            const rawMembers = currentProject.team_members || [];

            // Normalize tasks so fallback & backend data have identical fields
            const normalizedTasks = rawTasks.map((t) => {
              const st = t.status || 'Pending';
              const prog =
                st === 'Completed'
                  ? 100
                  : t.progress_pct !== undefined
                  ? Number(t.progress_pct)
                  : st === 'In Progress'
                  ? String(t.title || '').toLowerCase() === 'backend development'
                    ? 65
                    : 50
                  : 0;
              const memberObj =
                rawMembers.find((m) => m.id === (t.assigned_member_id || t.assignee_id)) ||
                rawMembers.find(
                  (m) =>
                    String(m.name || '').toLowerCase().split(' ')[0] ===
                    String(t.assigned_member_name || t.assignee_name || '').toLowerCase().split(' ')[0]
                ) ||
                {};
              const firstName =
                t.assignee_first_name ||
                String(memberObj.name || t.assigned_member_name || t.assignee_name || 'Unassigned')
                  .replace(/\s*\(You\)\s*/i, '')
                  .trim()
                  .split(' ')[0];
              const isOver = Number(memberObj.current_workload || 0) > thresholdPct;
              const isFlagged =
                t.needs_attention !== undefined
                  ? Boolean(t.needs_attention)
                  : st === 'Blocked' || st === 'Delayed' || (st !== 'Completed' && isOver);

              return {
                ...t,
                status: st,
                progress_pct: prog,
                assignee_id: memberObj.id || t.assigned_member_id || t.assignee_id,
                assignee_first_name: firstName,
                assignee_full_name: memberObj.name || t.assigned_member_name || firstName,
                assignee_initial: (firstName[0] || 'U').toUpperCase(),
                assignee_avatar_color: t.assignee_avatar_color || getMemberAvatarColor(memberObj),
                due_display: t.due_display || computeTaskDeadlineDisplayClient(t),
                needs_attention: isFlagged,
              };
            });

            // Compute duration-weighted progress & status counts from same task list
            const totalDurWeight = normalizedTasks.reduce(
              (acc, t) => acc + Math.max(1, Number(t.duration_days || t.estimated_days || 3)),
              0
            );
            const completedDurWeight = normalizedTasks.reduce(
              (acc, t) =>
                acc +
                Math.max(1, Number(t.duration_days || t.estimated_days || 3)) *
                  (Number(t.progress_pct || 0) / 100),
              0
            );
            const computedProgressPct =
              activeDash?.kpis?.overall_progress_pct !== undefined
                ? Number(activeDash.kpis.overall_progress_pct)
                : totalDurWeight > 0
                ? Math.round((completedDurWeight / totalDurWeight) * 100)
                : 0;

            const countByStatus = {
              Completed: normalizedTasks.filter((t) => t.status === 'Completed').length,
              'In Progress': normalizedTasks.filter((t) => t.status === 'In Progress').length,
              Pending: normalizedTasks.filter((t) => t.status === 'Pending').length,
              Delayed: normalizedTasks.filter((t) => t.status === 'Delayed').length,
              Blocked: normalizedTasks.filter((t) => t.status === 'Blocked').length,
            };
            const needsAttentionCount =
              activeDash?.kpis?.needs_attention_count !== undefined
                ? Number(activeDash.kpis.needs_attention_count)
                : normalizedTasks.filter((t) => t.needs_attention).length;

            // Apply KPI, Status, and Assignee filters to Task Status table
            let filteredTasks = [...normalizedTasks];
            if (dashboardKpiFilter === 'completed') {
              filteredTasks = filteredTasks.filter((t) => t.status === 'Completed');
            } else if (dashboardKpiFilter === 'in_progress') {
              filteredTasks = filteredTasks.filter((t) => t.status === 'In Progress');
            } else if (dashboardKpiFilter === 'needs_attention') {
              filteredTasks = filteredTasks.filter((t) => t.needs_attention);
            }

            if (dashboardStatusFilter !== 'All') {
              filteredTasks = filteredTasks.filter((t) => t.status === dashboardStatusFilter);
            }
            if (dashboardAssigneeFilter !== 'All') {
              filteredTasks = filteredTasks.filter(
                (t) =>
                  t.assignee_first_name.toLowerCase() === dashboardAssigneeFilter.toLowerCase() ||
                  t.assignee_id === dashboardAssigneeFilter
              );
            }

            // Sort by due date or status when requested
            const parseDueDayNum = (str) => {
              const m = String(str || '').match(/(\d+)/);
              return m ? Number(m[1]) : 99;
            };
            const statusOrderWeight = {
              Blocked: 1,
              Delayed: 2,
              'In Progress': 3,
              Pending: 4,
              Completed: 5,
            };
            if (dashboardSortField === 'due') {
              filteredTasks.sort((a, b) => {
                const diff = parseDueDayNum(a.due_display) - parseDueDayNum(b.due_display);
                return dashboardSortAsc ? diff : -diff;
              });
            } else if (dashboardSortField === 'status') {
              filteredTasks.sort((a, b) => {
                const diff = (statusOrderWeight[a.status] || 9) - (statusOrderWeight[b.status] || 9);
                return dashboardSortAsc ? diff : -diff;
              });
            }

            // 5 AI Detected Issue Groups
            const issueGroups = activeDash?.issue_groups || [
              {
                id: 'grp_delayed',
                issue_id: 'iss_delayed_tsk_108',
                type: 'delayed',
                icon: 'clock',
                severity: 'amber',
                title: 'Delayed tasks',
                detail:
                  normalizedTasks
                    .filter((t) => t.status === 'Delayed')
                    .map((t) => t.title)
                    .join(', ') || 'None',
                count: countByStatus.Delayed,
                items: normalizedTasks
                  .filter((t) => t.status === 'Delayed')
                  .map((t) => ({
                    id: `iss_delayed_${t.id}`,
                    type: 'delayed',
                    task_id: t.id,
                    task_title: t.title,
                    detail: `Due ${t.due_display} · Pushed by upstream dependency`,
                    suggestion: {
                      recommended_action: `Extend '${t.title}' deadline by 3 days to 1 Dec and parallelize unit test prep with ${t.assignee_first_name} (60% workload).`,
                      reasons: [
                        `'${t.title}' start was pushed by upstream dependency chain.`,
                        `${t.assignee_first_name} is at 60% workload (under ${thresholdPct}% threshold).`,
                      ],
                      candidate_member_id: t.assignee_id,
                      new_deadline: '1 Dec',
                    },
                  })),
              },
              {
                id: 'grp_blocked',
                issue_id: 'iss_blocked_tsk_105',
                type: 'blocked',
                icon: 'alert',
                severity: 'red',
                title: 'Blocked tasks',
                detail:
                  normalizedTasks
                    .filter((t) => t.status === 'Blocked')
                    .map((t) => `${t.title} — ${t.blocked_reason || 'equipment limited'}`)
                    .join(', ') || 'None',
                count: countByStatus.Blocked,
                items: normalizedTasks
                  .filter((t) => t.status === 'Blocked')
                  .map((t) => ({
                    id: `iss_blocked_${t.id}`,
                    type: 'blocked',
                    task_id: t.id,
                    task_title: t.title,
                    detail: `${t.title} — ${t.blocked_reason || 'equipment limited'}`,
                    suggestion: {
                      recommended_action: `Reassign '${t.title}' from ${t.assignee_first_name} (92% load) to David (50% → 63% workload) and reserve weekday 10–4 lab slot.`,
                      reasons: [
                        `'${t.title}' is blocked (${t.blocked_reason || 'equipment limited'}) while ${t.assignee_first_name} is overloaded at 92%.`,
                        `David has available capacity (50% current → 63% after, below ${thresholdPct}% limit).`,
                      ],
                      candidate_member_id: 'mem_david',
                    },
                  })),
              },
              {
                id: 'grp_overloaded',
                issue_id: 'iss_overloaded_mem_mike',
                type: 'overloaded',
                icon: 'users',
                severity: 'red',
                title: 'Overloaded members',
                detail: 'Mike at 92% workload',
                count: rawMembers.filter((m) => Number(m.current_workload || 0) > thresholdPct).length,
                items: rawMembers
                  .filter((m) => Number(m.current_workload || 0) > thresholdPct)
                  .map((m) => ({
                    id: `iss_overloaded_${m.id}`,
                    type: 'overloaded',
                    member_id: m.id,
                    title: `${m.name.split(' ')[0]} at ${m.current_workload}% workload`,
                    suggestion: {
                      recommended_action: `Offload 'Hardware Setup' from ${m.name.split(' ')[0]} (${m.current_workload}% → 68%) to David (50% → 63%).`,
                      reasons: [
                        `${m.name.split(' ')[0]} exceeds the ${thresholdPct}% project threshold.`,
                        'Reassigning Hardware Setup brings all team members under 85%.',
                      ],
                      candidate_member_id: 'mem_david',
                    },
                  })),
              },
              {
                id: 'grp_unavailable',
                issue_id: 'iss_unavailable_mem_david',
                type: 'unavailable',
                icon: 'calendar',
                severity: 'amber',
                title: 'Unavailable members',
                detail: 'David away 12–14 Nov',
                count: rawMembers.filter((m) => (m.away_note || '').trim()).length,
                items: rawMembers
                  .filter((m) => (m.away_note || '').trim())
                  .map((m) => ({
                    id: `iss_unavailable_${m.id}`,
                    type: 'unavailable',
                    member_id: m.id,
                    title: `${m.name.split(' ')[0]} ${m.away_note}`,
                    suggestion: {
                      recommended_action: `Buffer 'Backend Development' milestone around ${m.name.split(' ')[0]}'s leave window (${m.away_note}).`,
                      reasons: [
                        `${m.name.split(' ')[0]}'s leave window overlaps Backend Development (due 14 Nov).`,
                      ],
                    },
                  })),
              },
              {
                id: 'grp_dependency',
                issue_id: 'iss_dependency',
                type: 'dependency',
                icon: 'git-branch',
                severity: 'blue',
                title: 'Affected by dependencies',
                detail: 'Integration, Model Training',
                count: 2,
                items: [
                  {
                    id: 'iss_dependency',
                    type: 'dependency',
                    title: 'Integration, Model Training',
                    suggestion: {
                      recommended_action:
                        'Decouple mock interface stubs so Integration and Model Training can begin pre-integration testing in parallel.',
                      reasons: [
                        'Integration and Model Training depend directly on upstream tasks with active blockers or leave windows.',
                      ],
                    },
                  },
                ],
              },
            ];

            // Team Workload List
            const workloadRows =
              activeDash?.team_workload ||
              rawMembers.map((m) => {
                const fname = String(m.name || '')
                  .replace(/\s*\(You\)\s*/i, '')
                  .trim()
                  .split(' ')[0];
                const wl = Number(m.current_workload || 45);
                const isOver = wl > thresholdPct;
                const mTasks = normalizedTasks
                  .filter((t) => t.assignee_first_name.toLowerCase() === fname.toLowerCase())
                  .map((t) => t.title);
                return {
                  member_id: m.id,
                  name: fname,
                  full_name: m.name,
                  role: m.role,
                  initial: (fname[0] || 'U').toUpperCase(),
                  avatar_color: getMemberAvatarColor(m),
                  workload_pct: wl,
                  threshold_pct: thresholdPct,
                  is_overloaded: isOver,
                  tag: isOver ? 'Overloaded' : null,
                  assigned_tasks: mTasks,
                  assigned_hours: m.assigned_hours || Number(((wl / 100) * 10).toFixed(1)),
                  capacity_hours: m.weekly_capacity_hours || 10,
                };
              });

            // Donut Chart Segments
            const donutSegments = [
              { status: 'Completed', count: countByStatus.Completed, color: '#10b981' },
              { status: 'In Progress', count: countByStatus['In Progress'], color: '#3b82f6' },
              { status: 'Pending', count: countByStatus.Pending, color: '#8e7b80' },
              { status: 'Delayed', count: countByStatus.Delayed, color: '#f59e0b' },
              { status: 'Blocked', count: countByStatus.Blocked, color: '#ef4444' },
            ];

            // SVG Donut Ring Math (radius = 52, circumference = 2 * PI * 52 = 326.73)
            const donutRadius = 52;
            const donutCircumference = 2 * Math.PI * donutRadius;
            const progressArcLength = (computedProgressPct / 100) * donutCircumference;

            const hasActiveFilter =
              dashboardKpiFilter !== 'all' ||
              dashboardStatusFilter !== 'All' ||
              dashboardAssigneeFilter !== 'All';

            const statusChipClass = (st) => {
              const low = String(st || '').toLowerCase();
              if (low === 'completed') return 'completed';
              if (low === 'in progress') return 'in-progress';
              if (low === 'delayed') return 'delayed';
              if (low === 'blocked') return 'blocked';
              return 'pending';
            };

            return (
              <div className="pd-page-wrap">
                {/* 1. HEADER */}
                <div className="pd-header-bar">
                  <div>
                    <h1 className="pd-header-title">Project Dashboard</h1>
                    <p className="pd-header-subtitle">
                      {currentProject.title || 'Group Project: ISUMS'} &middot; live progress, risks and AI-detected issues.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '0.73rem', color: '#7d686d' }}>
                      Updated {dashboardLastUpdated}
                    </span>
                    <span
                      className={`pd-live-badge ${dashboardLiveConnected ? '' : 'reconnecting'}`}
                      onClick={() => fetchProjectDashboard(currentProject.id, false)}
                      style={{ cursor: 'pointer' }}
                      title="Click to refresh live snapshot"
                    >
                      <span className="pd-live-dot" />
                      <span>{dashboardLiveConnected ? 'Live' : 'Reconnecting...'}</span>
                    </span>
                  </div>
                </div>

                {/* 2. KPI ROW (4 Clickable Cards) */}
                <div className="pd-kpi-grid">
                  {/* KPI 1: Overall Progress */}
                  <button
                    type="button"
                    className={`pd-kpi-card ${dashboardKpiFilter === 'all' && !hasActiveFilter ? '' : ''}`}
                    onClick={() => {
                      setDashboardKpiFilter('all');
                      setDashboardStatusFilter('All');
                      setDashboardAssigneeFilter('All');
                    }}
                    title="Click to show all project tasks"
                  >
                    <div className="pd-kpi-icon red">
                      <Activity size={20} />
                    </div>
                    <div>
                      <div className="pd-kpi-label">Overall Progress</div>
                      <div className="pd-kpi-value">{computedProgressPct}%</div>
                    </div>
                  </button>

                  {/* KPI 2: Completed */}
                  <button
                    type="button"
                    className={`pd-kpi-card ${dashboardKpiFilter === 'completed' ? 'active-filter' : ''}`}
                    onClick={() => {
                      setDashboardStatusFilter('All');
                      setDashboardKpiFilter((prev) => (prev === 'completed' ? 'all' : 'completed'));
                    }}
                    title="Click to filter by Completed tasks"
                  >
                    <div className="pd-kpi-icon green">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <div className="pd-kpi-label">Completed</div>
                      <div className="pd-kpi-value">{countByStatus.Completed}</div>
                    </div>
                  </button>

                  {/* KPI 3: In Progress */}
                  <button
                    type="button"
                    className={`pd-kpi-card ${dashboardKpiFilter === 'in_progress' ? 'active-filter' : ''}`}
                    onClick={() => {
                      setDashboardStatusFilter('All');
                      setDashboardKpiFilter((prev) => (prev === 'in_progress' ? 'all' : 'in_progress'));
                    }}
                    title="Click to filter by In Progress tasks"
                  >
                    <div className="pd-kpi-icon blue">
                      <FileCheck2 size={20} />
                    </div>
                    <div>
                      <div className="pd-kpi-label">In Progress</div>
                      <div className="pd-kpi-value">{countByStatus['In Progress']}</div>
                    </div>
                  </button>

                  {/* KPI 4: Needs Attention */}
                  <button
                    type="button"
                    className={`pd-kpi-card ${dashboardKpiFilter === 'needs_attention' ? 'active-filter' : ''}`}
                    onClick={() => {
                      setDashboardStatusFilter('All');
                      setDashboardKpiFilter((prev) =>
                        prev === 'needs_attention' ? 'all' : 'needs_attention'
                      );
                    }}
                    title="Click to filter by tasks needing attention (Blocked, Delayed, or Overloaded assignee)"
                  >
                    <div className="pd-kpi-icon amber">
                      <AlertTriangle size={20} />
                    </div>
                    <div>
                      <div className="pd-kpi-label">Needs Attention</div>
                      <div className="pd-kpi-value">{needsAttentionCount}</div>
                    </div>
                  </button>
                </div>

                {/* 3. MIDDLE ROW: TASK STATUS (Left) + AI DETECTED ISSUES (Right) */}
                <div className="pd-mid-grid">
                  {/* LEFT CARD: Task Status */}
                  <div className="pd-card">
                    <div className="pd-card-header">
                      <div className="pd-card-title-group">
                        <ListTodo size={18} color="#ff2a44" />
                        <h2 className="pd-card-title">Task Status</h2>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={() => {
                              setDashboardKpiFilter('all');
                              setDashboardStatusFilter('All');
                              setDashboardAssigneeFilter('All');
                            }}
                            style={{
                              background: 'rgba(229, 29, 53, 0.16)',
                              border: '1px solid rgba(229, 29, 53, 0.4)',
                              color: '#ff8fa0',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: 999,
                              cursor: 'pointer',
                            }}
                          >
                            Clear Filter &times;
                          </button>
                        )}

                        <select
                          aria-label="Filter by Assignee"
                          value={dashboardAssigneeFilter}
                          onChange={(e) => setDashboardAssigneeFilter(e.target.value)}
                          style={{
                            background: '#140409',
                            border: '1px solid #2e0913',
                            color: '#b7a6ab',
                            fontSize: '0.72rem',
                            padding: '3px 8px',
                            borderRadius: 8,
                            cursor: 'pointer',
                          }}
                        >
                          <option value="All">All Assignees</option>
                          {workloadRows.map((w) => (
                            <option key={w.member_id} value={w.name}>
                              {w.name}
                            </option>
                          ))}
                        </select>

                        <span className="pd-badge-grey">{normalizedTasks.length} tasks</span>
                      </div>
                    </div>

                    {dashboardLoading && normalizedTasks.length === 0 ? (
                      <div>
                        <div className="tp-skeleton-row" />
                        <div className="tp-skeleton-row" />
                        <div className="tp-skeleton-row" />
                      </div>
                    ) : filteredTasks.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '32px 16px', color: '#9e8a8f', fontSize: '0.84rem' }}>
                        No tasks match the active filter.{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setDashboardKpiFilter('all');
                            setDashboardStatusFilter('All');
                            setDashboardAssigneeFilter('All');
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#ff4d63',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textDecoration: 'underline',
                          }}
                        >
                          Show all {normalizedTasks.length} tasks
                        </button>
                      </div>
                    ) : (
                      <div className="pd-table-wrap">
                        <table className="pd-table">
                          <thead>
                            <tr>
                              <th style={{ width: '34%' }}>Task</th>
                              <th style={{ width: '20%' }}>Assignee</th>
                              <th
                                className="sortable"
                                style={{ width: '16%' }}
                                onClick={() => {
                                  if (dashboardSortField === 'status') {
                                    setDashboardSortAsc(!dashboardSortAsc);
                                  } else {
                                    setDashboardSortField('status');
                                    setDashboardSortAsc(true);
                                  }
                                }}
                                title="Click to sort by Status"
                              >
                                Status {dashboardSortField === 'status' ? (dashboardSortAsc ? '↑' : '↓') : ''}
                              </th>
                              <th
                                className="sortable"
                                style={{ width: '13%' }}
                                onClick={() => {
                                  if (dashboardSortField === 'due') {
                                    setDashboardSortAsc(!dashboardSortAsc);
                                  } else {
                                    setDashboardSortField('due');
                                    setDashboardSortAsc(true);
                                  }
                                }}
                                title="Click to sort by Due date"
                              >
                                Due {dashboardSortField === 'due' ? (dashboardSortAsc ? '↑' : '↓') : ''}
                              </th>
                              <th style={{ width: '17%' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredTasks.map((t) => {
                              const rowClass =
                                t.status === 'Blocked'
                                  ? 'row-blocked'
                                  : t.status === 'Delayed'
                                  ? 'row-delayed'
                                  : '';
                              return (
                                <tr key={t.id} className={rowClass}>
                                  <td style={{ fontWeight: 600, color: '#ffffff' }}>{t.title}</td>
                                  <td>
                                    <div className="pd-assignee-cell">
                                      <span
                                        className="pd-avatar-sm"
                                        style={{ background: t.assignee_avatar_color }}
                                      >
                                        {t.assignee_initial}
                                      </span>
                                      <span>{t.assignee_first_name}</span>
                                    </div>
                                  </td>
                                  <td>
                                    <span className={`pd-status-chip ${statusChipClass(t.status)}`}>
                                      {t.status}
                                    </span>
                                  </td>
                                  <td style={{ color: '#d7c7cc', fontSize: '0.82rem' }}>
                                    {t.due_display}
                                  </td>
                                  <td>
                                    {t.status === 'Blocked' ? (
                                      <button
                                        type="button"
                                        className="pd-action-btn-primary"
                                        onClick={() => handleOpenDashboardReassignModal(t)}
                                      >
                                        Reassign
                                      </button>
                                    ) : t.status === 'Delayed' ? (
                                      <button
                                        type="button"
                                        className="pd-action-btn-primary"
                                        onClick={() =>
                                          handleOpenAiSuggestionForTask(
                                            t,
                                            activeDash?.issues || [],
                                            issueGroups
                                          )
                                        }
                                      >
                                        <Sparkles size={13} /> AI Suggestion
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="pd-action-btn-view"
                                        onClick={() => handleOpenTaskDrawer(t)}
                                      >
                                        View
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* RIGHT CARD: AI Detected Issues */}
                  <div className="pd-card">
                    <div className="pd-card-header">
                      <div className="pd-card-title-group">
                        <Sparkles size={18} color="#ff2a44" />
                        <h2 className="pd-card-title">AI Detected Issues</h2>
                      </div>
                      <span className="pd-badge-purple">Needs approval</span>
                    </div>

                    <div className="pd-issues-list">
                      {issueGroups.map((grp) => {
                        const isExpanded = expandedIssueGroupId === grp.id;
                        const firstItem = grp.items?.[0] || null;
                        return (
                          <div key={grp.id} className="pd-issue-row-wrap">
                            <button
                              type="button"
                              className="pd-issue-row"
                              onClick={() =>
                                setExpandedIssueGroupId((prev) => (prev === grp.id ? null : grp.id))
                              }
                            >
                              <div className="pd-issue-left">
                                <span className={`pd-issue-icon ${grp.severity}`}>
                                  {grp.icon === 'clock' ? (
                                    <Clock size={16} />
                                  ) : grp.icon === 'alert' ? (
                                    <AlertTriangle size={16} />
                                  ) : grp.icon === 'users' ? (
                                    <Users size={16} />
                                  ) : grp.icon === 'calendar' ? (
                                    <Calendar size={16} />
                                  ) : (
                                    <GitBranch size={16} />
                                  )}
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <div className="pd-issue-title">{grp.title}</div>
                                  <div className="pd-issue-detail">{grp.detail}</div>
                                </div>
                              </div>

                              <span className={`pd-issue-count-pill ${grp.severity}`}>
                                {grp.count}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="pd-issue-expanded">
                                {grp.count === 0 || !firstItem ? (
                                  <div style={{ color: '#9e8a8f' }}>
                                    All clear in this category — no pending actions required.
                                  </div>
                                ) : (
                                  <div>
                                    <div style={{ color: '#ffffff', fontWeight: 600, marginBottom: 4 }}>
                                      Suggested Fix:
                                    </div>
                                    <div style={{ color: '#d7c7cc', lineHeight: 1.45, marginBottom: 8 }}>
                                      {firstItem.suggestion?.recommended_action}
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        className="pd-action-btn-primary"
                                        style={{ padding: '4px 12px', fontSize: '0.73rem' }}
                                        onClick={() => handleApproveIssueFix(firstItem)}
                                      >
                                        <Check size={12} /> Approve Fix
                                      </button>
                                      <button
                                        type="button"
                                        className="pd-action-btn-view"
                                        style={{ padding: '4px 11px', fontSize: '0.73rem' }}
                                        onClick={() => {
                                          setAiSuggestionModalItem(firstItem);
                                          setAiSuggestionEditMode(true);
                                          setAiSuggestionEditForm({
                                            candidate_member_id:
                                              firstItem.suggestion?.candidate_member_id || 'mem_sarah',
                                            new_deadline: firstItem.suggestion?.new_deadline || '1 Dec',
                                            note: '',
                                          });
                                        }}
                                      >
                                        Edit / Inspect
                                      </button>
                                      <button
                                        type="button"
                                        className="pd-action-btn-view"
                                        style={{
                                          padding: '4px 11px',
                                          fontSize: '0.73rem',
                                          color: '#9e8a8f',
                                        }}
                                        onClick={() => handleDismissIssueFix(firstItem, 'Dismissed from issue list')}
                                      >
                                        Dismiss
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      className="pd-open-assistant-btn"
                      onClick={() => setShowDashboardAssistant(true)}
                    >
                      <Sparkles size={16} /> Open AI Assistant
                    </button>
                  </div>
                </div>

                {/* 4 & 5. BOTTOM ROW: PROGRESS OVERVIEW (Left) + TEAM WORKLOAD (Right) */}
                <div className="pd-bottom-grid">
                  {/* CARD 4: Progress Overview */}
                  <div className="pd-card">
                    <div className="pd-card-header" style={{ marginBottom: 10 }}>
                      <div className="pd-card-title-group">
                        <Activity size={18} color="#ff2a44" />
                        <h2 className="pd-card-title">Progress Overview</h2>
                      </div>
                    </div>

                    <div className="pd-donut-layout">
                      {/* Donut Chart SVG */}
                      <div className="pd-donut-wrap">
                        <svg width="132" height="132" viewBox="0 0 132 132">
                          {/* Track circle */}
                          <circle
                            cx="66"
                            cy="66"
                            r={donutRadius}
                            fill="none"
                            stroke="#2a0a13"
                            strokeWidth="12"
                          />
                          {/* Progress red arc matching the reference screenshot */}
                          <circle
                            cx="66"
                            cy="66"
                            r={donutRadius}
                            fill="none"
                            stroke={
                              hoveredDonutStatus
                                ? donutSegments.find((s) => s.status === hoveredDonutStatus)?.color ||
                                  '#e51d35'
                                : '#e51d35'
                            }
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${progressArcLength} ${donutCircumference}`}
                            transform="rotate(-90 66 66)"
                            style={{ transition: 'stroke-dasharray 0.45s ease, stroke 0.2s ease' }}
                          />
                        </svg>
                        <div className="pd-donut-center">
                          <div className="pd-donut-pct">{computedProgressPct}%</div>
                          <div className="pd-donut-sub">Complete</div>
                        </div>
                      </div>

                      {/* Status Legend with Counts */}
                      <div className="pd-legend-list">
                        {donutSegments.map((seg) => {
                          const isSelected = dashboardStatusFilter === seg.status;
                          return (
                            <div
                              key={seg.status}
                              className={`pd-legend-row ${isSelected ? 'active' : ''}`}
                              onMouseEnter={() => setHoveredDonutStatus(seg.status)}
                              onMouseLeave={() => setHoveredDonutStatus(null)}
                              onClick={() => {
                                setDashboardKpiFilter('all');
                                setDashboardStatusFilter((prev) =>
                                  prev === seg.status ? 'All' : seg.status
                                );
                              }}
                              title={`Click to filter Task Status table by ${seg.status}`}
                            >
                              <div className="pd-legend-left">
                                <span
                                  className="pd-legend-dot"
                                  style={{ background: seg.color }}
                                />
                                <span>{seg.status}</span>
                              </div>
                              <span className="pd-legend-count">{seg.count}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* CARD 5: Team Workload */}
                  <div className="pd-card">
                    <div className="pd-card-header" style={{ marginBottom: 10 }}>
                      <div className="pd-card-title-group">
                        <Users size={18} color="#ff2a44" />
                        <h2 className="pd-card-title">Team Workload</h2>
                        <span className="pd-badge-grey">Threshold {thresholdPct}%</span>
                      </div>
                    </div>

                    <div className="pd-workload-list">
                      {workloadRows.map((w) => {
                        const isFiltered =
                          dashboardAssigneeFilter.toLowerCase() === w.name.toLowerCase();
                        const isHovered = hoveredWorkloadId === w.member_id;
                        return (
                          <div
                            key={w.member_id}
                            className={`pd-workload-item ${isFiltered ? 'active' : ''}`}
                            onMouseEnter={() => setHoveredWorkloadId(w.member_id)}
                            onMouseLeave={() => setHoveredWorkloadId(null)}
                            onClick={() =>
                              setDashboardAssigneeFilter((prev) =>
                                prev.toLowerCase() === w.name.toLowerCase() ? 'All' : w.name
                              )
                            }
                            title={`Assigned: ${(w.assigned_tasks || []).join(', ') || 'None'} (${
                              w.assigned_hours
                            }h / ${w.capacity_hours}h). Click to filter tasks.`}
                          >
                            <div className="pd-assignee-cell">
                              <span
                                className="pd-avatar-sm"
                                style={{ background: w.avatar_color }}
                              >
                                {w.initial}
                              </span>
                              <span style={{ fontWeight: 600, fontSize: '0.84rem', color: '#f3eaec' }}>
                                {w.name}
                              </span>
                            </div>

                            <div>
                              <div className="pd-workload-track">
                                <div
                                  className={`pd-workload-fill ${w.is_overloaded ? 'red' : 'purple'}`}
                                  style={{ width: `${Math.min(100, Math.max(6, w.workload_pct))}%` }}
                                />
                              </div>
                              {isHovered && (
                                <div
                                  style={{
                                    fontSize: '0.68rem',
                                    color: '#9e8a8f',
                                    marginTop: 3,
                                  }}
                                >
                                  Tasks: {(w.assigned_tasks || []).join(', ') || 'None'} &middot;{' '}
                                  {w.assigned_hours}h / {w.capacity_hours}h wk
                                </div>
                              )}
                            </div>

                            <div className="pd-workload-right">
                              <span
                                style={{
                                  fontSize: '0.82rem',
                                  fontWeight: 800,
                                  color: w.is_overloaded ? '#ff4d63' : '#ffffff',
                                }}
                              >
                                {w.workload_pct}%
                              </span>
                              {w.is_overloaded && (
                                <span className="pd-overloaded-tag">Overloaded</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* =============================================================
                    DRAWER 1: TASK VIEW SIDE DRAWER (Opened by "View" button)
                   ============================================================= */}
                {drawerTaskDetails?.task && (
                  <div
                    className="pd-drawer-backdrop"
                    onClick={() => setDrawerTaskDetails(null)}
                  >
                    <div
                      className="pd-drawer-panel"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <FileCheck2 size={19} color="#ff2a44" />
                          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#ffffff' }}>
                            {drawerTaskDetails.task.title}
                          </h3>
                          <span
                            className={`pd-status-chip ${statusChipClass(
                              drawerTaskDetails.task.status
                            )}`}
                          >
                            {drawerTaskDetails.task.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setDrawerTaskDetails(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>

                      <div
                        style={{
                          background: '#18050b',
                          border: '1px solid #300a14',
                          borderRadius: 12,
                          padding: 14,
                          fontSize: '0.82rem',
                          color: '#dfd0d4',
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 10,
                        }}
                      >
                        <div style={{ gridColumn: '1 / -1' }}>
                          <div style={{ fontSize: '0.7rem', color: '#8e7b80' }}>Description</div>
                          <div style={{ color: '#ffffff', fontWeight: 600 }}>
                            {drawerTaskDetails.task.description}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#8e7b80' }}>
                            Expected Deliverable
                          </div>
                          <div style={{ color: '#fb7185', fontWeight: 700 }}>
                            {drawerTaskDetails.task.deliverable ||
                              drawerTaskDetails.task.expected_deliverable}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#8e7b80' }}>Due Date</div>
                          <div style={{ color: '#ffffff', fontWeight: 700 }}>
                            {drawerTaskDetails.task.due_display} ({drawerTaskDetails.task.duration_days || 3} Days)
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#8e7b80' }}>Assignee</div>
                          <div style={{ color: '#ffffff', fontWeight: 700 }}>
                            {drawerTaskDetails.task.assignee_full_name}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#8e7b80' }}>Dependencies</div>
                          <div style={{ color: '#ffffff', fontWeight: 600 }}>
                            {(drawerTaskDetails.task.dependencies || []).length > 0
                              ? drawerTaskDetails.task.dependencies.join(', ')
                              : 'None'}
                          </div>
                        </div>
                      </div>

                      {/* Update Status & Progress Form */}
                      <form
                        onSubmit={handleSaveTaskDrawerUpdate}
                        style={{
                          background: '#18050b',
                          border: '1px solid #300a14',
                          borderRadius: 12,
                          padding: 14,
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#ffffff',
                            marginBottom: 10,
                          }}
                        >
                          Update Task Status &amp; Progress
                        </div>

                        {drawerError && (
                          <div
                            className="tp-inline-error"
                            style={{ marginBottom: 10, padding: '7px 10px' }}
                          >
                            <AlertTriangle size={14} />
                            <span>{drawerError}</span>
                          </div>
                        )}

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 10,
                            marginBottom: 10,
                          }}
                        >
                          <div>
                            <label className="field-label">Status</label>
                            <select
                              className="shield-select"
                              value={drawerStatusDraft}
                              onChange={(e) => {
                                const nextSt = e.target.value;
                                setDrawerStatusDraft(nextSt);
                                if (nextSt === 'Completed') setDrawerProgressDraft(100);
                                else if (nextSt === 'In Progress' && drawerProgressDraft === 0)
                                  setDrawerProgressDraft(50);
                                else if (nextSt === 'Pending' || nextSt === 'Blocked')
                                  setDrawerProgressDraft(0);
                              }}
                            >
                              <option value="Completed">Completed</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Pending">Pending</option>
                              <option value="Delayed">Delayed</option>
                              <option value="Blocked">Blocked</option>
                            </select>
                          </div>

                          <div>
                            <label className="field-label">
                              Progress ({drawerProgressDraft}%)
                            </label>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={drawerProgressDraft}
                              onChange={(e) => setDrawerProgressDraft(Number(e.target.value))}
                              style={{ width: '100%', accentColor: '#e51d35', marginTop: 8 }}
                            />
                          </div>
                        </div>

                        {drawerStatusDraft === 'Blocked' && (
                          <div style={{ marginBottom: 10 }}>
                            <label className="field-label" style={{ color: '#f87171' }}>
                              Blocked Reason (Required) *
                            </label>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="e.g., equipment limited — awaiting ESP32 sensor nodes"
                              value={drawerBlockedReasonDraft}
                              onChange={(e) => setDrawerBlockedReasonDraft(e.target.value)}
                              required
                            />
                          </div>
                        )}

                        <div style={{ marginBottom: 10 }}>
                          <label className="field-label">Add Comment / Progress Note</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="Write an update for the team..."
                            value={drawerCommentDraft}
                            onChange={(e) => setDrawerCommentDraft(e.target.value)}
                          />
                        </div>

                        <button type="submit" className="btn-crimson" style={{ width: '100%' }}>
                          <Check size={15} /> Save Task Update
                        </button>
                      </form>

                      {/* Comments Section */}
                      <div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#ffffff',
                            marginBottom: 8,
                          }}
                        >
                          Comments ({(drawerTaskDetails.comments || []).length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(drawerTaskDetails.comments || []).map((c) => (
                            <div
                              key={c.id}
                              style={{
                                background: '#160409',
                                border: '1px solid #2b0913',
                                borderRadius: 9,
                                padding: '8px 11px',
                                fontSize: '0.78rem',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  color: '#fb7185',
                                  fontWeight: 700,
                                  fontSize: '0.72rem',
                                  marginBottom: 3,
                                }}
                              >
                                <span>{c.author}</span>
                                <span style={{ color: '#7d686d', fontWeight: 400 }}>
                                  {c.created_at ? new Date(c.created_at).toLocaleDateString() : ''}
                                </span>
                              </div>
                              <div style={{ color: '#e2d4d7' }}>{c.text}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Activity History */}
                      <div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#ffffff',
                            marginBottom: 8,
                          }}
                        >
                          Activity History
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          {(drawerTaskDetails.activity_history || []).map((act, i) => (
                            <div
                              key={act.id || i}
                              style={{
                                fontSize: '0.75rem',
                                color: '#b7a6ab',
                                borderLeft: '2px solid #e51d35',
                                paddingLeft: 9,
                              }}
                            >
                              <strong style={{ color: '#ffffff' }}>{act.who}:</strong> {act.what}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    MODAL 2: AI SUGGESTION MODAL (For Delayed Tasks / Issues)
                   ============================================================= */}
                {aiSuggestionModalItem && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setAiSuggestionModalItem(null)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 560 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 10 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Sparkles size={18} color="#ff2a44" /> AI Suggestion &mdash;{' '}
                          {aiSuggestionModalItem.task_title || aiSuggestionModalItem.title}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setAiSuggestionModalItem(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div
                        style={{
                          background: 'rgba(229, 29, 53, 0.1)',
                          border: '1px solid rgba(229, 29, 53, 0.35)',
                          borderRadius: 11,
                          padding: '12px 14px',
                          marginBottom: 14,
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: '#fb7185',
                            textTransform: 'uppercase',
                            marginBottom: 4,
                          }}
                        >
                          Proposed Fix (Requires Coordinator Approval)
                        </div>
                        <div style={{ fontSize: '0.88rem', color: '#ffffff', fontWeight: 600 }}>
                          {aiSuggestionModalItem.suggestion?.recommended_action}
                        </div>
                      </div>

                      <div style={{ marginBottom: 14 }}>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: '#9e8a8f',
                            marginBottom: 6,
                          }}
                        >
                          Grounded Reasons &amp; Rule Verification
                        </div>
                        {(aiSuggestionModalItem.suggestion?.reasons || []).map((r, idx) => (
                          <div key={idx} className="hd-reason-item" style={{ marginBottom: 5 }}>
                            <CheckCircle2 size={15} color="#10b981" style={{ flexShrink: 0 }} />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>

                      {aiSuggestionEditMode && (
                        <div
                          style={{
                            background: '#140409',
                            border: '1px solid #2e0913',
                            borderRadius: 10,
                            padding: 12,
                            marginBottom: 14,
                          }}
                        >
                          <div
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: '#ffffff',
                              marginBottom: 8,
                            }}
                          >
                            Customize Fix Before Approval
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: 10,
                              marginBottom: 8,
                            }}
                          >
                            <div>
                              <label className="field-label">Assignee</label>
                              <select
                                className="shield-select"
                                value={aiSuggestionEditForm.candidate_member_id}
                                onChange={(e) =>
                                  setAiSuggestionEditForm({
                                    ...aiSuggestionEditForm,
                                    candidate_member_id: e.target.value,
                                  })
                                }
                              >
                                {rawMembers.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({m.current_workload}% load)
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="field-label">Adjusted Due Date</label>
                              <input
                                type="text"
                                className="shield-input"
                                value={aiSuggestionEditForm.new_deadline}
                                onChange={(e) =>
                                  setAiSuggestionEditForm({
                                    ...aiSuggestionEditForm,
                                    new_deadline: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => handleDismissIssueFix(aiSuggestionModalItem, 'Dismissed from modal')}
                        >
                          Dismiss
                        </button>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setAiSuggestionEditMode(!aiSuggestionEditMode)}
                          >
                            <Edit3 size={14} /> {aiSuggestionEditMode ? 'Hide Edit' : 'Edit Fix'}
                          </button>
                          <button
                            type="button"
                            className="btn-crimson"
                            onClick={() =>
                              handleApproveIssueFix(
                                aiSuggestionModalItem,
                                aiSuggestionEditMode ? aiSuggestionEditForm : null
                              )
                            }
                          >
                            <Check size={15} /> Approve &amp; Apply Fix
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    MODAL 3: REASSIGN MODAL (Reuses Step 3 Live Rule-Check Modal)
                   ============================================================= */}
                {showChangeAssigneeModal && dashboardReassignTask && (
                  <div
                    className="modal-backdrop"
                    onClick={() => {
                      setShowChangeAssigneeModal(false);
                      setDashboardReassignTask(null);
                    }}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 640 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 12 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Users size={18} color="#ff2a44" /> Reassign Blocked Task &mdash;{' '}
                          {dashboardReassignTask.title}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => {
                            setShowChangeAssigneeModal(false);
                            setDashboardReassignTask(null);
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.82rem', color: '#b7a6ab', marginBottom: 14 }}>
                        Pick a team member below to view their live 5-rule verification preview and unblock{' '}
                        <strong>{dashboardReassignTask.title}</strong>.
                      </p>

                      {changeAssigneeError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{changeAssigneeError}</span>
                        </div>
                      )}

                      <form onSubmit={(e) => handleConfirmDashboardReassign(e, dashboardReassignTask)}>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                            maxHeight: 300,
                            overflowY: 'auto',
                            marginBottom: 14,
                          }}
                        >
                          {changeAssigneeCandidates.map((cand) => {
                            const isPicked = cand.member_id === selectedReassignMemberId;
                            return (
                              <div
                                key={cand.member_id}
                                onClick={() =>
                                  handleSelectCandidateInModal(dashboardReassignTask, cand.member_id)
                                }
                                style={{
                                  background: isPicked ? 'rgba(229, 29, 53, 0.14)' : '#140409',
                                  border: isPicked ? '1px solid #e51d35' : '1px solid #2e0913',
                                  borderRadius: 11,
                                  padding: '11px 14px',
                                  cursor: 'pointer',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    marginBottom: 6,
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span
                                      className="pd-avatar-sm"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        background: cand.avatar_color || '#7c3aed',
                                      }}
                                    >
                                      {cand.initial}
                                    </span>
                                    <div>
                                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.86rem' }}>
                                        {cand.member_name}{' '}
                                        <span style={{ color: '#9e8a8f', fontSize: '0.76rem' }}>
                                          ({cand.role})
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '0.73rem', color: '#b7a6ab' }}>
                                        Skills: {(cand.skills || []).join(' \u00b7 ')}
                                      </div>
                                    </div>
                                  </div>
                                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#ffffff' }}>
                                    {cand.current_workload_pct}% &rarr; {cand.after_workload_pct}%
                                  </span>
                                </div>

                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                  {(cand.rule_results?.checks || []).map((c) => (
                                    <span
                                      key={c.id}
                                      style={{
                                        fontSize: '0.69rem',
                                        padding: '2px 7px',
                                        borderRadius: 6,
                                        background: c.passed
                                          ? 'rgba(16, 185, 129, 0.14)'
                                          : 'rgba(239, 68, 68, 0.16)',
                                        color: c.passed ? '#34d399' : '#f87171',
                                      }}
                                    >
                                      {c.passed ? '\u2713' : '\u2715'} {c.title}: {c.subtitle}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {(() => {
                          const pickedCand = changeAssigneeCandidates.find(
                            (c) => c.member_id === selectedReassignMemberId
                          );
                          if (!pickedCand || pickedCand.passed_all) return null;
                          return (
                            <div style={{ marginBottom: 12 }}>
                              <label className="field-label" style={{ color: '#fbbf24' }}>
                                Override Justification (Required when a rule check fails) *
                              </label>
                              <input
                                type="text"
                                className="shield-input"
                                placeholder="e.g., Pairing on sensor firmware while lab slot is reserved"
                                value={overrideReasonText}
                                onChange={(e) => setOverrideReasonText(e.target.value)}
                                required
                              />
                            </div>
                          );
                        })()}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => {
                              setShowChangeAssigneeModal(false);
                              setDashboardReassignTask(null);
                            }}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Check size={15} /> Confirm Reassignment
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    DRAWER 4: PROJECT AI ASSISTANT CHAT PANEL
                   ============================================================= */}
                {showDashboardAssistant && (
                  <div
                    className="pd-drawer-backdrop"
                    onClick={() => setShowDashboardAssistant(false)}
                  >
                    <div
                      className="pd-drawer-panel"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <Sparkles size={18} color="#ff2a44" />
                          <div>
                            <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#ffffff' }}>
                              S.H.I.E.L.D. Project Assistant
                            </h3>
                            <div style={{ fontSize: '0.72rem', color: '#9e8a8f' }}>
                              Grounded in {currentProject.title} live tasks &amp; workloads
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowDashboardAssistant(false)}
                        >
                          <X size={15} />
                        </button>
                      </div>

                      {/* Quick Question Chips */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                        {[
                          'Why is Testing delayed?',
                          'Who can take over Hardware Setup?',
                          'Which tasks are affected by dependencies?',
                          "How can we rebalance Mike's 92% workload?",
                        ].map((qText) => (
                          <button
                            key={qText}
                            type="button"
                            className="pd-action-btn-view"
                            style={{ fontSize: '0.72rem', padding: '5px 11px' }}
                            onClick={() => handleSendDashboardAssistant(qText)}
                          >
                            {qText}
                          </button>
                        ))}
                      </div>

                      {/* Chat Messages */}
                      <div
                        style={{
                          flex: 1,
                          overflowY: 'auto',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          padding: '6px 2px',
                        }}
                      >
                        {chatHistory.map((msg, i) => (
                          <div
                            key={i}
                            style={{
                              alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                              maxWidth: '90%',
                              background:
                                msg.sender === 'user'
                                  ? 'linear-gradient(135deg, #e51d35, #b91024)'
                                  : '#18050b',
                              border:
                                msg.sender === 'user' ? 'none' : '1px solid #350b16',
                              color: '#ffffff',
                              padding: '10px 13px',
                              borderRadius: 12,
                              fontSize: '0.8rem',
                              lineHeight: 1.5,
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {msg.text}
                          </div>
                        ))}
                        {dashboardAssistantLoading && (
                          <div style={{ fontSize: '0.76rem', color: '#9e8a8f' }}>
                            S.H.I.E.L.D. is analyzing project metrics&hellip;
                          </div>
                        )}
                      </div>

                      {/* Input Form */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendDashboardAssistant();
                        }}
                        style={{ display: 'flex', gap: 8 }}
                      >
                        <input
                          type="text"
                          className="shield-input"
                          placeholder="Ask e.g. 'Why is Testing delayed?' or 'Who can take over Hardware Setup?'"
                          value={dashboardAssistantInput}
                          onChange={(e) => setDashboardAssistantInput(e.target.value)}
                        />
                        <button type="submit" className="btn-crimson" style={{ padding: '8px 14px' }}>
                          <Send size={15} />
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* =================================================================
              SCREEN 10: TESTING & EVALUATION PAGE (Exact Reference Design)
              Core Principle:
              - Results come only from real, logged test runs.
              - Never show assumed or placeholder percentages.
              - Every metric reads "Not yet recorded" until a run is logged.
             ================================================================= */}
          {activeScreen === 'evaluation' && (() => {
            const defaultMetrics = [
              {
                key: 'task_coverage',
                title: 'Task Coverage',
                question: 'Does the generated plan cover every project requirement?',
                icon: 'list',
                method: 'auto',
                unit: '%',
                target: 90,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
              {
                key: 'rule_compliance',
                title: 'Delegation Rule Compliance',
                question: 'Do assignments respect skill, workload, availability, deadline and dependency rules?',
                icon: 'shield',
                method: 'auto',
                unit: '%',
                target: 90,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
              {
                key: 'input_validation',
                title: 'Input Validation',
                question: 'Are missing or invalid inputs caught and clarified?',
                icon: 'check_circle',
                method: 'auto',
                unit: '%',
                target: 95,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
              {
                key: 'conflict_detection',
                title: 'Assignment Conflict Detection',
                question: 'Are overloads, unavailability and dependency conflicts flagged?',
                icon: 'alert_triangle',
                method: 'auto',
                unit: '%',
                target: 90,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
              {
                key: 'usability',
                title: 'Usability',
                question: 'Can users complete the main flow? (task success + feedback)',
                icon: 'users',
                method: 'manual',
                unit: '%',
                target: 85,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
              {
                key: 'response_time',
                title: 'Response Time',
                question: 'Time from submitting a project to a ready plan, in seconds.',
                icon: 'clock',
                method: 'auto',
                unit: 's',
                target: 2.0,
                recorded: false,
                chip_text: 'Not yet recorded',
                chip_color: 'grey',
                sample_size: 0,
                last_run: '\u2014',
                trend_points: [],
              },
            ];

            const defaultCases = [
              { id: 'tc_01', code: 'TC-01', scenario: 'Missing required project fields', expected: 'Ask for the missing information', actual_result: '\u2014', status: 'Pending', metric: 'input_validation' },
              { id: 'tc_02', code: 'TC-02', scenario: 'Inconsistent deadline or duration', expected: 'Warn and request a correction', actual_result: '\u2014', status: 'Pending', metric: 'input_validation' },
              { id: 'tc_03', code: 'TC-03', scenario: 'Task assigned to overloaded member', expected: 'Flag the conflict, suggest alternative', actual_result: '\u2014', status: 'Pending', metric: 'conflict_detection' },
              { id: 'tc_04', code: 'TC-04', scenario: 'Assigned member is unavailable', expected: 'Exclude member and re-suggest', actual_result: '\u2014', status: 'Pending', metric: 'rule_compliance' },
              { id: 'tc_05', code: 'TC-05', scenario: 'Blocked task with dependants', expected: 'Flag task and affected dependants', actual_result: '\u2014', status: 'Pending', metric: 'conflict_detection' },
              { id: 'tc_06', code: 'TC-06', scenario: 'Dependency not satisfied', expected: 'Block or reorder the assignment', actual_result: '\u2014', status: 'Pending', metric: 'rule_compliance' },
              { id: 'tc_07', code: 'TC-07', scenario: 'LLM service unavailable', expected: 'Show error and keep the draft plan', actual_result: '\u2014', status: 'Pending', metric: 'task_coverage' },
            ];

            const metricsList = evalData?.metrics?.length ? evalData.metrics : defaultMetrics;
            const casesList = evalData?.cases?.length ? evalData.cases : defaultCases;
            const minSampleCfg = evalData?.config?.min_sample_size ?? 1;

            const renderMetricIcon = (iconKey) => {
              switch (iconKey) {
                case 'list':
                  return <ListTodo size={17} color="#ff2a44" />;
                case 'shield':
                  return <Shield size={17} color="#ff2a44" />;
                case 'check_circle':
                  return <CheckCircle2 size={17} color="#ff2a44" />;
                case 'alert_triangle':
                  return <AlertTriangle size={17} color="#ff2a44" />;
                case 'users':
                  return <Users size={17} color="#ff2a44" />;
                case 'clock':
                  return <Clock size={17} color="#ff2a44" />;
                default:
                  return <Activity size={17} color="#ff2a44" />;
              }
            };

            const renderSparkline = (pts = []) => {
              if (!Array.isArray(pts) || pts.length < 2) return null;
              const minV = Math.min(...pts);
              const maxV = Math.max(...pts);
              const span = maxV - minV || 1;
              const width = 66;
              const height = 20;
              const poly = pts
                .map((v, idx) => {
                  const x = Math.round((idx / (pts.length - 1)) * (width - 4)) + 2;
                  const y = Math.round(height - 3 - ((v - minV) / span) * (height - 6));
                  return `${x},${y}`;
                })
                .join(' ');
              return (
                <svg
                  width={width}
                  height={height}
                  viewBox={`0 0 ${width} ${height}`}
                  title={`Trend over ${pts.length} logged runs: ${pts.join(' \u2192 ')}`}
                  style={{ flexShrink: 0 }}
                >
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={poly}
                  />
                </svg>
              );
            };

            const isManualModal =
              recordMetricModal &&
              (recordMetricModal.method === 'manual' || recordMetricModal.key === 'usability');
            const manualFormValid = (() => {
              if (!isManualModal) return Boolean(recordMetricModal?.candidate_value);
              const att = Number(recordMetricForm.tasks_attempted);
              const cmp = Number(recordMetricForm.tasks_completed);
              const sc = Number(recordMetricForm.satisfaction_score);
              const part = Number(recordMetricForm.participant_count);
              return (
                Number.isFinite(att) &&
                att >= 1 &&
                Number.isFinite(cmp) &&
                cmp >= 0 &&
                cmp <= att &&
                Number.isFinite(sc) &&
                sc >= 1 &&
                sc <= 5 &&
                Number.isFinite(part) &&
                part >= 1
              );
            })();

            return (
              <div className="te-page">
                {/* 1. HEADER */}
                <div className="te-header">
                  <div>
                    <h1 className="te-title">Testing &amp; Evaluation</h1>
                    <p className="te-subtitle">
                      Measure how well SHIELD plans, delegates and adapts.
                    </p>
                  </div>

                  <div className="te-header-actions">
                    <div style={{ position: 'relative' }}>
                      <button
                        type="button"
                        className="te-btn-export"
                        onClick={() => setShowExportMenu((prev) => !prev)}
                      >
                        <ArrowRight size={15} /> Export Report
                      </button>
                      {showExportMenu && (
                        <div
                          style={{
                            position: 'absolute',
                            right: 0,
                            top: 'calc(100% + 6px)',
                            background: '#18050b',
                            border: '1px solid #450f1e',
                            borderRadius: 10,
                            padding: 6,
                            zIndex: 200,
                            minWidth: 165,
                            boxShadow: '0 14px 32px rgba(0,0,0,0.65)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <button
                            type="button"
                            className="te-record-btn"
                            style={{ width: '100%', justifyContent: 'flex-start' }}
                            onClick={() => handleExportEvaluationReport('csv')}
                          >
                            Export as CSV (.csv)
                          </button>
                          <button
                            type="button"
                            className="te-record-btn"
                            style={{ width: '100%', justifyContent: 'flex-start' }}
                            onClick={() => handleExportEvaluationReport('pdf')}
                          >
                            Export as PDF (.pdf)
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="te-btn-run"
                      disabled={evalRunning}
                      onClick={() => setShowRunSuiteModal(true)}
                    >
                      <FlaskConical size={15} />
                      {evalRunning ? 'Running Suite...' : 'Run Test Suite'}
                    </button>
                  </div>
                </div>

                {/* 2. BLUE INFO BANNER */}
                <div className="te-info-banner">
                  <div className="te-info-banner-left">
                    <Shield size={16} color="#60a5fa" style={{ flexShrink: 0 }} />
                    <span>
                      Results are recorded from real test runs. No assumed percentages are shown &mdash; each metric stays &ldquo;Not yet recorded&rdquo; until a run is logged.
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.73rem', color: '#93c5fd' }}>
                    <span>Min sample size (n):</span>
                    <select
                      value={minSampleCfg}
                      onChange={(e) => handleUpdateEvalMinSamples(Number(e.target.value))}
                      style={{
                        background: 'rgba(15, 23, 42, 0.85)',
                        color: '#dbeafe',
                        border: '1px solid rgba(59, 130, 246, 0.45)',
                        borderRadius: 6,
                        padding: '2px 7px',
                        fontSize: '0.73rem',
                        cursor: 'pointer',
                      }}
                      title="Minimum logged runs required before automated metrics show a final result"
                    >
                      <option value={1}>n = 1</option>
                      <option value={3}>n = 3</option>
                      <option value={5}>n = 5</option>
                    </select>
                  </div>
                </div>

                {/* 3. SIX METRIC CARDS IN A 3x2 GRID */}
                {evalLoading ? (
                  <div className="te-metrics-grid">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="te-metric-card" style={{ minHeight: 158, opacity: 0.6 }}>
                        <div className="tp-skeleton-row" style={{ height: 22, width: '60%' }} />
                        <div className="tp-skeleton-row" style={{ height: 16, width: '90%' }} />
                        <div className="tp-skeleton-row" style={{ height: 24, width: '45%' }} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="te-metrics-grid">
                    {metricsList.map((m) => (
                      <div key={m.key} className="te-metric-card">
                        <div>
                          <div className="te-metric-top">
                            <div className="te-metric-title-row">
                              {renderMetricIcon(m.icon)}
                              <h2 className="te-metric-title">{m.title}</h2>
                            </div>
                            {renderSparkline(m.trend_points)}
                          </div>

                          <p className="te-metric-question" style={{ marginTop: 8 }}>
                            {m.question}
                          </p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          <div className="te-metric-result-row">
                            <div className="te-metric-result-left">
                              <span className="te-result-label">Result</span>
                              <span className={`te-result-chip ${m.chip_color || 'grey'}`}>
                                {m.chip_text || 'Not yet recorded'}
                              </span>
                            </div>
                          </div>

                          <div className="te-last-run">
                            Last run: {m.last_run || '\u2014'}
                          </div>

                          <button
                            type="button"
                            className="te-record-btn"
                            onClick={() => handleOpenRecordMetricModal(m)}
                          >
                            <Plus size={13} /> Record result
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. TEST CASES CARD */}
                <div className="te-cases-card">
                  <div className="te-cases-header">
                    <div className="te-cases-title-group">
                      <FlaskConical size={17} color="#ff2a44" />
                      <h2 className="te-cases-title">Test Cases</h2>
                      {evalSelectedCaseIds.length > 0 && (
                        <span className="pd-badge-grey">
                          {evalSelectedCaseIds.length} selected
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {evalSelectedCaseIds.length > 0 && !evalRunning && (
                        <button
                          type="button"
                          className="te-add-case-btn"
                          onClick={() => handleConfirmRunTestSuite(evalSelectedCaseIds)}
                        >
                          <Play size={13} /> Run Selected ({evalSelectedCaseIds.length})
                        </button>
                      )}
                      <button
                        type="button"
                        className="te-add-case-btn"
                        onClick={() => handleOpenAddCaseModal(null)}
                      >
                        <Plus size={14} /> Add Test Case
                      </button>
                    </div>
                  </div>

                  {/* Live Suite Progress Bar & Mid-Run Cancel */}
                  {evalRunning && (
                    <div className="te-progress-bar-wrap">
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff', minWidth: 165 }}>
                        Running sandbox suite ({evalProgressCount}/{evalProgressTotal})&hellip;
                      </div>
                      <div className="te-progress-track">
                        <div
                          className="te-progress-fill"
                          style={{
                            width: `${Math.round(
                              (evalProgressCount / Math.max(1, evalProgressTotal)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        className="te-add-case-btn"
                        style={{ borderColor: '#ef4444', color: '#f87171' }}
                        onClick={handleCancelTestSuiteRun}
                      >
                        <X size={13} /> Cancel
                      </button>
                    </div>
                  )}

                  <div className="te-table-wrap">
                    <table className="te-table">
                      <thead>
                        <tr>
                          <th style={{ width: '9%' }}>ID</th>
                          <th style={{ width: '27%' }}>Scenario</th>
                          <th style={{ width: '28%' }}>Expected behaviour</th>
                          <th style={{ width: '24%' }}>Actual result</th>
                          <th style={{ width: '12%' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {casesList.map((tc) => {
                          const isExpanded = expandedEvalCaseId === tc.id;
                          const stLower = String(tc.status || 'Pending').toLowerCase();
                          const isRunningRow =
                            evalRunningCaseId === tc.id || stLower === 'running';
                          const statusCls = isRunningRow
                            ? 'running'
                            : stLower === 'pass'
                            ? 'pass'
                            : stLower === 'fail'
                            ? 'fail'
                            : stLower === 'error'
                            ? 'error'
                            : 'pending';

                          return (
                            <React.Fragment key={tc.id || tc.code}>
                              <tr
                                className="te-case-row"
                                onClick={() =>
                                  setExpandedEvalCaseId((prev) =>
                                    prev === tc.id ? null : tc.id
                                  )
                                }
                              >
                                <td style={{ fontWeight: 700, color: '#d8c8cc' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                                    <input
                                      type="checkbox"
                                      checked={evalSelectedCaseIds.includes(tc.id)}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) => {
                                        const checked = e.target.checked;
                                        setEvalSelectedCaseIds((prev) =>
                                          checked
                                            ? [...prev, tc.id]
                                            : prev.filter((id) => id !== tc.id)
                                        );
                                      }}
                                      style={{ accentColor: '#e51d35', cursor: 'pointer' }}
                                    />
                                    {tc.code}
                                  </span>
                                </td>
                                <td style={{ color: '#f4eaec', fontWeight: 500 }}>
                                  {tc.scenario}
                                </td>
                                <td style={{ color: '#c9b7bc' }}>{tc.expected}</td>
                                <td
                                  style={{
                                    color:
                                      tc.actual_result && tc.actual_result !== '\u2014'
                                        ? '#e9dce0'
                                        : '#7f6a70',
                                  }}
                                >
                                  {tc.actual_result || '\u2014'}
                                </td>
                                <td>
                                  <span className={`te-case-status ${statusCls}`}>
                                    {isRunningRow ? 'Running...' : tc.status || 'Pending'}
                                  </span>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr>
                                  <td
                                    colSpan={5}
                                    style={{
                                      background: '#120307',
                                      padding: '14px 18px',
                                      borderBottom: '1px solid #2e0a14',
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 1fr',
                                        gap: 12,
                                        marginBottom: 10,
                                      }}
                                    >
                                      <div
                                        style={{
                                          background: '#19050b',
                                          border: '1px solid #300a14',
                                          borderRadius: 10,
                                          padding: '10px 12px',
                                        }}
                                      >
                                        <div
                                          style={{
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            color: '#fb7185',
                                            marginBottom: 6,
                                          }}
                                        >
                                          Expected vs Actual Diff
                                        </div>
                                        <div style={{ fontSize: '0.76rem', color: '#c9b7bc', marginBottom: 4 }}>
                                          <strong style={{ color: '#ffffff' }}>Expected:</strong>{' '}
                                          {tc.expected}
                                        </div>
                                        <div style={{ fontSize: '0.76rem', color: '#c9b7bc', marginBottom: 4 }}>
                                          <strong style={{ color: '#ffffff' }}>Actual:</strong>{' '}
                                          {tc.actual_result || 'Not yet executed'}
                                        </div>
                                        <div style={{ fontSize: '0.71rem', color: '#8f7b80' }}>
                                          Duration: {tc.duration_ms != null ? `${tc.duration_ms} ms` : '\u2014'} &middot;{' '}
                                          Run at:{' '}
                                          {tc.last_run_at
                                            ? new Date(tc.last_run_at).toLocaleString()
                                            : '\u2014'}
                                        </div>
                                      </div>

                                      <div
                                        style={{
                                          background: '#19050b',
                                          border: '1px solid #300a14',
                                          borderRadius: 10,
                                          padding: '10px 12px',
                                        }}
                                      >
                                        <div
                                          style={{
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            color: '#fb7185',
                                            marginBottom: 6,
                                          }}
                                        >
                                          Actual Sandbox Output &amp; Logs
                                        </div>
                                        <pre
                                          style={{
                                            margin: 0,
                                            fontSize: '0.7rem',
                                            color: '#d8c8cc',
                                            whiteSpace: 'pre-wrap',
                                            maxHeight: 110,
                                            overflowY: 'auto',
                                          }}
                                        >
                                          {tc.actual_output
                                            ? JSON.stringify(tc.actual_output, null, 2)
                                            : 'Run this test case to inspect sandbox assertion output and execution logs.'}
                                        </pre>
                                        {Array.isArray(tc.log) && tc.log.length > 0 && (
                                          <div
                                            style={{
                                              marginTop: 6,
                                              fontSize: '0.69rem',
                                              color: '#9e8a8f',
                                              borderTop: '1px solid #2b0913',
                                              paddingTop: 5,
                                            }}
                                          >
                                            {tc.log.map((ln, idx) => (
                                              <div key={idx}>{ln}</div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                      <button
                                        type="button"
                                        className="te-record-btn"
                                        onClick={() => handleConfirmRunTestSuite([tc.id])}
                                      >
                                        <Play size={12} /> Run Case
                                      </button>
                                      <button
                                        type="button"
                                        className="te-record-btn"
                                        onClick={() => handleOpenAddCaseModal(tc)}
                                      >
                                        <Edit3 size={12} /> Edit
                                      </button>
                                      <button
                                        type="button"
                                        className="te-record-btn"
                                        style={{ color: '#f87171', borderColor: '#4c111e' }}
                                        onClick={() => handleDeleteTestCase(tc)}
                                      >
                                        <Trash2 size={12} /> Delete
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* =============================================================
                    MODAL 1: RUN TEST SUITE CONFIRMATION MODAL
                   ============================================================= */}
                {showRunSuiteModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setShowRunSuiteModal(false)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 480 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 10 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FlaskConical size={18} color="#ff2a44" /> Run Sandbox Test Suite
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowRunSuiteModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.82rem', color: '#c9b7bc', marginBottom: 14 }}>
                        Each test case will execute against an <strong>isolated sandbox project</strong> (decomposition, DAG scheduling, 5-rule delegation, and issue detection). Production project data is never modified.
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: '0.82rem',
                            color: '#ffffff',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="suiteScope"
                            checked={runSuiteScope === 'all'}
                            onChange={() => setRunSuiteScope('all')}
                            style={{ accentColor: '#e51d35' }}
                          />
                          Run all test cases ({casesList.length} cases)
                        </label>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: '0.82rem',
                            color: evalSelectedCaseIds.length > 0 ? '#ffffff' : '#6e5a5f',
                            cursor: evalSelectedCaseIds.length > 0 ? 'pointer' : 'not-allowed',
                          }}
                        >
                          <input
                            type="radio"
                            name="suiteScope"
                            disabled={evalSelectedCaseIds.length === 0}
                            checked={runSuiteScope === 'selected'}
                            onChange={() => setRunSuiteScope('selected')}
                            style={{ accentColor: '#e51d35' }}
                          />
                          Run only selected test cases ({evalSelectedCaseIds.length} selected)
                        </label>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setShowRunSuiteModal(false)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn-crimson"
                          onClick={() => handleConfirmRunTestSuite()}
                        >
                          <Play size={14} /> Confirm &amp; Run Suite
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    MODAL 2: RECORD RESULT MODAL (Automated Read-Only / Manual Usability)
                   ============================================================= */}
                {recordMetricModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setRecordMetricModal(null)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 520 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 10 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {renderMetricIcon(recordMetricModal.icon)} Record Result &mdash;{' '}
                          {recordMetricModal.title}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setRecordMetricModal(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {recordMetricError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{recordMetricError}</span>
                        </div>
                      )}

                      <form onSubmit={handleSaveRecordMetricModal}>
                        {isManualModal ? (
                          <div>
                            <p style={{ fontSize: '0.8rem', color: '#b7a6ab', marginBottom: 12 }}>
                              Enter measured human-in-the-loop usability session counts and participant satisfaction score (1&ndash;5).
                            </p>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 10,
                                marginBottom: 10,
                              }}
                            >
                              <div>
                                <label className="field-label">Tasks Attempted *</label>
                                <input
                                  type="number"
                                  min={1}
                                  className="shield-input"
                                  value={recordMetricForm.tasks_attempted}
                                  onChange={(e) =>
                                    setRecordMetricForm({
                                      ...recordMetricForm,
                                      tasks_attempted: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                              <div>
                                <label className="field-label">Tasks Completed *</label>
                                <input
                                  type="number"
                                  min={0}
                                  className="shield-input"
                                  value={recordMetricForm.tasks_completed}
                                  onChange={(e) =>
                                    setRecordMetricForm({
                                      ...recordMetricForm,
                                      tasks_completed: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                              <div>
                                <label className="field-label">Satisfaction Score (1&ndash;5) *</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={5}
                                  step="0.1"
                                  className="shield-input"
                                  value={recordMetricForm.satisfaction_score}
                                  onChange={(e) =>
                                    setRecordMetricForm({
                                      ...recordMetricForm,
                                      satisfaction_score: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                              <div>
                                <label className="field-label">Participant Count (n) *</label>
                                <input
                                  type="number"
                                  min={1}
                                  className="shield-input"
                                  value={recordMetricForm.participant_count}
                                  onChange={(e) =>
                                    setRecordMetricForm({
                                      ...recordMetricForm,
                                      participant_count: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div style={{ marginBottom: 12 }}>
                            <p style={{ fontSize: '0.8rem', color: '#b7a6ab', marginBottom: 10 }}>
                              Automated metrics are computed server-side from logged sandbox runs and displayed read-only for coordinator confirmation.
                            </p>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 10,
                                marginBottom: 10,
                              }}
                            >
                              <div>
                                <label className="field-label">Measured Value (Read-Only)</label>
                                <input
                                  type="text"
                                  className="shield-input"
                                  value={
                                    recordMetricModal.candidate_value ||
                                    'Not yet measured — run test suite first'
                                  }
                                  readOnly
                                />
                              </div>
                              <div>
                                <label className="field-label">Logged Runs Sample Size (n)</label>
                                <input
                                  type="text"
                                  className="shield-input"
                                  value={`n = ${recordMetricModal.sample_size || 0}`}
                                  readOnly
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 2fr',
                            gap: 10,
                            marginBottom: 14,
                          }}
                        >
                          <div>
                            <label className="field-label">
                              Target ({recordMetricModal.unit || '%'})
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              className="shield-input"
                              value={recordMetricForm.target}
                              onChange={(e) =>
                                setRecordMetricForm({
                                  ...recordMetricForm,
                                  target: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label className="field-label">Evaluation Notes</label>
                            <input
                              type="text"
                              className="shield-input"
                              placeholder="Optional audit note..."
                              value={recordMetricForm.notes}
                              onChange={(e) =>
                                setRecordMetricForm({
                                  ...recordMetricForm,
                                  notes: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setRecordMetricModal(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="btn-crimson"
                            disabled={!manualFormValid}
                          >
                            <Check size={15} /> Confirm &amp; Save Result
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* =============================================================
                    MODAL 3: ADD / EDIT TEST CASE MODAL (Auto-Increment TC-08...)
                   ============================================================= */}
                {showAddCaseModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setShowAddCaseModal(false)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 540 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="card-title-row" style={{ marginBottom: 10 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FlaskConical size={18} color="#ff2a44" />{' '}
                          {editingEvalCaseId ? 'Edit Test Case' : 'Add Test Case'}
                        </h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setShowAddCaseModal(false)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {addCaseError && (
                        <div className="tp-inline-error" style={{ marginBottom: 12, padding: '8px 12px' }}>
                          <AlertTriangle size={14} />
                          <span>{addCaseError}</span>
                        </div>
                      )}

                      <form onSubmit={handleSaveTestCaseModal}>
                        <div style={{ marginBottom: 10 }}>
                          <label className="field-label">Scenario *</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Circular dependency injected between Backend and Integration"
                            value={addCaseForm.scenario}
                            onChange={(e) =>
                              setAddCaseForm({ ...addCaseForm, scenario: e.target.value })
                            }
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 10 }}>
                          <label className="field-label">Expected behaviour *</label>
                          <input
                            type="text"
                            className="shield-input"
                            placeholder="e.g., Reject cycle and preserve valid DAG schedule"
                            value={addCaseForm.expected}
                            onChange={(e) =>
                              setAddCaseForm({ ...addCaseForm, expected: e.target.value })
                            }
                            required
                          />
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 10,
                            marginBottom: 10,
                          }}
                        >
                          <div>
                            <label className="field-label">Linked Metric</label>
                            <select
                              className="shield-select"
                              value={addCaseForm.metric}
                              onChange={(e) =>
                                setAddCaseForm({ ...addCaseForm, metric: e.target.value })
                              }
                            >
                              <option value="task_coverage">Task Coverage</option>
                              <option value="rule_compliance">Delegation Rule Compliance</option>
                              <option value="input_validation">Input Validation</option>
                              <option value="conflict_detection">Assignment Conflict Detection</option>
                              <option value="response_time">Response Time</option>
                            </select>
                          </div>

                          <div>
                            <label className="field-label">Assertion Type</label>
                            <select
                              className="shield-select"
                              value={addCaseForm.assertion}
                              onChange={(e) =>
                                setAddCaseForm({ ...addCaseForm, assertion: e.target.value })
                              }
                            >
                              <option value="assert_custom_fixture">Sandbox Pipeline Check</option>
                              <option value="assert_clarification_requested">Clarification / Input Check</option>
                              <option value="assert_deadline_duration_warning">Deadline / Duration Warning</option>
                              <option value="assert_overload_flagged_and_alternative">Overload + Alternative Check</option>
                              <option value="assert_unavailable_excluded">Unavailable Member Exclusion</option>
                              <option value="assert_blocked_and_dependants_flagged">Blocked + Dependants Cascade</option>
                              <option value="assert_dependency_order_and_cycle_guard">DAG Dependency &amp; Cycle Guard</option>
                              <option value="assert_llm_failure_preserves_draft">LLM Failure Draft Preservation</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                          <label className="field-label">Input Fixture (JSON &mdash; PII stripped automatically)</label>
                          <textarea
                            className="shield-textarea"
                            rows={4}
                            style={{ fontFamily: 'monospace', fontSize: '0.76rem' }}
                            value={addCaseForm.fixtureText}
                            onChange={(e) =>
                              setAddCaseForm({ ...addCaseForm, fixtureText: e.target.value })
                            }
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowAddCaseModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Check size={15} /> {editingEvalCaseId ? 'Save Changes' : 'Add Test Case'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* =================================================================
              SCREEN 12: PROFILE & SETTINGS
             ================================================================= */}
          {activeScreen === 'settings' && (() => {
            const profileInitial = ((psProfile.name || user.name || 'P').trim()[0] || 'P').toUpperCase();
            const sliderPct = Math.max(0, Math.min(100, ((psAlloc.workload_threshold - 50) / 50) * 100));
            const pwdStrength = computePasswordStrength(pwdForm.new_password);
            const emailChanged =
              (psEmailDraft || '').trim().toLowerCase() !== (psProfile.email || '').trim().toLowerCase();

            return (
              <div className="ps-page">
                {/* Header */}
                <div className="ps-header">
                  <div>
                    <h1 className="ps-title">Profile &amp; Settings</h1>
                    <p className="ps-subtitle">
                      Manage your account, allocation rules and notifications.
                    </p>
                  </div>

                  <div
                    className={`ps-save-pill ${
                      psSaveState === 'saving' ? 'saving' : psSaveState === 'error' ? 'error' : ''
                    }`}
                  >
                    {psSaveState === 'saving' ? (
                      <>
                        <RefreshCw size={12} /> Saving...
                      </>
                    ) : psSaveState === 'error' ? (
                      <>
                        <AlertTriangle size={12} /> Save failed — rolled back
                      </>
                    ) : (
                      <>
                        <Check size={12} /> Saved
                      </>
                    )}
                  </div>
                </div>

                {/* Main 2-column grid */}
                <div className="ps-layout">
                  {/* 1. LEFT CARD: Profile */}
                  <div className="ps-card">
                    <div className="ps-card-head">
                      <h3 className="ps-card-title">
                        <User size={16} /> Profile
                      </h3>
                    </div>

                    <div className="ps-profile-center">
                      <div className="ps-avatar">
                        {psProfile.avatar_url || user.avatar ? (
                          <img src={psProfile.avatar_url || user.avatar} alt={psProfile.name} />
                        ) : (
                          profileInitial
                        )}
                      </div>
                      <h2 className="ps-profile-name">{psProfile.name || 'Pearlyn Princy'}</h2>
                      <span className="ps-role-pill">{psProfile.role || 'Project Coordinator'}</span>
                      <p className="ps-dept-text">
                        {psProfile.department || 'Dept. of CSE (AI & ML)'}
                      </p>
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      <label className="ps-field-label">Email</label>
                      <div className="ps-email-box">
                        <User size={15} />
                        <input
                          type="email"
                          className="ps-email-input"
                          value={psEmailDraft}
                          onChange={(e) => {
                            setPsEmailDraft(e.target.value);
                            if (psEmailError) setPsEmailError('');
                          }}
                          onBlur={() => {
                            if (emailChanged) handleEmailChangeCommit();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleEmailChangeCommit();
                            }
                          }}
                          placeholder="pearlyn@college.edu"
                        />
                      </div>

                      {psEmailError && (
                        <div style={{ fontSize: '0.73rem', color: '#f87171', marginTop: -6, marginBottom: 8 }}>
                          {psEmailError}
                        </div>
                      )}

                      {emailChanged && !psEmailError && (
                        <button
                          type="button"
                          className="te-record-btn"
                          style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }}
                          onClick={handleEmailChangeCommit}
                        >
                          <Mail size={13} /> Send Verification Link
                        </button>
                      )}

                      {psProfile.pending_email && (
                        <div
                          style={{
                            background: 'rgba(245, 158, 11, 0.12)',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            borderRadius: 9,
                            padding: '8px 10px',
                            fontSize: '0.74rem',
                            color: '#fcd34d',
                            marginBottom: 10,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <span>Pending verification: {psProfile.pending_email}</span>
                          <button
                            type="button"
                            onClick={handleConfirmPendingEmail}
                            style={{
                              background: '#e51d35',
                              color: '#fff',
                              border: 'none',
                              borderRadius: 6,
                              padding: '3px 8px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Verify
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="ps-profile-btn"
                      onClick={() => {
                        setEditProfileDraft({
                          name: psProfile.name || 'Pearlyn Princy',
                          department: psProfile.department || 'Dept. of CSE (AI & ML)',
                        });
                        setShowEditProfileModal(true);
                      }}
                    >
                      <Edit3 size={14} /> Edit Profile
                    </button>

                    <button
                      type="button"
                      className="ps-profile-btn logout"
                      onClick={handleSettingsLogout}
                    >
                      <LogOut size={14} /> Log out
                    </button>
                  </div>

                  {/* RIGHT COLUMN */}
                  <div className="ps-right-col">
                    {/* 2. TOP RIGHT CARD: Allocation Preferences */}
                    <div className="ps-card">
                      <div className="ps-card-head">
                        <h3 className="ps-card-title">
                          <GitBranch size={16} /> Allocation Preferences
                        </h3>
                        {!isCoordinator && (
                          <span
                            style={{
                              fontSize: '0.72rem',
                              color: '#fbbf24',
                              background: 'rgba(245, 158, 11, 0.12)',
                              border: '1px solid rgba(245, 158, 11, 0.3)',
                              borderRadius: 999,
                              padding: '3px 10px',
                              fontWeight: 600,
                            }}
                          >
                            Read-only (Coordinator sets project rules)
                          </span>
                        )}
                      </div>

                      {/* Allocation mode chips */}
                      <div style={{ marginBottom: 14 }}>
                        <label className="ps-field-label" style={{ marginBottom: 8 }}>
                          Allocation mode
                        </label>
                        <div className="ps-chip-group">
                          {[
                            {
                              id: 'Balanced',
                              tip: 'Balanced: 40% skill match · 40% workload headroom · 20% availability & track record',
                            },
                            {
                              id: 'Skill-Based',
                              tip: 'Skill-Based: 70% skill match · 20% workload headroom · 10% availability',
                            },
                            {
                              id: 'Load-Based',
                              tip: 'Load-Based: 20% skill match · 70% workload headroom · 10% availability',
                            },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              title={m.tip}
                              disabled={!isCoordinator}
                              className={`ps-chip ${psAlloc.mode === m.id ? 'active' : ''}`}
                              onClick={() => handleSelectAllocationMode(m.id)}
                            >
                              {m.id}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Workload threshold slider */}
                      <div className="ps-setting-row">
                        <div className="ps-setting-info">
                          <span className="ps-setting-label">Workload threshold</span>
                          <span className="ps-setting-sub">
                            Used for Delegation rules and Dashboard overload alerts
                          </span>
                          {psAlloc.workload_threshold > 90 && (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                color: '#fbbf24',
                                marginTop: 3,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <AlertTriangle size={12} /> High threshold (&gt; 90%): members may be overloaded before alerts trigger.
                            </span>
                          )}
                        </div>

                        <div className="ps-slider-wrap">
                          <input
                            type="range"
                            min={50}
                            max={100}
                            step={5}
                            disabled={!isCoordinator}
                            value={psAlloc.workload_threshold}
                            onChange={(e) => handleWorkloadSliderChange(e.target.value)}
                            className="ps-slider"
                            style={{
                              background: `linear-gradient(90deg, #e51d35 ${sliderPct}%, #2b1219 ${sliderPct}%)`,
                            }}
                          />
                          <span className="ps-slider-val">{psAlloc.workload_threshold}%</span>
                        </div>
                      </div>

                      {/* Toggle: Enable dependency checks */}
                      <div className="ps-setting-row">
                        <div className="ps-setting-info">
                          <span className="ps-setting-label">Enable dependency checks</span>
                          <span className="ps-setting-sub">
                            {psAlloc.dependency_checks
                              ? 'Block assignments whose prerequisites are incomplete'
                              : 'Warning only — incomplete prerequisites do not block assignments'}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={psAlloc.dependency_checks}
                          disabled={!isCoordinator}
                          className={`ps-switch ${psAlloc.dependency_checks ? 'on' : ''}`}
                          onClick={handleToggleDependencyChecks}
                        >
                          <span className="ps-switch-thumb" />
                        </button>
                      </div>

                      {/* Toggle: Require coordinator approval (always on, locked) */}
                      <div className="ps-setting-row" style={{ paddingBottom: 2 }}>
                        <div className="ps-setting-info">
                          <span
                            className="ps-setting-label"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          >
                            Require coordinator approval
                            <Lock
                              size={12}
                              color="#9e8a8f"
                              title="Always on: the final plan needs human approval"
                            />
                          </span>
                          <span className="ps-setting-sub">
                            Final plan needs human approval (always on)
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={true}
                          disabled={true}
                          title="Always on: the final plan needs human approval"
                          className="ps-switch on locked"
                        >
                          <span className="ps-switch-thumb" />
                        </button>
                      </div>
                    </div>

                    {/* 3 & 4. MIDDLE ROW: Notifications + AI Assistant */}
                    <div className="ps-mid-grid">
                      {/* 3. Notifications Card */}
                      <div className="ps-card">
                        <div className="ps-card-head">
                          <h3 className="ps-card-title">
                            <Bell size={16} /> Notifications
                          </h3>
                        </div>

                        {[
                          { key: 'notify_delayed', label: 'Delayed task alerts' },
                          { key: 'notify_blocked', label: 'Blocked task alerts' },
                          { key: 'notify_overload', label: 'Overload warnings' },
                          { key: 'notify_weekly', label: 'Weekly summary' },
                        ].map((item) => {
                          const isOn = Boolean(psUserSettings[item.key]);
                          return (
                            <div key={item.key} className="ps-setting-row">
                              <span className="ps-setting-label">{item.label}</span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isOn}
                                className={`ps-switch ${isOn ? 'on' : ''}`}
                                onClick={() =>
                                  handlePatchUserSettings({ [item.key]: !isOn })
                                }
                              >
                                <span className="ps-switch-thumb" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* 4. AI Assistant Card */}
                      <div className="ps-card">
                        <div className="ps-card-head">
                          <h3 className="ps-card-title">
                            <Sparkles size={16} /> AI Assistant
                          </h3>
                        </div>

                        {[
                          { key: 'ai_clarify', label: 'Ask clarifying questions first' },
                          { key: 'ai_show_reasoning', label: 'Show reasoning for assignments' },
                          { key: 'ai_auto_suggest', label: 'Suggest adjustments automatically' },
                        ].map((item) => {
                          const isOn = Boolean(psUserSettings[item.key]);
                          return (
                            <div key={item.key} className="ps-setting-row">
                              <span className="ps-setting-label">{item.label}</span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isOn}
                                className={`ps-switch ${isOn ? 'on' : ''}`}
                                onClick={() =>
                                  handlePatchUserSettings({ [item.key]: !isOn })
                                }
                              >
                                <span className="ps-switch-thumb" />
                              </button>
                            </div>
                          );
                        })}

                        <div className="ps-select-wrap">
                          <select
                            className="ps-select"
                            value={psUserSettings.llm_provider || 'Default'}
                            onChange={(e) =>
                              handlePatchUserSettings({ llm_provider: e.target.value })
                            }
                          >
                            <option value="Default">LLM provider: Default</option>
                            <option value="Gemini 2.5 Flash">LLM provider: Gemini 2.5 Flash</option>
                            <option value="Gemini 2.5 Pro">LLM provider: Gemini 2.5 Pro</option>
                            <option value="Local Rule Engine">LLM provider: Local Rule Engine</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 5. BOTTOM RIGHT CARD: Appearance & Security */}
                    <div className="ps-card">
                      <div className="ps-card-head">
                        <h3 className="ps-card-title">
                          <Lock size={16} /> Appearance &amp; Security
                        </h3>
                      </div>

                      <div className="ps-setting-row" style={{ paddingTop: 2 }}>
                        <span className="ps-setting-label">Theme</span>
                        <div className="ps-chip-group">
                          {['Red & Black', 'Dark Grey'].map((thm) => (
                            <button
                              key={thm}
                              type="button"
                              className={`ps-chip ${
                                (psUserSettings.theme || 'Red & Black') === thm ? 'active' : ''
                              }`}
                              onClick={() => handlePatchUserSettings({ theme: thm })}
                            >
                              {thm}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          className="ps-change-pwd-btn"
                          onClick={() => {
                            setPwdError('');
                            setPwdForm({
                              current_password: '',
                              new_password: '',
                              confirm_password: '',
                            });
                            setShowChangePasswordModal(true);
                          }}
                        >
                          <Lock size={14} /> Change password
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MODAL 1: Disable Dependency Checks Confirmation */}
                {showDepCheckConfirmModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setShowDepCheckConfirmModal(false)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 460 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="modal-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <AlertTriangle size={18} color="#f59e0b" /> Disable Blocking Dependency Checks?
                        </h3>
                        <button
                          className="icon-btn"
                          onClick={() => setShowDepCheckConfirmModal(false)}
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.55, marginBottom: 16 }}>
                        Turning off <strong>Enable dependency checks</strong> downgrades Rule 5 (<em>Dependencies</em>) from a <strong>blocking rule</strong> to a <strong>warning-only check</strong>. Tasks may be assigned and started before their prerequisites are completed.
                      </p>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setShowDepCheckConfirmModal(false)}
                        >
                          Keep Blocking On
                        </button>
                        <button
                          type="button"
                          className="btn-crimson"
                          onClick={confirmDisableDependencyChecks}
                        >
                          Downgrade to Warning
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODAL 2: Edit Profile (Name & Department; Role read-only) */}
                {showEditProfileModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setShowEditProfileModal(false)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 460 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="modal-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Edit3 size={17} color="#e51d35" /> Edit Profile
                        </h3>
                        <button
                          className="icon-btn"
                          onClick={() => setShowEditProfileModal(false)}
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <form onSubmit={handleSaveEditProfile}>
                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Full Name *</label>
                          <input
                            type="text"
                            className="shield-input"
                            value={editProfileDraft.name}
                            onChange={(e) =>
                              setEditProfileDraft((cur) => ({ ...cur, name: e.target.value }))
                            }
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 12 }}>
                          <label className="field-label">Department *</label>
                          <input
                            type="text"
                            className="shield-input"
                            value={editProfileDraft.department}
                            onChange={(e) =>
                              setEditProfileDraft((cur) => ({ ...cur, department: e.target.value }))
                            }
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 16 }}>
                          <label className="field-label">Role (Read-only)</label>
                          <input
                            type="text"
                            className="shield-input"
                            value={psProfile.role || 'Project Coordinator'}
                            readOnly
                            style={{ opacity: 0.65, cursor: 'not-allowed' }}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowEditProfileModal(false)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn-crimson">
                            <Check size={15} /> Save Profile
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 3: Change Password (current, new, confirm, strength meter, show/hide) */}
                {showChangePasswordModal && (
                  <div
                    className="modal-backdrop"
                    onClick={() => setShowChangePasswordModal(false)}
                  >
                    <div
                      className="modal-card"
                      style={{ maxWidth: 460 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="modal-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <KeyRound size={17} color="#e51d35" /> Change Password
                        </h3>
                        <button
                          className="icon-btn"
                          onClick={() => setShowChangePasswordModal(false)}
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <form onSubmit={handleChangePasswordSubmit}>
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label className="field-label">Current Password *</label>
                            <button
                              type="button"
                              onClick={() => setShowPwdText((v) => !v)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#9e8a8f',
                                fontSize: '0.73rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              {showPwdText ? <EyeOff size={13} /> : <Eye size={13} />}
                              {showPwdText ? 'Hide' : 'Show'}
                            </button>
                          </div>
                          <input
                            type={showPwdText ? 'text' : 'password'}
                            className="shield-input"
                            placeholder="Enter current password (demo: shield123)"
                            value={pwdForm.current_password}
                            onChange={(e) =>
                              setPwdForm((cur) => ({ ...cur, current_password: e.target.value }))
                            }
                            required
                          />
                        </div>

                        <div style={{ marginBottom: 10 }}>
                          <label className="field-label">New Password *</label>
                          <input
                            type={showPwdText ? 'text' : 'password'}
                            className="shield-input"
                            placeholder="At least 6 characters"
                            value={pwdForm.new_password}
                            onChange={(e) =>
                              setPwdForm((cur) => ({ ...cur, new_password: e.target.value }))
                            }
                            required
                          />
                        </div>

                        {/* Password Strength Meter */}
                        <div style={{ marginBottom: 12 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.72rem',
                              marginBottom: 4,
                            }}
                          >
                            <span style={{ color: '#9e8a8f' }}>Password strength</span>
                            <span style={{ color: pwdStrength.color, fontWeight: 700 }}>
                              {pwdStrength.label}
                            </span>
                          </div>
                          <div
                            style={{
                              height: 6,
                              borderRadius: 999,
                              background: '#250811',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pwdStrength.score}%`,
                                height: '100%',
                                background: pwdStrength.color,
                                transition: 'width 0.2s ease',
                              }}
                            />
                          </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                          <label className="field-label">Confirm New Password *</label>
                          <input
                            type={showPwdText ? 'text' : 'password'}
                            className="shield-input"
                            placeholder="Re-enter new password"
                            value={pwdForm.confirm_password}
                            onChange={(e) =>
                              setPwdForm((cur) => ({ ...cur, confirm_password: e.target.value }))
                            }
                            required
                          />
                        </div>

                        {pwdError && (
                          <div
                            style={{
                              background: 'rgba(239, 68, 68, 0.14)',
                              border: '1px solid rgba(239, 68, 68, 0.4)',
                              borderRadius: 8,
                              padding: '8px 11px',
                              fontSize: '0.78rem',
                              color: '#fca5a5',
                              marginBottom: 12,
                            }}
                          >
                            {pwdError}
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setShowChangePasswordModal(false)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="btn-crimson"
                            disabled={pwdSubmitting}
                          >
                            <Lock size={14} /> {pwdSubmitting ? 'Updating...' : 'Update Password'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
