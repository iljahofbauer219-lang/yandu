import {
  Fragment,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
import type {
  AdvisorApprovalDecision as ApprovalDecision,
  AdvisorApprovalPrompt as ApprovalPrompt,
  AdvisorAttachment as AttachmentRecord,
  AdvisorConnectionStatus as ConnectionStatus,
  AdvisorPermissionMode as PermissionMode,
  AdvisorPersonalizationSettings as PersonalizationSettings,
  AdvisorPersonalizationState as PersonalizationState,
  AdvisorStoredTask as StoredTask,
  AdvisorTaskStatus as TaskStatus,
  AdvisorVisionAnalysis as VisionAnalysis
} from "../shared/advisor";
import { usePageRefresh } from "./pageRefresh";
import AIMessageContent from "./AIMessageContent";
import { LinduoPreferenceModal } from "./LinduoPreferenceModal";
import {
  fetchLinduoChatModels,
  fetchLinduoPreferredModel,
  setLinduoPreferredModel
} from "./serverApi";

type ModelId = string;

type MessageTaskStatus = {
  status: TaskStatus;
  label: string;
  detail?: string;
  pendingApprovalCount: number;
};

type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  state?: "streaming" | "stopped" | "error";
  taskStatus?: MessageTaskStatus;
  sources?: Array<{ title: string; url?: string; snippet?: string }>;
  activities?: Array<{
    kind:
      | "plan"
      | "command"
      | "file"
      | "vision"
      | "status"
      | "warning"
      | "error";
    title: string;
    detail?: string;
    state?: string;
  }>;
  attachments?: AttachmentRecord[];
  createdAt?: string;
  turnId?: string;
  branchId?: string;
  replacesRequestId?: string;
  branchOptions?: Array<{ id: string; label: string }>;
  activeBranchIndex?: number;
};

type MessageEditState = {
  requestId: string;
  sourceRequestId: string;
  sourceBranchId: string;
  beforeTurnId: string;
  text: string;
  attachments: AttachmentRecord[];
};

type ImagePreviewState = {
  attachments: AttachmentRecord[];
  index: number;
  url?: string;
  error?: string;
  analysis?: VisionAnalysis;
  analysisLoading?: boolean;
  analysisError?: string;
  showAnnotations: boolean;
};

type ProjectGroup = {
  id: string;
  path: string;
  name: string;
  tasks: StoredTask[];
};

type RegisteredProject = {
  id: string;
  path: string;
  name: string;
  createdAt: number;
};

const expandedProjectsStorageKey = "deepseek-codex.expanded-projects";
const preferredModelStorageKey = "deepseek-codex.preferred-model";
const preferredPermissionStorageKey = "deepseek-codex.preferred-permission";
const projectAliasesStorageKey = "deepseek-codex.project-aliases";
const registeredProjectsStorageKey = "deepseek-codex.registered-projects";
const messageFeedbackStorageKey = "deepseek-codex.message-feedback";
const hiddenTasksStorageKey = "deepseek-codex.hidden-tasks";

const promptSuggestions: Array<{ id: string; title: string; body: string }> = [
  {
    id: "research-product",
    title: "选品调研",
    body: "请调研美国站 Amazon 的「宠物美容刷」类目，给出前 10 个销量/评分/差评关键词，附竞品截图。"
  },
  {
    id: "draft-listing",
    title: "撰写 Listing",
    body: "基于现有卖点草稿，写一份 5 段式 Listing：标题 / 五点 / 描述 / A+ / 关键词,字数符合 Amazon 美国站规范。"
  },
  {
    id: "analyze-image",
    title: "分析图片",
    body: "我会上传 4 张产品图，请先做 OCR + 视觉结构分析,识别卖点 / 风险点 / 合规问题,并给出改进建议。"
  },
  {
    id: "review-policies",
    title: "合规审查",
    body: "检查 eBay 美国站「美容护理」类目最新政策,总结我们 Listing 容易踩雷的 5 个点。"
  }
];

type ModelOption = {
  id: ModelId;
  name: string;
  hint: string;
  isLinduo: boolean;
  linduoDbId?: string;
};

const permissionOptions: Array<{
  id: PermissionMode;
  name: string;
  hint: string;
}> = [
  {
    id: "ask",
    name: "请求批准",
    hint: "访问项目外文件和执行风险操作时询问"
  },
  {
    id: "agent",
    name: "替我批准",
    hint: "仅对检测到的风险操作请求批准"
  },
  {
    id: "fullAccess",
    name: "完全访问权限",
    hint: "可不受限制地访问互联网和电脑上的文件"
  }
];

export default function OnlineAdvisorExperience() {
  const [workspacePath, setWorkspacePath] = useState("");
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const [model, setModel] = useState<ModelId>("deepseek/deepseek-v4-flash");
  const [modelOptions, setModelOptions] = useState<ModelOption[]>([
    { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash", hint: "更快", isLinduo: false },
    { id: "deepseek/deepseek-v4-pro", name: "DeepSeek V4 Pro", hint: "更强", isLinduo: false },
    { id: "chat-latest", name: "OpenAI ChatGPT Latest", hint: "ChatGPT", isLinduo: false }
  ]);
  // R-2:「个性化」按钮 → 弹 LinduoPreferenceModal(我的 Linduo 模型偏好)
  const [linduoPreferenceOpen, setLinduoPreferenceOpen] = useState(false)
  useEffect(() => {
    void loadInitialModel().then(setModel);
  }, []);
  useEffect(() => {
    void fetchLinduoChatModels()
      .then((linduo) => {
        // R-2:下拉项显示格式「{ displayName } · { contextLabel } · { vendor }」+ 灰字「(经零度API)」
        // contextLabel/vendor 用 hint 字段;isLinduo 标记分组用
        const linduoOptions: ModelOption[] = linduo.map((m) => {
          const meta = [m.contextLabel, m.vendor].filter(Boolean).join(' · ')
          return {
            id: `linduo:${m.modelId}` as ModelId,
            name: m.displayName,
            hint: `${meta}${meta ? ' · ' : ''}(经零度API)`,
            isLinduo: true,
            linduoDbId: m.id
          }
        })
        setModelOptions((prev) => [
          ...prev.filter((o) => !o.isLinduo),
          ...linduoOptions
        ])
      })
      .catch(() => {
        /* Linduo 未配置时忽略,保持 Codex 默认 */
      })
  }, []);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [permissionMode, setPermissionMode] = useState<PermissionMode>(() =>
    readPreferredPermission()
  );
  const [permissionMenuOpen, setPermissionMenuOpen] = useState(false);
  // 点击菜单外部自动关闭：把 menu 外层容器作为 ref，判断 click 落点是否在它内
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const permissionMenuRef = useRef<HTMLDivElement>(null);
  const [connection, setConnection] = useState<ConnectionStatus>({
    connected: false,
    mode: "unknown",
    label: "检查中",
    detail: ""
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [approvals, setApprovals] = useState<ApprovalPrompt[]>([]);
  const [attachments, setAttachments] = useState<AttachmentRecord[]>([]);
  const [attachmentSessionId, setAttachmentSessionId] = useState<string | null>(
    null
  );
  const attachmentSessionRef = useRef<string | null>(null);
  const openTaskSequenceRef = useRef(0);
  const [imageError, setImageError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [imagePreview, setImagePreview] =
    useState<ImagePreviewState | null>(null);
  // 报告里点缩略图弹大图：轻量版（不跑视觉分析），独立于 imagePreview 避免互相影响
  const [lightboxImage, setLightboxImage] = useState<
    { url: string; fileName: string } | null
  >(null);
  const [dragActive, setDragActive] = useState(false);
  const [history, setHistory] = useState<StoredTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [expandedProjectIds, setExpandedProjectIds] = useState<string[]>(() =>
    readExpandedProjectIds()
  );
  const [projectAliases, setProjectAliases] = useState<Record<string, string>>(
    () => readStoredRecord(projectAliasesStorageKey)
  );
  const [registeredProjects, setRegisteredProjects] = useState<
    RegisteredProject[]
  >(() => readRegisteredProjects());
  const [hiddenTaskIds, setHiddenTaskIds] = useState<string[]>(() =>
    readStoredStringList(hiddenTasksStorageKey)
  );
  const [openManagementMenu, setOpenManagementMenu] = useState<string | null>(
    null
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportNotice, setExportNotice] = useState("");
  // 原 Codex thread 上下文在 app-server 端已丢失（重启/被清理），后端自动用
  // thread/start 重建新线程。这里只展示一次性软提示，不阻断任务执行。
  const [threadResetNotice, setThreadResetNotice] = useState("");
  const [personalizationOpen, setPersonalizationOpen] = useState(false);
  const [personalization, setPersonalization] =
    useState<PersonalizationState | null>(null);
  const [personalizationDraft, setPersonalizationDraft] =
    useState<PersonalizationSettings | null>(null);
  const [personalizationNotice, setPersonalizationNotice] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // 侧栏折叠入口已移除(对齐豆包),常驻展开;data-open 仍供窄屏抽屉 CSS 使用
  const sidebarOpen = true;
  const [messageEdit, setMessageEdit] = useState<MessageEditState | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [messageFeedback, setMessageFeedback] = useState<Record<string, "up" | "down">>(
    () => readMessageFeedback()
  );
  // 消息流主动跟随底部的开关（仅在用户主动滚上去后关闭）
  const messageListRef = useRef<HTMLDivElement>(null);
  const [autoFollow, setAutoFollow] = useState(true);
  const [pendingNewCount, setPendingNewCount] = useState(0);
  // 「+」新建孤儿对话专用路径：由主进程返回临时目录下不会跟任何已注册项目冲突的目录，
  // 让新任务出现在「最近对话」而不是当前项目下。
  const [orphanScratchPath, setOrphanScratchPath] = useState("");
  useEffect(() => {
    void window.desktop.advisor.getOrphanScratch().then(setOrphanScratchPath);
  }, []);

  const isBusy = activeRequestId !== null;
  const selectedProjectName = useMemo(
    () => {
      if (!workspacePath) return "";
      const projectId = projectIdForPath(workspacePath);
      return projectAliases[projectId] || projectNameForPath(workspacePath);
    },
    [projectAliases, workspacePath]
  );
  const selectedTaskTitle = useMemo(
    () => history.find((task) => task.id === selectedTaskId)?.title,
    [history, selectedTaskId]
  );
  const registeredProjectIds = useMemo(
    () => new Set(registeredProjects.map((project) => project.id)),
    [registeredProjects]
  );
  const projectGroups = useMemo(
    () =>
      groupTasksByProject(history, registeredProjects)
        .filter((project) => registeredProjectIds.has(project.id))
        .map((project) => ({
          ...project,
          name: projectAliases[project.id] || project.name,
          tasks: project.tasks.filter((task) => !hiddenTaskIds.includes(task.id))
        })),
    [
      history,
      hiddenTaskIds,
      projectAliases,
      registeredProjects,
      registeredProjectIds
    ]
  );
  // 不属于任何已注册项目的对话进入「最近」区(豆包式平铺,按更新时间倒序)
  const recentTasks = useMemo(
    () =>
      groupTasksByProject(history, registeredProjects)
        .filter((project) => !registeredProjectIds.has(project.id))
        .flatMap((project) => project.tasks)
        .filter((task) => !hiddenTaskIds.includes(task.id))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [history, hiddenTaskIds, registeredProjects, registeredProjectIds]
  );
  const filteredProjectGroups = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return projectGroups;
    return projectGroups
      .map((project) => {
        const projectMatches = `${project.name} ${project.path}`
          .toLocaleLowerCase()
          .includes(query);
        return {
          ...project,
          projectMatches,
          tasks: projectMatches
            ? project.tasks
            : project.tasks.filter((task) =>
                `${task.title} ${task.message}`
                  .toLocaleLowerCase()
                  .includes(query)
              )
        };
      })
      .filter((project) => project.projectMatches || project.tasks.length > 0);
  }, [projectGroups, searchQuery]);
  const filteredRecentTasks = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return recentTasks;
    return recentTasks.filter((task) =>
      `${task.title} ${task.message}`.toLocaleLowerCase().includes(query)
    );
  }, [recentTasks, searchQuery]);
  const selectedModel = useMemo(
    () => modelOptions.find((option) => option.id === model) ?? modelOptions[0],
    [model]
  );
  const selectedPermission = useMemo(
    () =>
      permissionOptions.find((option) => option.id === permissionMode) ??
      permissionOptions[1],
    [permissionMode]
  );

  useEffect(() => {
    if (workspacePath) expandProject(projectIdForPath(workspacePath));
  }, [workspacePath]);

  // 全局快捷键：Cmd+/ (Mac) / Ctrl+/ (Win) 打开快捷键面板
  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "/" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setShortcutsOpen((open) => !open);
      } else if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        draftRef.current?.focus();
      } else if (
        event.key === "Escape" &&
        shortcutsOpen
      ) {
        setShortcutsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [shortcutsOpen]);

  useEffect(() => {
    if (isBusy) {
      setModelMenuOpen(false);
      setPermissionMenuOpen(false);
    }
  }, [isBusy]);

  // 点击 composer 外的任意位置关闭 model/permission 下拉菜单。
  // pointerdown 先于 click 发生，且能拦住后续的 click 事件——避免点击不背身双关调在外的 button 造成俩菜单同时打卡。
  useEffect(() => {
    if (!modelMenuOpen && !permissionMenuOpen) return;
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (modelMenuOpen && modelMenuRef.current && !modelMenuRef.current.contains(target)) {
        setModelMenuOpen(false);
      }
      if (permissionMenuOpen && permissionMenuRef.current && !permissionMenuRef.current.contains(target)) {
        setPermissionMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [modelMenuOpen, permissionMenuOpen]);

  // 关闭侧边栏管理菜单(项目/对话的 "…" 上下文菜单)。
  // 这类菜单在 DOM 里是动态映射出来的 4 个实例(项目、renderTaskRow、renderRecentTaskRow、renderProjectTaskRow)，
  // 用 closest 选择器一次击点命中全部，避免为每个实例各加 ref。
  // 只监听 pointerdown(与上面 model/permission 关闭逻辑保持一致),且能拦截紧随其后的 click 事件。
  useEffect(() => {
    if (!openManagementMenu) return;
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      // 命中菜单本身或触发按钮就不关——后者由 React onClick 自己 toggle
      if (target.closest(".management-menu, .management-trigger")) return;
      setOpenManagementMenu(null);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [openManagementMenu]);

  useEffect(() => {
    if (!messageEdit) return;
    const frame = window.requestAnimationFrame(() => {
      draftRef.current
        ?.closest(".app-shell")
        ?.querySelector(".message-editor")
        ?.scrollIntoView({ block: "end", behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messageEdit?.requestId]);

  // 跟踪用户是否贴在底部，以决定新消息到达时是否主动跟随。
  function isAtBottom(element: HTMLDivElement): boolean {
    const threshold = 80; // 距底 80px 以内认为已贴在底部
    return (
      element.scrollHeight - element.scrollTop - element.clientHeight <= threshold
    );
  }

  function handleMessageListScroll(event: React.UIEvent<HTMLDivElement>) {
    const target = event.currentTarget;
    if (isAtBottom(target)) {
      if (!autoFollow) {
        setAutoFollow(true);
        setPendingNewCount(0);
      }
    } else if (autoFollow) {
      setAutoFollow(false);
    }
  }

  function scrollToLatest(smooth = true) {
    const element = messageListRef.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: smooth ? "smooth" : "auto"
    });
    setAutoFollow(true);
    setPendingNewCount(0);
  }

  // 消息变化后决定是否主动跟到底部：跟则平滚到末尾，未跟则计 1 条新消息。
  const lastMessageCountRef = useRef(0);
  useEffect(() => {
    const element = messageListRef.current;
    if (!element) return;
    if (messages.length > lastMessageCountRef.current) {
      if (autoFollow) {
        // raf 双拍保证流式增量后表格/图片已布局完再滚到底
        const frame = window.requestAnimationFrame(() => {
          element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
        });
        return () => window.cancelAnimationFrame(frame);
      }
      setPendingNewCount((count) => count + (messages.length - lastMessageCountRef.current));
    } else if (messages.length === 0) {
      setPendingNewCount(0);
    }
    lastMessageCountRef.current = messages.length;
  }, [messages, autoFollow]);

  usePageRefresh(() => {
    void window.desktop.advisor.getConnectionStatus().then(setConnection);
    void window.desktop.advisor.getPersonalization().then(setPersonalization);
    void refreshHistory(true);
  })
  useEffect(() => {
    void window.desktop.advisor.getConnectionStatus().then(setConnection);
    void window.desktop.advisor.getPersonalization().then(setPersonalization);
    void refreshHistory(true);
    const dispose = window.desktop.advisor.onChatEvent((event) => {
      if (event.type === "approval") {
        setApprovals((current) => [...current, event.approval]);
      } else if (event.type === "approvalResolved") {
        setApprovals((current) =>
          current.filter((approval) => approval.id !== event.approvalId)
        );
      }
      setMessages((current) =>
        current.map((message) => {
          if (
            event.type === "turnStarted" &&
            message.id === `${event.requestId}:user`
          ) {
            return { ...message, turnId: event.turnId };
          }
          if (message.id !== event.requestId) return message;
          if (event.type === "delta") {
            return { ...message, text: message.text + event.text };
          }
          if (event.type === "linduo_delta") {
            return { ...message, text: message.text + event.text };
          }
          if (event.type === "activity") {
            return {
              ...message,
              activities: [...(message.activities ?? []), event.activity]
            };
          }
          if (event.type === "taskStatus") {
            return {
              ...message,
              taskStatus: {
                status: event.status,
                label: event.label,
                detail: event.detail,
                pendingApprovalCount: event.pendingApprovalCount
              }
            };
          }
          if (event.type === "stopped") {
            return {
              ...message,
              state: "stopped",
              text: message.text || "已停止生成。"
            };
          }
          if (event.type === "error") {
            return { ...message, state: "error", text: event.message };
          }
          if (event.type === "linduo_error") {
            return { ...message, state: "error", text: event.message };
          }
          if (event.type === "threadReset") {
            // 仅展示一次性软提示，不改变消息状态。8 秒后自动清除。
            setThreadResetNotice(
              "Codex 上下文已重置：后端找不到历史 thread，已在新线程上继续（历史消息仍可读）。"
            );
            window.setTimeout(() => setThreadResetNotice(""), 8000);
            return message;
          }
          if (
            event.type === "approval" ||
            event.type === "approvalResolved" ||
            event.type === "turnStarted"
          ) {
            return message;
          }
          return { ...message, state: undefined };
        })
      );
      if (
        event.type === "done" ||
        event.type === "stopped" ||
        event.type === "error" ||
        event.type === "linduo_done" ||
        event.type === "linduo_error"
      ) {
        setActiveRequestId(null);
        setApprovals((current) =>
          current.filter((approval) => approval.requestId !== event.requestId)
        );
        window.setTimeout(() => void refreshHistory(), 100);
      }
      if (event.type === "linduo_error") {
        setImageError(`Linduo 调用失败：${event.message}`);
      }
    });
    return dispose;
  }, []);

  async function refreshHistory(restoreLatest = false) {
    const tasks = await window.desktop.advisor.listSessions();
    setHistory(tasks);
    if (restoreLatest && tasks[0]) openStoredTask(tasks[0]);
  }

  function openStoredTask(task: StoredTask) {
    const openSequence = ++openTaskSequenceRef.current;
    setMessageEdit(null);
    const assistant: Message = {
      id: task.id,
      role: "assistant",
      text: "",
      state:
        task.status === "failed"
          ? "error"
          : task.status === "stopped"
            ? "stopped"
            : undefined,
      taskStatus: storedTaskStatus(task),
      activities: []
    };
    for (const event of task.events) {
      const payload = event.payload as Partial<{
        type: string;
        text: string;
        message: string;
        activity: NonNullable<Message["activities"]>[number];
        approval: ApprovalPrompt;
        decision: ApprovalDecision;
        status: TaskStatus;
        label: string;
        detail: string;
        turnId: string;
        pendingApprovalCount: number;
      }>;
      if (event.type === "delta" && typeof payload.text === "string") {
        assistant.text += payload.text;
      } else if (event.type === "activity" && payload.activity) {
        assistant.activities?.push(payload.activity);
      } else if (
        event.type === "taskStatus" &&
        payload.status &&
        payload.label
      ) {
        assistant.taskStatus = {
          status: payload.status,
          label: payload.label,
          detail: payload.detail,
          pendingApprovalCount: payload.pendingApprovalCount ?? 0
        };
      } else if (event.type === "approval" && payload.approval) {
        assistant.activities?.push({
          kind: payload.approval.kind,
          title: payload.approval.title,
          detail: payload.approval.diff || payload.approval.detail,
          state: "等待审批"
        });
      } else if (event.type === "approvalDecision") {
        assistant.activities?.push({
          kind: "status",
          title: "审批记录",
          detail: String(payload.decision ?? ""),
          state: "resolved"
        });
      } else if (event.type === "error" && typeof payload.message === "string") {
        assistant.text = payload.message;
      } else if (event.type === "turnStarted") {
        assistant.turnId = payload.turnId;
      }
    }
    if (!assistant.text) {
      assistant.text =
        task.status === "running" || task.status === "waitingApproval"
          ? task.status === "waitingApproval"
            ? "任务正在等待审批。"
            : "任务尚未完成。"
          : "该任务没有最终回复。";
    }
    setSelectedTaskId(task.id);
    setWorkspacePath(task.workspacePath);
    expandProject(projectIdForPath(task.workspacePath));
    if (allowedStoredModel(task.model)) setModel(task.model);
    setPermissionMode(task.permissionMode ?? "agent");
    setModelMenuOpen(false);
    setPermissionMenuOpen(false);
    const restoredMessages =
      restoreConversationMessages(task) ?? [
        { id: `${task.id}:user`, role: "user", text: task.message },
        assistant
      ];
    setMessages(restoredMessages);
    void hydrateConversationAttachments(restoredMessages).then((hydrated) => {
      if (openTaskSequenceRef.current === openSequence) setMessages(hydrated);
    });
    setSearchQuery("");
    setSearchOpen(false);
    setExportNotice("");
  }

  function expandProject(projectId: string) {
    setExpandedProjectIds((current) => {
      if (current.includes(projectId)) return current;
      const next = [...current, projectId];
      saveExpandedProjectIds(next);
      return next;
    });
  }

  function toggleProject(projectId: string) {
    setExpandedProjectIds((current) => {
      const next = current.includes(projectId)
        ? current.filter((id) => id !== projectId)
        : [...current, projectId];
      saveExpandedProjectIds(next);
      return next;
    });
  }

  function newTaskForProject(project: ProjectGroup) {
    resetTaskState();
    setWorkspacePath(project.path);
    registerProject(project.path);
    expandProject(project.id);
    setOpenManagementMenu(null);
    focusDraft();
  }

  function renameProject(project: ProjectGroup) {
    const title = window.prompt("项目显示名称", project.name)?.trim();
    if (!title) return;
    const next = { ...projectAliases, [project.id]: title.slice(0, 60) };
    setProjectAliases(next);
    saveStoredValue(projectAliasesStorageKey, next);
    setOpenManagementMenu(null);
  }

  async function deleteProject(project: ProjectGroup) {
    const taskCount = project.tasks.length;
    const folderHint = "项目文件夹会保留在磁盘上,可以稍后重新注册。";
    const message =
      taskCount > 0
        ? `永久删除项目“${project.name}”下的 ${taskCount} 个对话？${folderHint}此操作无法撤销。`
        : `从侧边栏移除项目“${project.name}”？${folderHint}`;
    if (!window.confirm(message)) return;
    // 1. 删该项目下所有对话（走 IPC，真删后端存储）
    for (const task of project.tasks) {
      await window.desktop.advisor.deleteSession(task.id);
    }
    // 2. 取消注册（从侧边栏移除），保留磁盘文件夹不动
    const nextRegistered = registeredProjects.filter(
      (item) => item.id !== project.id
    );
    setRegisteredProjects(nextRegistered);
    saveStoredValue(registeredProjectsStorageKey, nextRegistered);
    // 3. 如果当前选的就是这个项目，重置状态
    if (normalizedProjectPath(workspacePath) === project.path) {
      resetTaskState();
    }
    setOpenManagementMenu(null);
    await refreshHistory();
  }

  async function renameTask(task: StoredTask) {
    const title = window.prompt("对话名称", task.title)?.trim();
    if (!title) return;
    const updated = await window.desktop.advisor.renameSession(task.id, title);
    if (updated) {
      setHistory((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
    }
    setOpenManagementMenu(null);
  }

  function hideTask(task: StoredTask) {
    const next = [...new Set([...hiddenTaskIds, task.id])];
    setHiddenTaskIds(next);
    saveStoredValue(hiddenTasksStorageKey, next);
    if (selectedTaskId === task.id) resetTaskState();
    setOpenManagementMenu(null);
  }

  async function deleteTask(task: StoredTask) {
    if (!window.confirm(`永久删除对话“${task.title}”？此操作无法撤销。`)) return;
    await window.desktop.advisor.deleteSession(task.id);
    if (selectedTaskId === task.id) resetTaskState();
    await refreshHistory();
    setOpenManagementMenu(null);
  }

  async function exportTask(taskId: string) {
    const exported = await window.desktop.advisor.exportSession(taskId);
    setExportNotice(exported ? `已导出：${exported}` : "");
  }

  async function createNewTask() {
    const selected = await window.desktop.advisor.selectProject();
    if (!selected) return;
    resetTaskState();
    setWorkspacePath(selected);
    registerProject(selected);
    expandProject(projectIdForPath(selected));
    focusDraft();
  }

  // 「最近对话」区加按钮调用：
  // - 已有项目 → 切到孤儿 scratch 路径，下一次发送的 task 不会与任何项目关联 → 出现在「最近对话」
  // - 无项目 / 孤儿路径未就绪 → 走原 selectProject 流程
  async function createNewConversation() {
    if (workspacePath && orphanScratchPath) {
      resetTaskState();
      setWorkspacePath(orphanScratchPath);
      focusDraft();
    } else {
      await createNewTask();
    }
  }

  function resetTaskState() {
    openTaskSequenceRef.current += 1;
    setMessages([]);
    setSelectedTaskId(null);
    setModel(readPreferredModel());
    setPermissionMode(readPreferredPermission());
    setModelMenuOpen(false);
    setPermissionMenuOpen(false);
    setApprovals([]);
    setExportNotice("");
    setDraft("");
    setAttachments([]);
    setAttachmentSessionId(null);
    attachmentSessionRef.current = null;
    setImageError("");
    setMessageEdit(null);
    setSearchQuery("");
    setSearchOpen(false);
  }

  function registerProject(projectPath: string) {
    const normalizedPath = normalizedProjectPath(projectPath);
    const id = projectIdForPath(normalizedPath);
    setRegisteredProjects((current) => {
      if (current.some((project) => project.id === id)) return current;
      const next = [
        ...current,
        {
          id,
          path: normalizedPath,
          name: projectNameForPath(normalizedPath),
          createdAt: Date.now()
        }
      ];
      saveStoredValue(registeredProjectsStorageKey, next);
      return next;
    });
  }

  function focusDraft() {
    window.setTimeout(() => draftRef.current?.focus(), 0);
  }

  function selectPreferredModel(selected: ModelId) {
    const opt = modelOptions.find((o) => o.id === selected);
    if (opt?.isLinduo && opt.linduoDbId) {
      void setLinduoPreferredModel(opt.linduoDbId)
        .then(() => {
          setModel(selected);
          setModelMenuOpen(false);
        })
        .catch((err) =>
          console.error("设置 Linduo 选用失败：", err)
        );
      return;
    }
    setModel(selected);
    window.localStorage.setItem(preferredModelStorageKey, selected);
    setModelMenuOpen(false);
  }

  const loadPreferredModel = async () => {
    const m = await loadInitialModel();
    setModel(m);
  };

  function selectPreferredPermission(selected: PermissionMode) {
    if (
      selected === "fullAccess" &&
      permissionMode !== "fullAccess" &&
      !window.confirm(
        "完全访问权限允许 DeepSeek 不经询问访问互联网和电脑上的任意文件。确定启用吗？"
      )
    ) {
      return;
    }
    setPermissionMode(selected);
    window.localStorage.setItem(preferredPermissionStorageKey, selected);
    setPermissionMenuOpen(false);
  }

  async function openPersonalization() {
    const state = await window.desktop.advisor.getPersonalization();
    setPersonalization(state);
    setPersonalizationDraft({ ...state.settings });
    setPersonalizationNotice("");
    setPersonalizationOpen(true);
  }

  async function savePersonalization() {
    if (!personalizationDraft) return;
    const state = await window.desktop.advisor.savePersonalization(
      personalizationDraft
    );
    setPersonalization(state);
    setPersonalizationDraft({ ...state.settings });
    setPersonalizationNotice("");
    setPersonalizationOpen(false);
  }

  async function resetMemory() {
    if (!window.confirm("清除当前记忆基线？历史任务记录不会被删除。")) return;
    const state = await window.desktop.advisor.resetMemory();
    setPersonalization(state);
    setPersonalizationDraft({ ...state.settings });
    setPersonalizationNotice("记忆已重置，历史任务记录仍然保留。");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !workspacePath) return;
    const isLinduoModel = model.startsWith("linduo:");
    if (isLinduoModel && attachments.length > 0) {
      setImageError("Linduo 模型暂不支持附件，请移除附件或切换 Codex 模型");
      return;
    }
    if (isBusy && activeRequestId) {
      try {
        await window.desktop.advisor.steerChat(activeRequestId, message);
        setDraft("");
        setImageError("");
      } catch (error) {
        setImageError(
          error instanceof Error ? error.message : "补充执行要求失败"
        );
      }
      return;
    }

    const requestId = attachmentSessionRef.current ?? crypto.randomUUID();
    const conversationId = selectedTaskId ?? requestId;
    const submittedAttachments = attachments;
    const turnMessages: Message[] = [
      {
        id: `${requestId}:user`,
        role: "user",
        text: message,
        attachments: submittedAttachments,
        createdAt: new Date().toISOString(),
        branchId:
          history.find((task) => task.id === selectedTaskId)?.activeBranchId ??
          "main"
      },
      {
        id: requestId,
        role: "assistant",
        text: "",
        state: "streaming",
        taskStatus: {
          status: "running",
          label: "正在启动任务",
          pendingApprovalCount: 0
        },
        activities: []
      }
    ];
    setMessages((current) =>
      selectedTaskId ? [...current, ...turnMessages] : turnMessages
    );
    setDraft("");
    setActiveRequestId(requestId);
    setModelMenuOpen(false);
    setPermissionMenuOpen(false);
    setSelectedTaskId(conversationId);
    setAttachments([]);
    setAttachmentSessionId(null);
    attachmentSessionRef.current = null;
    setImageError("");

    try {
      await window.desktop.advisor.sendChat({
        requestId,
        conversationId: selectedTaskId ?? undefined,
        model,
        permissionMode,
        message,
        workspacePath,
      });
    } catch (error) {
      const text = error instanceof Error ? error.message : "发送失败";
      setMessages((current) =>
        current.map((item) =>
          item.id === requestId ? { ...item, state: "error", text } : item
        )
      );
      setActiveRequestId(null);
    }
  }

  async function copyMessage(message: Message) {
    await navigator.clipboard.writeText(message.text);
    setCopiedMessageId(message.id);
    window.setTimeout(
      () => setCopiedMessageId((current) => (current === message.id ? null : current)),
      1500
    );
  }

  /**
   * 重新生成：找到该 assistant 消息同 requestId 的 user 消息文本，
   * 塞入 composer 草稿并聚焦，让用户确认后回车重新提交。
   * 不自动提交，避免误触发覆盖历史分支。
   */
  function rerunMessage(message: Message) {
    if (isBusy) return;
    if (message.role !== "assistant") return;
    const requestId = message.id;
    const userMessage = messages.find(
      (item) => item.id === `${requestId}:user`
    );
    const text = userMessage?.text?.trim() || message.text.trim();
    if (!text) return;
    setDraft(text);
    setImageError("");
    requestAnimationFrame(() => {
      draftRef.current?.focus();
      const length = text.length;
      draftRef.current?.setSelectionRange(length, length);
    });
  }

  /**
   * 从 AI 回答中解析 “参考来源 / Sources / References” 段。
   * 识别 ## 标题后紧跟的列表项，支持 `- [text](url) - snippet` 与 `- text: url` 两种格式。
   * 解析结果不修改原文本，只用于底部 sources 卡片展示。
   */
  function parseSources(
    text: string
  ): Array<{ title: string; url?: string; snippet?: string }> {
    if (!text) return [];
    const headers = /(?:^|\n)#{1,3}\s*(?:参考来源|参考|参考资料|来源|参考链接|Sources|References|Citations?|Bibliography)\s*\n/i;
    const match = text.match(headers);
    if (!match) return [];
    const rest = text.slice(match.index! + match[0].length);
    const lines = rest.split("\n");
    const sources: Array<{ title: string; url?: string; snippet?: string }> = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (/^#{1,3}\s/.test(line)) break;
      const item = line.replace(/^[-*+\d.\)]\s+/, "");
      const mdLink = item.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)(?:\s*[—–\-:]\s*(.*))?/);
      if (mdLink) {
        sources.push({ title: mdLink[1], url: mdLink[2], snippet: mdLink[3] });
        continue;
      }
      const plainLink = item.match(/^(.{2,80}?)[—–\-:]?\s*(https?:\/\/\S+)$/);
      if (plainLink) {
        sources.push({ title: plainLink[1].trim(), url: plainLink[2] });
        continue;
      }
      if (item.length > 2 && sources.length < 12) {
        sources.push({ title: item });
      }
    }
    return sources;
  }

  /**
   * 对一条 assistant 消息打正/负反馈,写本地存储供后续上报。
   * 再次点同一项取消,点另一项切换。任务在流式状态不接受反馈。
   */
  function rateMessage(message: Message, rating: "up" | "down") {
    if (message.state === "streaming") return;
    if (message.role !== "assistant") return;
    setMessageFeedback((current) => {
      const next = { ...current };
      if (next[message.id] === rating) {
        delete next[message.id];
      } else {
        next[message.id] = rating;
      }
      saveStoredValue(messageFeedbackStorageKey, next);
      return next;
    });
  }

  async function beginMessageEdit(message: Message) {
    if (isBusy || !message.turnId || !message.id.endsWith(":user")) return;
    const sourceRequestId = message.id.slice(0, -":user".length);
    const requestId = crypto.randomUUID();
    const cloned = await window.desktop.advisor.cloneImages(
      sourceRequestId,
      requestId
    );
    setMessageEdit({
      requestId,
      sourceRequestId,
      sourceBranchId: message.branchId ?? "main",
      beforeTurnId: message.turnId,
      text: message.text,
      attachments: cloned
    });
  }

  async function cancelMessageEdit() {
    if (!messageEdit) return;
    await window.desktop.advisor.discardImages(messageEdit.requestId);
    setMessageEdit(null);
  }

  async function addEditFiles(files: File[]) {
    if (!messageEdit) return;
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    const documentFiles = files.filter((file) => isDocumentFile(file));
    if (imageFiles.length === 0 && documentFiles.length === 0) return;
    const sessionId = messageEdit.requestId;
    const [imagePayload, documentPayload] = await Promise.all([
      Promise.all(
        imageFiles.map(async (file) => ({
          name: file.name || `clipboard-${Date.now()}.png`,
          mimeType: file.type || "image/png",
          bytes: new Uint8Array(await file.arrayBuffer())
        }))
      ),
      Promise.all(
        documentFiles.map(async (file) => ({
          name: file.name || `document-${Date.now()}`,
          mimeType: file.type || "application/octet-stream",
          bytes: new Uint8Array(await file.arrayBuffer())
        }))
      )
    ]);
    const [savedImages, savedDocuments] = await Promise.all([
      imagePayload.length
        ? window.desktop.advisor.saveImages(sessionId, imagePayload)
        : Promise.resolve([] as AttachmentRecord[]),
      documentPayload.length
        ? window.desktop.advisor.saveDocuments(sessionId, documentPayload)
        : Promise.resolve([] as AttachmentRecord[])
    ]);
    const next = [...savedImages, ...savedDocuments];
    if (next.length === 0) return;
    setMessageEdit((current) =>
      current
        ? { ...current, attachments: [...current.attachments, ...next] }
        : current
    );
  }

  async function removeEditAttachment(id: string) {
    if (!messageEdit) return;
    const target = messageEdit.attachments.find((item) => item.id === id);
    if (!target) return;
    const isDocument = (target.kind ?? "image") === "document";
    const removed = isDocument
      ? await window.desktop.advisor.removeDocument(messageEdit.requestId, id)
      : await window.desktop.advisor.removeImage(messageEdit.requestId, id);
    if (removed) {
      setMessageEdit((current) =>
        current
          ? {
              ...current,
              attachments: current.attachments.filter((item) => item.id !== id)
            }
          : current
      );
    }
  }

  async function submitMessageEdit(event: FormEvent) {
    event.preventDefault();
    if (!messageEdit || !selectedTaskId || !workspacePath) return;
    const text = messageEdit.text.trim();
    if (!text) return;
    const replacesRequestId = messageEdit.sourceRequestId;
    const sourceIndex = messages.findIndex(
      (message) => message.id === `${replacesRequestId}:user`
    );
    const turnMessages: Message[] = [
      {
        id: `${messageEdit.requestId}:user`,
        role: "user",
        text,
        attachments: messageEdit.attachments,
        branchId: messageEdit.requestId,
        replacesRequestId,
        createdAt: new Date().toISOString(),
        branchOptions: [
          { id: messageEdit.sourceBranchId, label: "原版本" },
          { id: messageEdit.requestId, label: "编辑版本 1" }
        ],
        activeBranchIndex: 1
      },
      {
        id: messageEdit.requestId,
        role: "assistant",
        text: "",
        state: "streaming",
        taskStatus: {
          status: "running",
          label: "正在创建编辑分支",
          pendingApprovalCount: 0
        },
        activities: []
      }
    ];
    setMessages((current) => [
      ...current.slice(0, Math.max(0, sourceIndex)),
      ...turnMessages
    ]);
    setActiveRequestId(messageEdit.requestId);
    const request = messageEdit;
    setMessageEdit(null);
    await window.desktop.advisor.sendChat({
      requestId: request.requestId,
      conversationId: selectedTaskId,
      model,
      permissionMode,
      message: text,
      workspacePath,
      edit: {
        sourceBranchId: request.sourceBranchId,
        replacesRequestId,
        beforeTurnId: request.beforeTurnId
      }
    });
  }

  async function selectMessageBranch(branchId: string) {
    if (!selectedTaskId || isBusy) return;
    const task = await window.desktop.advisor.selectBranch(selectedTaskId, branchId);
    if (task) await openStoredTask(task);
  }

  async function stop() {
    if (activeRequestId) await window.desktop.advisor.stopChat(activeRequestId);
  }

  async function resolveApproval(
    approvalId: string,
    decision: ApprovalDecision
  ) {
    await window.desktop.advisor.resolveApproval(approvalId, decision);
  }

  function ensureAttachmentSession() {
    if (attachmentSessionRef.current) return attachmentSessionRef.current;
    const sessionId = `task_${crypto.randomUUID().replaceAll("-", "")}`;
    attachmentSessionRef.current = sessionId;
    setAttachmentSessionId(sessionId);
    return sessionId;
  }

  async function chooseAttachments() {
    if (isBusy) return;
    try {
      setAttachmentError("");
      const records = await window.desktop.advisor.selectAttachments(
        ensureAttachmentSession()
      );
      setAttachments(records);
    } catch (error) {
      setAttachmentError(
        error instanceof Error ? error.message : "附件上传失败"
      );
    }
  }

  const SUPPORTED_DOCUMENT_EXTENSIONS = new Set([
    "pdf",
    "docx",
    "doc",
    "rtf",
    "txt",
    "md"
  ]);
  const SUPPORTED_DOCUMENT_MIME_PREFIXES = ["text/", "application/pdf"];
  const SUPPORTED_DOCUMENT_MIME_EXACT = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/rtf"
  ]);

  function isDocumentFile(file: File) {
    const name = file.name || "";
    const dot = name.lastIndexOf(".");
    const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
    if (ext && SUPPORTED_DOCUMENT_EXTENSIONS.has(ext)) return true;
    if (SUPPORTED_DOCUMENT_MIME_EXACT.has(file.type)) return true;
    return SUPPORTED_DOCUMENT_MIME_PREFIXES.some((prefix) =>
      file.type.startsWith(prefix)
    );
  }

  async function addAttachmentFiles(files: File[]) {
    const images = files.filter((file) => file.type.startsWith("image/"));
    const documents = files.filter((file) => isDocumentFile(file));
    if (images.length === 0 && documents.length === 0) return;
    try {
      setAttachmentError("");
      const sessionId = ensureAttachmentSession();
      const [savedImages, savedDocuments] = await Promise.all([
        images.length
          ? window.desktop.advisor.saveImages(
              sessionId,
              await Promise.all(
                images.map(async (file) => ({
                  name: file.name || `clipboard-${Date.now()}.png`,
                  mimeType: file.type || "image/png",
                  bytes: new Uint8Array(await file.arrayBuffer())
                }))
              )
            )
          : Promise.resolve([] as AttachmentRecord[]),
        documents.length
          ? window.desktop.advisor.saveDocuments(
              sessionId,
              await Promise.all(
                documents.map(async (file) => ({
                  name: file.name || `document-${Date.now()}`,
                  mimeType: file.type || "application/octet-stream",
                  bytes: new Uint8Array(await file.arrayBuffer())
                }))
              )
            )
          : Promise.resolve([] as AttachmentRecord[])
      ]);
      const next = [...savedImages, ...savedDocuments];
      if (next.length > 0) setAttachments(next);
    } catch (error) {
      setAttachmentError(
        error instanceof Error ? error.message : "附件上传失败"
      );
    }
  }

  async function removeImage(id: string) {
    const sessionId = attachmentSessionRef.current;
    if (!sessionId) return;
    if (await window.desktop.advisor.removeImage(sessionId, id)) {
      setAttachments((current) => {
        const next = current.filter((item) => item.id !== id);
        if (next.length === 0) {
          setAttachmentSessionId(null);
          attachmentSessionRef.current = null;
        }
        return next;
      });
    }
  }

  async function removeAttachment(id: string) {
    const sessionId = attachmentSessionRef.current;
    if (!sessionId) return;
    const target = attachments.find((item) => item.id === id);
    if (!target) return;
    const isDocument = (target.kind ?? "image") === "document";
    const removed = isDocument
      ? await window.desktop.advisor.removeDocument(sessionId, id)
      : await window.desktop.advisor.removeImage(sessionId, id);
    if (removed) {
      setAttachments((current) => {
        const next = current.filter((item) => item.id !== id);
        if (next.length === 0) {
          setAttachmentSessionId(null);
          attachmentSessionRef.current = null;
        }
        return next;
      });
    }
  }

  async function openMessageImage(
    messageAttachments: AttachmentRecord[],
    index: number
  ) {
    const attachment = messageAttachments[index];
    if (!attachment) return;
    if (attachment.available === false) {
      setImagePreview({
        attachments: messageAttachments,
        index,
        error: "图片文件已不可用。",
        showAnnotations: false
      });
      return;
    }
    setImagePreview({
      attachments: messageAttachments,
      index,
      analysisLoading: true,
      showAnnotations: false
    });
    try {
      const [url, analyses] = await Promise.all([
        window.desktop.advisor.previewImage(attachment.sessionId, attachment.id),
        window.desktop.advisor.analyzeImages(attachment.sessionId)
      ]);
      setImagePreview({
        attachments: messageAttachments,
        index,
        url,
        analysis: analyses.find((analysis) => analysis.imageId === attachment.id),
        analysisLoading: false,
        showAnnotations: false
      });
    } catch (error) {
      setImagePreview({
        attachments: messageAttachments,
        index,
        analysisLoading: false,
        showAnnotations: false,
        error: error instanceof Error ? error.message : "图片加载失败"
      });
    }
  }

  function stepImagePreview(direction: -1 | 1) {
    if (!imagePreview) return;
    const index =
      (imagePreview.index + direction + imagePreview.attachments.length) %
      imagePreview.attachments.length;
    void openMessageImage(imagePreview.attachments, index);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragActive(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) void addAttachmentFiles(files);
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.files);
    if (files.length === 0) return;
    const supported = files.some(
      (file) =>
        file.type.startsWith("image/") || isDocumentFile(file)
    );
    if (!supported) return;
    event.preventDefault();
    void addAttachmentFiles(files);
  }

  function renderTaskRow(task: StoredTask) {
    return (
      <div className="project-task-row" key={task.id}>
        <button
          className={`project-task-button ${
            selectedTaskId === task.id ? "selected" : ""
          }`}
          onClick={() => openStoredTask(task)}
          disabled={isBusy}
          title={task.title}
        >
          <span>{task.title}</span>
          <small>
            {taskStatusLabel(task.status, task.pendingApprovalCount)} ·{" "}
            {formatDuration(task.durationMs)}
          </small>
        </button>
        <button
          type="button"
          className="management-trigger task-trigger"
          aria-label={`管理对话 ${task.title}`}
          onClick={() =>
            setOpenManagementMenu((currentMenu) =>
              currentMenu === `task:${task.id}` ? null : `task:${task.id}`
            )
          }
        >
          ···
        </button>
        {openManagementMenu === `task:${task.id}` && (
          <div className="management-menu task-menu">
            <button onClick={() => void renameTask(task)}>重命名</button>
            <button
              onClick={() => {
                void exportTask(task.id);
                setOpenManagementMenu(null);
              }}
            >
              导出报告
            </button>
            <button onClick={() => hideTask(task)}>从列表隐藏</button>
            <button className="danger" onClick={() => void deleteTask(task)}>
              删除记录
            </button>
          </div>
        )}
      </div>
    );
  }

  // 「项目」一级行图标：文件夹（current/expanded 变蓝）
  function projectIconGlyph() {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6a2 2 0 0 1 1.4.6L11.9 7h6.6A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9z" />
      </svg>
    );
  }

  // 「最近」区豆包式行：小图标（按状态着色）+ 标题，去掉状态/时间副标题
  function recentTaskIconGlyph(status: TaskStatus) {
    switch (status) {
      case "running":
        return (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-3.5-7.1" />
            <path d="M21 4v5h-5" />
          </svg>
        );
      case "waitingApproval":
        return (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v6l4 2" />
          </svg>
        );
      case "failed":
        return (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l10 18H2L12 3z" />
            <path d="M12 10v4" />
            <circle cx="12" cy="17.5" r="0.6" fill="currentColor" stroke="none" />
          </svg>
        );
      case "stopped":
        return (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        );
      case "completed":
      default:
        return (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.5 8.5 0 1 1-3.4-6.8" />
            <path d="M21 4v5h-5" />
            <path d="M10.5 13.5l2 2 4-4.5" />
          </svg>
        );
    }
  }

  function renderRecentTaskRow(task: StoredTask) {
    return (
      <div className="recent-task-row" key={task.id}>
        <button
          className={`recent-task-button ${
            selectedTaskId === task.id ? "selected" : ""
          }`}
          onClick={() => openStoredTask(task)}
          disabled={isBusy}
          title={task.title}
        >
          <span
            className={`task-status-dot status-${task.status}`}
            aria-hidden="true"
          />
          <span className="recent-task-title">{task.title}</span>
        </button>
        <button
          type="button"
          className="management-trigger task-trigger"
          aria-label={`管理对话 ${task.title}`}
          onClick={() =>
            setOpenManagementMenu((currentMenu) =>
              currentMenu === `task:${task.id}` ? null : `task:${task.id}`
            )
          }
        >
          ···
        </button>
        {openManagementMenu === `task:${task.id}` && (
          <div className="management-menu task-menu">
            <button onClick={() => void renameTask(task)}>重命名</button>
            <button
              onClick={() => {
                void exportTask(task.id);
                setOpenManagementMenu(null);
              }}
            >
              导出报告
            </button>
            <button onClick={() => hideTask(task)}>从列表隐藏</button>
            <button className="danger" onClick={() => void deleteTask(task)}>
              删除记录
            </button>
          </div>
        )}
      </div>
    );
  }

  // 「项目」区子项：圈点（按状态着色）+ 标题 + 右侧相对时间，状态/耗时不再显示
  function renderProjectTaskRow(task: StoredTask) {
    return (
      <div className="project-task-row" key={task.id}>
        <button
          className={`project-task-button ${
            selectedTaskId === task.id ? "selected" : ""
          }`}
          onClick={() => openStoredTask(task)}
          disabled={isBusy}
          title={task.title}
        >
          <span
            className={`task-status-dot status-${task.status}`}
            aria-hidden="true"
          />
          <span className="project-task-title">{task.title}</span>
          <span className="project-task-updated">
            {formatRelativeTime(task.updatedAt)}
          </span>
        </button>
        <button
          type="button"
          className="management-trigger task-trigger"
          aria-label={`管理对话 ${task.title}`}
          onClick={() =>
            setOpenManagementMenu((currentMenu) =>
              currentMenu === `task:${task.id}` ? null : `task:${task.id}`
            )
          }
        >
          ···
        </button>
        {openManagementMenu === `task:${task.id}` && (
          <div className="management-menu task-menu">
            <button onClick={() => void renameTask(task)}>重命名</button>
            <button
              onClick={() => {
                void exportTask(task.id);
                setOpenManagementMenu(null);
              }}
            >
              导出报告
            </button>
            <button onClick={() => hideTask(task)}>从列表隐藏</button>
            <button className="danger" onClick={() => void deleteTask(task)}>
              删除记录
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="app-shell">
      <section className="content">
        <aside className="sidebar" data-open={sidebarOpen}>
          <div className="sidebar-primary">
            <div className="sidebar-primary-actions">
              <button
                className="new-task-button"
                onClick={() => void createNewTask()}
                disabled={isBusy}
              >
                <span aria-hidden="true">＋</span>
                新建项目
              </button>
              <button
                type="button"
                className={`search-toggle ${searchOpen ? "selected" : ""}`}
                aria-label="搜索项目和对话"
                title="搜索项目和对话"
                onClick={() => {
                  setSearchOpen((current) => !current);
                  if (searchOpen) setSearchQuery("");
                }}
              >
                ⌕
              </button>
            </div>
            {searchOpen && (
              <div className="sidebar-search">
                <span aria-hidden="true">⌕</span>
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSearchQuery("");
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="搜索项目或对话…"
                  aria-label="搜索项目或对话"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="清空搜索"
                    onClick={() => setSearchQuery("")}
                  >
                    ×
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-scroll">
          <div className="history-section project-history-section">
            <div className="project-list">
              {filteredProjectGroups.length === 0 ? (
                <small>{searchQuery ? "没有匹配结果" : "暂无记录"}</small>
              ) : (
                filteredProjectGroups.map((project) => {
                  const expanded =
                    Boolean(searchQuery.trim()) ||
                    expandedProjectIds.includes(project.id);
                  const current =
                    normalizedProjectPath(workspacePath) === project.path;
                  return (
                    <section
                      className={`project-group ${current ? "current" : ""}`}
                      key={project.id}
                    >
                      <div className="project-group-header">
                        <button
                          type="button"
                          className="project-group-button"
                          onClick={() => toggleProject(project.id)}
                          title={project.path}
                          aria-expanded={expanded}
                        >
                          <span
                            className={`project-icon ${
                              current ? "active" : ""
                            } ${expanded ? "expanded" : ""}`}
                            aria-hidden="true"
                          >
                            {projectIconGlyph()}
                          </span>
                          <span className="project-name">
                            <strong>{project.name}</strong>
                          </span>
                          <span className="project-updated">
                            {(() => {
                              const latest = project.tasks.reduce<string | undefined>(
                                (acc, t) =>
                                  !acc || t.updatedAt.localeCompare(acc) > 0
                                    ? t.updatedAt
                                    : acc,
                                undefined
                              );
                              return formatRelativeTime(latest);
                            })()}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="management-trigger"
                          aria-label={`管理项目 ${project.name}`}
                          onClick={() =>
                            setOpenManagementMenu((currentMenu) =>
                              currentMenu === `project:${project.id}`
                                ? null
                                : `project:${project.id}`
                            )
                          }
                        >
                          ···
                        </button>
                        {openManagementMenu === `project:${project.id}` && (
                          <div className="management-menu project-menu">
                            <button onClick={() => newTaskForProject(project)}>
                              在此项目中新建任务
                            </button>
                            <button
                              onClick={() => {
                                void window.desktop.advisor.revealProject(
                                  project.path
                                );
                                setOpenManagementMenu(null);
                              }}
                            >
                              在访达中显示
                            </button>
                            <button onClick={() => renameProject(project)}>
                              修改显示名称
                            </button>
                            <button
                              className="danger"
                              onClick={() => void deleteProject(project)}
                            >
                              删除项目
                            </button>
                          </div>
                        )}
                      </div>
                      {expanded && (
                        <div className="project-task-list">
                          {project.tasks.map((task) => renderProjectTaskRow(task))}
                        </div>
                      )}
                    </section>
                  );
                })
              )}
            </div>
            {exportNotice && <small className="export-notice">{exportNotice}</small>}
          </div>
          <div className="history-section recent-history-section">
            <div className="project-section-heading">
              <span className="section-label">最近对话</span>
              <button
                type="button"
                className="section-add-button"
                aria-label="新建对话"
                title="新建对话"
                disabled={isBusy}
                onClick={() => void createNewConversation()}
              >
                <span aria-hidden="true">＋</span>
              </button>
            </div>
            <div className="project-list recent-list">
              {filteredRecentTasks.length === 0 ? (
                searchQuery ? <small>没有匹配结果</small> : null
              ) : (
                filteredRecentTasks.map((task) => renderRecentTaskRow(task))
              )}
            </div>
          </div>
          </div>
          <footer className="sidebar-footer">
            <button
              className="personalization-button"
              onClick={() => setLinduoPreferenceOpen(true)}
              disabled={isBusy}
            >
              <span className="personalization-avatar" aria-hidden="true">
                DS
              </span>
              <span>个性化</span>
              <span className="personalization-settings" title="设置" aria-label="设置">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </span>
            </button>
          </footer>
        </aside>

        <section className="chat-panel">
          {threadResetNotice && (
            <div className="thread-reset-notice" role="status">
              <span className="thread-reset-notice-icon" aria-hidden="true">
                ↻
              </span>
              <span>{threadResetNotice}</span>
            </div>
          )}

          <div
            className="message-list"
            ref={messageListRef}
            onScroll={handleMessageListScroll}
          >
            {messages.length === 0 ? (
              <div className="empty-state">
                <span>⌁</span>
                <h3>
                  {workspacePath
                    ? "描述任务，开始执行"
                    : "选择项目，然后开始任务"}
                </h3>
                <p>
                  {workspacePath
                    ? `当前项目：${selectedProjectName}`
                    : "API Key 不会进入渲染进程。"}
                </p>
                {workspacePath && (
                  <ul className="prompt-suggestions" aria-label="推荐任务">
                    {promptSuggestions.map((suggestion) => (
                      <li key={suggestion.id}>
                        <button
                          type="button"
                          className="prompt-suggestion"
                          onClick={() => {
                            setDraft(suggestion.body);
                            draftRef.current?.focus();
                          }}
                          title="填入到对话框并可直接编辑"
                        >
                          <strong>{suggestion.title}</strong>
                          <span>{suggestion.body}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === "user";
                const isEditing =
                  messageEdit &&
                  message.id === `${messageEdit.sourceRequestId}:user`;

                // Qoder 风格：user 提问框不渲染「你」label，日期/复制/编辑按钮移动到 message 框外下方右侧
                if (isUser && !isEditing) {
                  return (
                    <Fragment key={message.id}>
                      <article className="message user">
                        {message.attachments &&
                          message.attachments.length > 0 && (
                            <MessageImages
                              attachments={message.attachments}
                              onOpen={(index) =>
                                void openMessageImage(
                                  message.attachments!,
                                  index
                                )
                              }
                            />
                          )}
                        {message.activities &&
                          message.activities.length > 0 && (
                            <ExecutionLog
                              messageId={message.id}
                              activities={message.activities}
                              taskStatus={message.taskStatus}
                            />
                          )}
                        <p className="answer-text answer-user">
                          {message.text}
                        </p>
                      </article>
                      <div className="message-actions message-actions-outside">
                        <time dateTime={message.createdAt}>
                          {formatMessageTime(message.createdAt)}
                        </time>
                        <button
                          type="button"
                          aria-label="复制消息"
                          title="复制"
                          onClick={() => void copyMessage(message)}
                        >
                          {copiedMessageId === message.id ? (
                            <span className="message-action-label">已复制</span>
                          ) : (
                            <svg
                              viewBox="0 0 20 20"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <rect
                                x="7.5"
                                y="7.5"
                                width="9"
                                height="10"
                                rx="1.6"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M5.5 12.5h-1A1.5 1.5 0 0 1 3 11V4.5A1.5 1.5 0 0 1 4.5 3H11a1.5 1.5 0 0 1 1.5 1.5v1"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label="编辑消息"
                          title={
                            isBusy
                              ? "请先停止当前任务"
                              : message.turnId
                                ? "编辑并重新执行"
                                : "此历史消息暂不支持编辑"
                          }
                          disabled={isBusy || !message.turnId}
                          onClick={() => void beginMessageEdit(message)}
                        >
                          <svg
                            viewBox="0 0 20 20"
                            aria-hidden="true"
                            focusable="false"
                          >
                            <path
                              d="M3.5 14.5V16.5h2L15 7l-2-2L3.5 14.5Z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.4"
                              strokeLinejoin="round"
                            />
                            <path
                              d="m12 4 1.6-1.6a1.4 1.4 0 0 1 2 2L14 6"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                        {message.branchOptions &&
                          message.branchOptions.length > 1 && (
                            <span className="message-branch-switcher">
                              <button
                                type="button"
                                aria-label="上一个消息版本"
                                disabled={isBusy}
                                onClick={() => {
                                  const index = Math.max(
                                    0,
                                    (message.activeBranchIndex ?? 0) - 1
                                  );
                                  void selectMessageBranch(
                                    message.branchOptions![index].id
                                  );
                                }}
                              >
                                ‹
                              </button>
                              <span>
                                {(message.activeBranchIndex ?? 0) + 1} /{" "}
                                {message.branchOptions.length}
                              </span>
                              <button
                                type="button"
                                aria-label="下一个消息版本"
                                disabled={isBusy}
                                onClick={() => {
                                  const index = Math.min(
                                    message.branchOptions!.length - 1,
                                    (message.activeBranchIndex ?? 0) + 1
                                  );
                                  void selectMessageBranch(
                                    message.branchOptions![index].id
                                  );
                                }}
                              >
                                ›
                              </button>
                            </span>
                          )}
                      </div>
                    </Fragment>
                  );
                }

                return (
                  <article
                    key={message.id}
                    className={`message ${message.role}`}
                  >
                    {!isUser && (
                      <div className="message-label">DeepSeek</div>
                    )}
                    {message.role === "assistant" && message.taskStatus && (
                      <div
                        className={`task-state ${message.taskStatus.status}`}
                        role="status"
                      >
                        <span className="task-state-dot" />
                        <div>
                          <strong>{message.taskStatus.label}</strong>
                          {(message.taskStatus.detail ||
                            message.taskStatus.pendingApprovalCount > 0) && (
                            <small>
                              {message.taskStatus.detail ||
                                `${message.taskStatus.pendingApprovalCount} 项操作等待处理`}
                            </small>
                          )}
                        </div>
                      </div>
                    )}
                    {isEditing ? (
                      <form
                        className="message-editor"
                        onSubmit={submitMessageEdit}
                      >
                        {messageEdit.attachments.length > 0 && (
                          <div className="edit-image-list">
                            {messageEdit.attachments.map((attachment) => {
                              const isDocument =
                                (attachment.kind ?? "image") === "document";
                              return (
                                <figure
                                  key={attachment.id}
                                  className={
                                    isDocument
                                      ? "attachment-document"
                                      : "attachment-image"
                                  }
                                >
                                  {isDocument ? (
                                    <div
                                      className="document-chip"
                                      aria-hidden="true"
                                    >
                                      <span className="document-icon">📄</span>
                                      <span className="document-label">
                                        文档
                                      </span>
                                    </div>
                                  ) : (
                                    <img
                                      src={attachment.previewUrl}
                                      alt={attachment.fileName}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    aria-label={`删除附件 ${attachment.fileName}`}
                                    onClick={() =>
                                      void removeEditAttachment(attachment.id)
                                    }
                                  >
                                    ×
                                  </button>
                                </figure>
                              );
                            })}
                          </div>
                        )}
                        <textarea
                          aria-label="编辑消息内容"
                          value={messageEdit.text}
                          onChange={(event) =>
                            setMessageEdit((current) =>
                              current
                                ? { ...current, text: event.target.value }
                                : current
                            )
                          }
                          onPaste={(event) => {
                            const files = Array.from(
                              event.clipboardData.files
                            );
                            const hasImage = files.some((file) =>
                              file.type.startsWith("image/")
                            );
                            const hasDocument = files.some((file) =>
                              isDocumentFile(file)
                            );
                            if (!hasImage && !hasDocument) return;
                            event.preventDefault();
                            void addEditFiles(files);
                          }}
                        />
                        <div className="message-editor-footer">
                          <label
                            className="edit-image-add"
                            data-tip="上传本地图片或文档（png/jpg/webp/pdf/docx/txt/md）"
                            title="上传本地图片或文档（png/jpg/webp/pdf/docx/txt/md）"
                          >
                            <span aria-hidden="true">📎</span>
                            上传
                            <input
                              type="file"
                              accept="image/*,.pdf,.docx,.doc,.rtf,.txt,.md"
                              multiple
                              onChange={(event) => {
                                void addEditFiles(
                                  Array.from(event.target.files ?? [])
                                );
                                event.currentTarget.value = "";
                              }}
                            />
                          </label>
                          <span />
                          <button
                            type="button"
                            onClick={() => void cancelMessageEdit()}
                          >
                            取消
                          </button>
                          <button type="submit" className="primary">
                            保存并重新执行
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        {message.attachments &&
                          message.attachments.length > 0 && (
                            <MessageImages
                              attachments={message.attachments}
                              onOpen={(index) =>
                                void openMessageImage(
                                  message.attachments!,
                                  index
                                )
                              }
                            />
                          )}
                        {message.activities &&
                          message.activities.length > 0 && (
                            <ExecutionLog
                              messageId={message.id}
                              activities={message.activities}
                              taskStatus={message.taskStatus}
                            />
                          )}
                        {message.role === "user" ? (
                          <p className="answer-text answer-user">
                            {message.text}
                          </p>
                        ) : message.state === "streaming" ? (
                          <p className="answer-text answer-streaming">
                            {message.text ? (
                              <>
                                {message.text}
                                <span
                                  className="streaming-cursor"
                                  aria-hidden="true"
                                >
                                  ▍
                                </span>
                              </>
                            ) : (
                              <span
                                className="thinking-dots"
                                aria-label="AI 正在思考"
                              >
                                <span aria-hidden="true" />
                                <span aria-hidden="true" />
                                <span aria-hidden="true" />
                                <span className="thinking-dots-label">
                                  思考中
                                </span>
                              </span>
                            )}
                          </p>
                        ) : (
                          <div className="answer-text answer-rendered">
                            <AIMessageContent
                              content={message.text || "任务完成。"}
                              tone="answer"
                              feedback={{
                                currentRating: messageFeedback[message.id],
                                isBusy,
                                onRerun: () => rerunMessage(message),
                                onRate: (rating) => rateMessage(message, rating),
                              }}
                              workspacePath={workspacePath}
                              onImageClick={(info) => setLightboxImage(info)}
                            />
                          </div>
                        )}
                      </>
                    )}
                    {message.state === "stopped" && (
                      <div className="message-recovery" role="status">
                        <span
                          className="message-recovery-icon"
                          aria-hidden="true"
                        >
                          ⏸
                        </span>
                        <span>任务已停止，你可以点重试继续生成。</span>
                        <button
                          type="button"
                          className="message-recovery-action"
                          onClick={() => rerunMessage(message)}
                          disabled={isBusy}
                        >
                          继续生成
                        </button>
                      </div>
                    )}
                    {message.state === "error" && (
                      <div
                        className="message-recovery message-recovery-error"
                        role="alert"
                      >
                        <span
                          className="message-recovery-icon"
                          aria-hidden="true"
                        >
                          ⚠
                        </span>
                        <span>
                          生成失败：{message.text || "未知错误"}
                        </span>
                        <button
                          type="button"
                          className="message-recovery-action"
                          onClick={() => rerunMessage(message)}
                          disabled={isBusy}
                        >
                          重试
                        </button>
                      </div>
                    )}
                    {message.role === "assistant" &&
                      !messageEdit &&
                      message.state !== "streaming" &&
                      (() => {
                        const sources = parseSources(message.text || "");
                        if (sources.length === 0) return null;
                        return (
                          <div className="message-sources" role="list">
                            <header>
                              <span className="message-sources-title">
                                <svg
                                  viewBox="0 0 20 20"
                                  aria-hidden="true"
                                  focusable="false"
                                >
                                  <path
                                    d="M9 4.5H5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 5 15.5h10a1.5 1.5 0 0 0 1.5-1.5V11M11 4.5h5m0 0v5m0-5L9.5 11"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                                参考来源
                              </span>
                              <span className="message-sources-count">
                                {sources.length} 条
                              </span>
                            </header>
                            <ol>
                              {sources.map((source, index) => (
                                <li
                                  key={`${index}-${source.url ?? source.title}`}
                                  role="listitem"
                                >
                                  <span className="message-sources-index">
                                    {index + 1}
                                  </span>
                                  {source.url ? (
                                    <a
                                      href={source.url}
                                      target="_blank"
                                      rel="noreferrer noopener"
                                      className="message-sources-link"
                                    >
                                      <span className="message-sources-link-title">
                                        {source.title}
                                      </span>
                                      {source.snippet && (
                                        <span className="message-sources-link-snippet">
                                          {source.snippet}
                                        </span>
                                      )}
                                      <span className="message-sources-link-host">
                                        {(() => {
                                          try {
                                            return new URL(source.url).hostname;
                                          } catch {
                                            return source.url;
                                          }
                                        })()}
                                      </span>
                                    </a>
                                  ) : (
                                    <span className="message-sources-link">
                                      <span className="message-sources-link-title">
                                        {source.title}
                                      </span>
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ol>
                          </div>
                        );
                      })()}
                  </article>
                );
              })
            )}
            {!autoFollow && messages.length > 0 && (
              <button
                type="button"
                className="message-scroll-to-latest"
                aria-label="跳转到最新消息"
                title="跳转到最新消息"
                onClick={() => scrollToLatest()}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path
                    d="M10 3.5v10.4m0 0l-4.2-4.2M10 13.9l4.2-4.2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {pendingNewCount > 0 && (
                  <span className="message-scroll-to-latest-badge">
                    {pendingNewCount}
                  </span>
                )}
              </button>
            )}
          </div>

          <form
            className={`composer ${dragActive ? "drag-active" : ""}`}
            onSubmit={submit}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) setDragActive(false);
            }}
            onDrop={handleDrop}
          >
            {/* unavailable 模式完全静默：不显示错误横幅，受限隔离执行器状态仅在设置页可见 */}
            {approvals.length > 0 && (
              <section className="approval-panel">
                <div className="approval-heading">
                  <span className="approval-icon" aria-hidden="true">
                    !
                  </span>
                  <div>
                    <h3>{approvals[0].title}</h3>
                    <p className="approval-preview" title={approvalPreview(approvals[0])}>
                      {approvalPreview(approvals[0])}
                    </p>
                  </div>
                  <span className="approval-count">
                    {approvals.length} 项待处理
                  </span>
                </div>
                <div className="approval-footer">
                  <details className="approval-details">
                    <summary>查看详情</summary>
                    <div>
                      {approvals[0].cwd && (
                        <p className="approval-meta">目录：{approvals[0].cwd}</p>
                      )}
                      {approvals[0].reason && (
                        <p className="approval-meta">原因：{approvals[0].reason}</p>
                      )}
                      {(approvals[0].diff || approvals[0].detail) && (
                        <pre className="approval-diff">
                          {approvals[0].diff || approvals[0].detail}
                        </pre>
                      )}
                    </div>
                  </details>
                  <div className="approval-actions">
                    <button
                      type="button"
                      className="approval-deny"
                      onClick={() => resolveApproval(approvals[0].id, "decline")}
                    >
                      拒绝
                    </button>
                    {approvals[0].allowRemember && (
                      <button
                        type="button"
                        className="approval-session"
                        onClick={() =>
                          resolveApproval(approvals[0].id, "acceptForSession")
                        }
                      >
                        本任务记住
                      </button>
                    )}
                    <button
                      type="button"
                      className="approval-accept"
                      onClick={() => resolveApproval(approvals[0].id, "accept")}
                    >
                      继续
                    </button>
                  </div>
                </div>
              </section>
            )}
            {attachments.length > 0 && (
              <div className="attachment-grid">
                {attachments.map((attachment) => {
                  const isDocument =
                    (attachment.kind ?? "image") === "document";
                  return (
                    <figure
                      key={attachment.id}
                      className={
                        isDocument ? "attachment-document" : "attachment-image"
                      }
                    >
                      {isDocument ? (
                        <div className="document-chip" aria-hidden="true">
                          <span className="document-icon">📄</span>
                          <span className="document-label">文档</span>
                        </div>
                      ) : (
                        <img
                          src={attachment.previewUrl}
                          alt={attachment.fileName}
                        />
                      )}
                      <figcaption title={attachment.fileName}>
                        <span className="attachment-name">
                          {attachment.fileName}
                        </span>
                        <span className="attachment-size">
                          {formatBytes(attachment.size)}
                        </span>
                      </figcaption>
                      <button
                        type="button"
                        aria-label={`删除附件 ${attachment.fileName}`}
                        onClick={() => removeAttachment(attachment.id)}
                      >
                        ×
                      </button>
                    </figure>
                  );
                })}
              </div>
            )}
            {imageError && <p className="image-error">{imageError}</p>}
            {attachmentError && <p className="image-error">{attachmentError}</p>}
            <textarea
              ref={draftRef}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                isBusy
                  ? "补充当前执行要求…"
                  : workspacePath
                  ? "输入你的任务或选择下面的员工开始…"
                  : "请先选择一个项目目录"
              }
              disabled={!workspacePath}
              onPaste={isBusy ? undefined : handlePaste}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <div className="composer-footer">
              <div className="composer-tools">
                <button
                  type="button"
                  className="image-button"
                  onClick={() => void chooseAttachments()}
                  disabled={isBusy || model.startsWith("linduo:")}
                  data-tip={
                    model.startsWith("linduo:")
                      ? "Linduo 模型暂不支持视觉，Vision 功能将在 M4 启用"
                      : "上传本地图片或文档（png/jpg/webp/pdf/docx/txt/md）"
                  }
                  title={
                    model.startsWith("linduo:")
                      ? "Linduo 模型暂不支持视觉，Vision 功能将在 M4 启用"
                      : "上传本地图片或文档（png/jpg/webp/pdf/docx/txt/md）"
                  }
                >
                  <span aria-hidden="true">📎</span>
                  上传
                </button>
                <small>
                  {attachmentSessionId
                    ? "附件已保存"
                    : "可拖放或粘贴图片与文档"}
                </small>
                <small className="composer-hint-shortcut">
                  Enter 发送 · Shift + Enter 换行
                </small>
              </div>
              <div className="composer-footer-pickers">
                <div
                  className={`composer-permission-picker ${
                    permissionMenuOpen ? "open" : ""
                  }`}
                  ref={permissionMenuRef}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setPermissionMenuOpen(false);
                  }}
                >
                  {permissionMenuOpen && (
                    <div
                      className="permission-menu"
                      role="menu"
                      aria-label="选择访问权限"
                    >
                      <span>如何批准 DeepSeek 操作？</span>
                      {permissionOptions.map((option) => (
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={permissionMode === option.id}
                          key={option.id}
                          onClick={() => selectPreferredPermission(option.id)}
                        >
                          <span className="permission-menu-check" aria-hidden="true">
                            {permissionMode === option.id ? "✓" : ""}
                          </span>
                          <span>
                            <strong>{option.name}</strong>
                            <small>{option.hint}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className={`composer-permission-button ${
                      permissionMode === "fullAccess" ? "danger" : ""
                    }`}
                    disabled={isBusy}
                    aria-haspopup="menu"
                    aria-expanded={permissionMenuOpen}
                    title="选择如何批准 DeepSeek 操作"
                    onClick={() => {
                      setModelMenuOpen(false);
                      setPermissionMenuOpen((current) => !current);
                    }}
                  >
                    <span aria-hidden="true">!</span>
                    <span>{selectedPermission.name}</span>
                    <span aria-hidden="true">⌄</span>
                  </button>
                </div>
                <div
                  className={`composer-model-picker ${
                    modelMenuOpen ? "open" : ""
                  }`}
                  ref={modelMenuRef}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setModelMenuOpen(false);
                  }}
                >
                  {modelMenuOpen && (
                    <div
                      className="model-menu"
                      role="menu"
                      aria-label="选择推理模型"
                    >
                      {/* R-2:分组 — Codex 模型(顶部,兜底) + Linduo 模型(底部,零度API) */}
                      <div className="model-menu-group-label">Codex 模型</div>
                      {modelOptions.filter((o) => !o.isLinduo).map((option) => (
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={model === option.id}
                          key={option.id}
                          onClick={() => selectPreferredModel(option.id)}
                        >
                          <span
                            className="model-menu-check"
                            aria-hidden="true"
                          >
                            {model === option.id ? "✓" : ""}
                          </span>
                          <span>
                            <strong>{option.name}</strong>
                            <small>{option.hint}</small>
                          </span>
                        </button>
                      ))}
                      <div className="model-menu-group-label">Linduo 模型(经零度API)</div>
                      {modelOptions.filter((o) => o.isLinduo).map((option) => (
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={model === option.id}
                          key={option.id}
                          onClick={() => selectPreferredModel(option.id)}
                        >
                          <span
                            className="model-menu-check"
                            aria-hidden="true"
                          >
                            {model === option.id ? "✓" : ""}
                          </span>
                          <span>
                            <strong>{option.name}</strong>
                            <small className="linduo-hint">{option.hint}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className="composer-model-button"
                    disabled={isBusy}
                    aria-haspopup="menu"
                    aria-expanded={modelMenuOpen}
                    title="选择推理模型"
                    onClick={() => {
                      setPermissionMenuOpen(false);
                      setModelMenuOpen((current) => !current);
                    }}
                  >
                    <span>{selectedModel.name}</span>
                    <small>{selectedModel.hint}</small>
                    <span aria-hidden="true">⌄</span>
                  </button>
                </div>
              </div>
              <div className="composer-submit">
                {isBusy ? (
                  <>
                    <button
                      type="submit"
                      className="send-button steer-button"
                      disabled={!draft.trim()}
                      aria-label="补充执行要求"
                      title="补充到当前执行"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="stop-button"
                      onClick={stop}
                      aria-label="停止任务"
                      title="停止任务"
                    >
                      ■
                    </button>
                  </>
                ) : (
                  <button
                    type="submit"
                    className="send-button"
                    disabled={!workspacePath || !draft.trim()}
                    aria-label="发送"
                    title="发送"
                  >
                    发送
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>
      </section>
      {personalizationOpen && personalizationDraft && (
        <div
          className="settings-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) {
              setPersonalizationOpen(false);
            }
          }}
        >
          <section
            className="personalization-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="personalization-title"
          >
            <header>
              <div>
                <span className="eyebrow">DeepSeek Codex</span>
                <h2 id="personalization-title">个性化</h2>
              </div>
              <button
                type="button"
                className="dialog-close"
                onClick={() => setPersonalizationOpen(false)}
                aria-label="关闭个性化设置"
              >
                ×
              </button>
            </header>

            <label className="settings-field">
              <span>个性</span>
              <small>选择 DeepSeek 回复和协作时的默认风格</small>
              <select
                value={personalizationDraft.personality}
                onChange={(event) =>
                  setPersonalizationDraft({
                    ...personalizationDraft,
                    personality: event.target
                      .value as PersonalizationSettings["personality"]
                  })
                }
              >
                <option value="pragmatic">务实</option>
                <option value="concise">简洁</option>
                <option value="friendly">友好</option>
                <option value="professional">专业</option>
              </select>
            </label>

            <label className="settings-field custom-instructions">
              <span>自定义指令</span>
              <small>应用于此应用中的所有新任务</small>
              <textarea
                value={personalizationDraft.customInstructions}
                onChange={(event) =>
                  setPersonalizationDraft({
                    ...personalizationDraft,
                    customInstructions: event.target.value
                  })
                }
                placeholder="例如：先检查现有文件；只做与当前任务直接相关的修改。"
              />
            </label>

            <div className="memory-settings">
              <div className="memory-heading">
                <div>
                  <h3>记忆</h3>
                  <p>从同一项目的已完成任务中提取相关上下文。</p>
                </div>
                <span>{personalization?.memoryCount ?? 0} 条</span>
              </div>
              <label className="toggle-row">
                <div>
                  <strong>启用记忆</strong>
                  <small>把相关历史任务带入新的 DeepSeek 任务</small>
                </div>
                <input
                  type="checkbox"
                  checked={personalizationDraft.memoryEnabled}
                  onChange={(event) =>
                    setPersonalizationDraft({
                      ...personalizationDraft,
                      memoryEnabled: event.target.checked
                    })
                  }
                />
              </label>
              <label className="toggle-row">
                <div>
                  <strong>允许工具结果参与记忆</strong>
                  <small>保存命令、文件和验证步骤的摘要，不保存密钥</small>
                </div>
                <input
                  type="checkbox"
                  checked={personalizationDraft.toolMemoryEnabled}
                  disabled={!personalizationDraft.memoryEnabled}
                  onChange={(event) =>
                    setPersonalizationDraft({
                      ...personalizationDraft,
                      toolMemoryEnabled: event.target.checked
                    })
                  }
                />
              </label>
              <div className="reset-row">
                <div>
                  <strong>重置记忆</strong>
                  <small>清除记忆基线，但保留历史任务记录</small>
                </div>
                <button type="button" onClick={resetMemory}>
                  重置
                </button>
              </div>
            </div>

            <footer>
              <span>{personalizationNotice}</span>
              <div>
                <button
                  type="button"
                  className="dialog-cancel"
                  onClick={() => setPersonalizationOpen(false)}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="dialog-save"
                  onClick={savePersonalization}
                >
                  保存
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}
      {shortcutsOpen && (
        <div
          className="shortcuts-backdrop"
          role="presentation"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="快捷键面板"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h3>快捷键</h3>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setShortcutsOpen(false)}
              >
                ×
              </button>
            </header>
            <ul>
              <li>
                <span className="shortcut-keys">
                  <kbd>{isMac ? "⌘" : "Ctrl"}</kbd>
                  <kbd>/</kbd>
                </span>
                <span>打开 / 关闭快捷键面板</span>
              </li>
              <li>
                <span className="shortcut-keys">
                  <kbd>{isMac ? "⌘" : "Ctrl"}</kbd>
                  <kbd>Enter</kbd>
                </span>
                <span>发送消息</span>
              </li>
              <li>
                <span className="shortcut-keys">
                  <kbd>Shift</kbd>
                  <kbd>Enter</kbd>
                </span>
                <span>换行</span>
              </li>
              <li>
                <span className="shortcut-keys">
                  <kbd>Esc</kbd>
                </span>
                <span>取消编辑 / 关闭弹窗</span>
              </li>
              <li>
                <span className="shortcut-keys">
                  <kbd>{isMac ? "⌘" : "Ctrl"}</kbd>
                  <kbd>K</kbd>
                </span>
                <span>聚焦到 Composer</span>
              </li>
            </ul>
            <footer>
              <small>提示：发送中可输入补充指令并回车（steer 模式）。</small>
            </footer>
          </div>
        </div>
      )}
      {lightboxImage && (
        <div
          className="lightbox-image-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setLightboxImage(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setLightboxImage(null)
          }}
          tabIndex={-1}
        >
          <figure
            className="lightbox-image-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`查看图片 ${lightboxImage.fileName}`}
          >
            <img src={lightboxImage.url} alt={lightboxImage.fileName} />
            <figcaption>
              <span>{lightboxImage.fileName}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="关闭大图预览"
              >
                ×
              </button>
            </figcaption>
          </figure>
        </div>
      )}
      {imagePreview && (
        <div
          className="image-preview-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setImagePreview(null);
          }}
        >
          <section
            className="image-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="查看图片"
          >
            <header>
              <strong>
                {imagePreview.attachments[imagePreview.index]?.fileName}
              </strong>
              <div className="image-preview-header-actions">
                {imagePreview.analysisLoading ? (
                  <span className="image-analysis-status pending">图片分析中…</span>
                ) : imagePreview.analysis?.success ? (
                  <span className="image-analysis-status complete">
                    图片分析完成
                  </span>
                ) : (
                  <span className="image-analysis-status unavailable">
                    图片分析不可用
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  aria-label="关闭图片预览"
                >
                  ×
                </button>
              </div>
            </header>
            <div className="image-analysis-toolbar">
              <span>
                {imagePreview.analysis?.annotations.length
                  ? `检测到 ${imagePreview.analysis.annotations.length} 个红绿标注框`
                  : imagePreview.analysisLoading
                    ? "正在读取标注位置"
                    : "未检测到红绿标注框"}
              </span>
              <button
                type="button"
                disabled={
                  imagePreview.analysisLoading ||
                  !imagePreview.analysis?.annotations.length
                }
                aria-pressed={imagePreview.showAnnotations}
                onClick={() =>
                  setImagePreview((current) =>
                    current
                      ? {
                          ...current,
                          showAnnotations: !current.showAnnotations
                        }
                      : current
                  )
                }
              >
                {imagePreview.showAnnotations ? "隐藏识别框" : "显示识别框"}
              </button>
            </div>
            <div className="image-preview-stage">
              {imagePreview.url ? (
                <div className="image-preview-canvas">
                  <img
                    src={imagePreview.url}
                    alt={
                      imagePreview.attachments[imagePreview.index]?.fileName ??
                      "图片预览"
                    }
                  />
                  {imagePreview.showAnnotations &&
                    imagePreview.analysis?.annotations.map(
                      (annotation, annotationIndex) => (
                        <div
                          className={`image-annotation-box ${annotation.color}`}
                          key={`${annotation.color}-${annotationIndex}`}
                          style={{
                            left: `${annotation.x * 100}%`,
                            top: `${
                              (1 - annotation.y - annotation.height) * 100
                            }%`,
                            width: `${annotation.width * 100}%`,
                            height: `${annotation.height * 100}%`
                          }}
                        >
                          <span>
                            {annotation.color === "red" ? "红框" : "绿框"} ·{" "}
                            {Math.round(annotation.confidence * 100)}%
                            {annotation.enclosedText[0]
                              ? ` · ${annotation.enclosedText[0]}`
                              : ""}
                          </span>
                        </div>
                      )
                    )}
                </div>
              ) : imagePreview.error ? (
                <p>{imagePreview.error}</p>
              ) : (
                <p>正在加载图片…</p>
              )}
            </div>
            {imagePreview.attachments.length > 1 && (
              <footer>
                <button
                  type="button"
                  onClick={() => stepImagePreview(-1)}
                  aria-label="上一张图片"
                >
                  ‹
                </button>
                <span>
                  {imagePreview.index + 1} / {imagePreview.attachments.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepImagePreview(1)}
                  aria-label="下一张图片"
                >
                  ›
                </button>
              </footer>
            )}
          </section>
        </div>
      )}
      {linduoPreferenceOpen && (
        <LinduoPreferenceModal
          onClose={() => setLinduoPreferenceOpen(false)}
          onChanged={() => {
            // 重新拉下拉 + 默认模型
            void loadPreferredModel()
          }}
        />
      )}
    </main>
  );
}


function MessageImages({
  attachments,
  onOpen
}: {
  attachments: AttachmentRecord[];
  onOpen: (index: number) => void;
}) {
  const visible = attachments.slice(0, 4);
  return (
    <div className="message-images">
      {visible.map((attachment, index) => {
        const overflow = index === 3 && attachments.length > 4;
        return (
          <button
            type="button"
            className={`message-image-button ${
              attachment.available === false ? "unavailable" : ""
            }`}
            key={attachment.id}
            onClick={() => onOpen(index)}
            title={
              attachment.available === false
                ? `${attachment.fileName}（图片已不可用）`
                : attachment.fileName
            }
          >
            {attachment.available === false ? (
              <span>图片已不可用</span>
            ) : (
              <img src={attachment.previewUrl} alt={attachment.fileName} />
            )}
            {overflow && (
              <strong aria-label={`还有 ${attachments.length - 3} 张图片`}>
                +{attachments.length - 3}
              </strong>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ExecutionLog({
  messageId,
  activities,
  taskStatus
}: {
  messageId: string;
  activities: NonNullable<Message["activities"]>;
  taskStatus?: MessageTaskStatus;
}) {
  const warnings = activities.filter(
    (activity) => activity.kind === "warning" || activity.kind === "error"
  ).length;
  const summary =
    taskStatus?.status === "running"
      ? "正在执行"
      : taskStatus?.status === "waitingApproval"
        ? "执行已暂停"
        : "执行过程";

  return (
    <details
      className={`execution-log ${warnings > 0 ? "has-warning" : ""}`}
      open={taskStatus?.status === "failed"}
    >
      <summary>
        <span className="execution-chevron" aria-hidden="true">
          ›
        </span>
        <span>{summary}</span>
        {warnings > 0 && <small>{warnings} 项需注意</small>}
      </summary>
      <div className="activity-list">
        {activities.map((activity, index) => (
          <details
            key={`${messageId}:activity:${index}`}
            className={`activity ${activity.kind}`}
            open={activity.kind === "error"}
          >
            <summary>
              <span>{activity.title}</span>
              {activity.state && <small>{activity.state}</small>}
            </summary>
            {activity.detail && <pre>{activity.detail}</pre>}
          </details>
        ))}
      </div>
    </details>
  );
}

function restoreConversationMessages(task: StoredTask): Message[] | null {
  const visibleEvents = visibleTaskEvents(task);
  if (!visibleEvents.some((event) => event.type === "userMessage")) return null;
  const messages: Message[] = [];
  const assistants = new Map<string, Message>();
  const users = new Map<string, Message>();
  for (const event of visibleEvents) {
    const payload = event.payload as Record<string, unknown>;
    const requestId =
      typeof payload.requestId === "string" ? payload.requestId : task.id;
    if (event.type === "userMessage") {
      messages.push({
        id: `${requestId}:user`,
        role: "user",
        text: typeof payload.text === "string" ? payload.text : "",
        createdAt: event.at,
        branchId:
          typeof payload.branchId === "string" ? payload.branchId : "main",
        replacesRequestId:
          typeof payload.replacesRequestId === "string"
            ? payload.replacesRequestId
            : undefined
      });
      users.set(requestId, messages[messages.length - 1]);
      const assistant: Message = {
        id: requestId,
        role: "assistant",
        text: "",
        activities: []
      };
      assistants.set(requestId, assistant);
      messages.push(assistant);
      continue;
    }
    const assistant = assistants.get(requestId);
    if (!assistant) continue;
    if (event.type === "turnStarted" && typeof payload.turnId === "string") {
      assistant.turnId = payload.turnId;
      const user = users.get(requestId);
      if (user) user.turnId = payload.turnId;
    } else if (event.type === "delta" && typeof payload.text === "string") {
      assistant.text += payload.text;
    } else if (event.type === "activity" && payload.activity) {
      const activity =
        payload.activity as NonNullable<Message["activities"]>[number];
      assistant.activities?.push(activity);
      if (
        activity.title === "Codex 回合已开始" &&
        typeof activity.detail === "string"
      ) {
        assistant.turnId = activity.detail;
        const user = users.get(requestId);
        if (user) user.turnId = activity.detail;
      }
    } else if (
      event.type === "taskStatus" &&
      typeof payload.status === "string" &&
      typeof payload.label === "string"
    ) {
      assistant.taskStatus = {
        status: payload.status as TaskStatus,
        label: payload.label,
        detail: typeof payload.detail === "string" ? payload.detail : undefined,
        pendingApprovalCount:
          typeof payload.pendingApprovalCount === "number"
            ? payload.pendingApprovalCount
            : 0
      };
    } else if (event.type === "error" && typeof payload.message === "string") {
      assistant.text = payload.message;
      assistant.state = "error";
    } else if (event.type === "stopped") {
      assistant.state = "stopped";
    }
  }
  for (const assistant of assistants.values()) {
    if (!assistant.text) assistant.text = "该回合没有最终回复。";
  }
  attachBranchOptions(messages, task);
  return messages;
}

function visibleTaskEvents(task: StoredTask) {
  const branches = task.branches ?? [
    {
      id: "main",
      threadId: task.codexThreadId,
      createdAt: task.createdAt
    }
  ];
  const byId = new Map(branches.map((branch) => [branch.id, branch]));
  const eventsFor = (
    branchId: string,
    seen = new Set<string>()
  ): StoredTask["events"] => {
    if (seen.has(branchId)) return [];
    seen.add(branchId);
    const branch = byId.get(branchId);
    const own = task.events.filter((event) => {
      const payload = event.payload as Record<string, unknown>;
      return (typeof payload.branchId === "string" ? payload.branchId : "main") === branchId;
    });
    if (!branch?.parentBranchId || !branch.forkRequestId) return own;
    const parent = eventsFor(branch.parentBranchId, seen);
    const cutoff = parent.findIndex((event) => {
      const payload = event.payload as Record<string, unknown>;
      return (
        event.type === "userMessage" &&
        payload.requestId === branch.forkRequestId
      );
    });
    return [...(cutoff >= 0 ? parent.slice(0, cutoff) : parent), ...own];
  };
  return eventsFor(task.activeBranchId ?? "main");
}

function attachBranchOptions(messages: Message[], task: StoredTask) {
  const branches = task.branches ?? [];
  if (branches.length < 2) return;
  for (const message of messages) {
    if (message.role !== "user" || !message.id.endsWith(":user")) continue;
    const requestId = message.id.slice(0, -":user".length);
    const anchor = message.replacesRequestId ?? requestId;
    const derived = branches.filter((branch) => branch.forkRequestId === anchor);
    if (derived.length === 0) continue;
    const parentId = derived[0].parentBranchId ?? "main";
    const options = [
      { id: parentId, label: "原版本" },
      ...derived.map((branch, index) => ({
        id: branch.id,
        label: `编辑版本 ${index + 1}`
      }))
    ];
    message.branchOptions = options;
    message.activeBranchIndex = Math.max(
      0,
      options.findIndex((option) => option.id === (task.activeBranchId ?? "main"))
    );
  }
}

function formatMessageTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  // Qoder 风格：完整年月日 + 时分，例如 "2026-08-25 01:06"
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

/**
 * 把字节数格式化为 "1.2 MB" / "832 KB" / "12 B"，供附件 chip 显示文件大小。
 * 用 1024 进制，与 macOS Finder / 系统文件属性保持一致。
 */
function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const power = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, power);
  const fractionDigits = power === 0 || value >= 100 ? 0 : 1;
  return `${value.toFixed(fractionDigits)} ${units[power]}`;
}

async function hydrateConversationAttachments(messages: Message[]) {
  return Promise.all(
    messages.map(async (message) => {
      if (message.role !== "user" || !message.id.endsWith(":user")) {
        return message;
      }
      const requestId = message.id.slice(0, -":user".length);
      const attachments = await window.desktop.advisor.listImages(requestId);
      return attachments.length > 0 ? { ...message, attachments } : message;
    })
  );
}

function groupTasksByProject(
  tasks: StoredTask[],
  registeredProjects: RegisteredProject[]
): ProjectGroup[] {
  const projects = new Map<string, ProjectGroup>();
  for (const project of registeredProjects) {
    projects.set(project.id, {
      id: project.id,
      path: project.path,
      name: project.name,
      tasks: []
    });
  }
  for (const task of tasks) {
    const projectPath = normalizedProjectPath(task.workspacePath);
    const id = projectIdForPath(projectPath);
    const existing = projects.get(id);
    if (existing) {
      existing.tasks.push(task);
      continue;
    }
    projects.set(id, {
      id,
      path: projectPath,
      name: projectNameForPath(projectPath),
      tasks: [task]
    });
  }
  return [...projects.values()];
}

function projectNameForPath(projectPath: string) {
  return (
    normalizedProjectPath(projectPath)
      .split(/[\\/]/)
      .filter(Boolean)
      .at(-1) ?? projectPath
  );
}

function normalizedProjectPath(projectPath: string) {
  const normalized = projectPath.replace(/[\\/]+$/, "");
  return normalized || projectPath;
}

function projectIdForPath(projectPath: string) {
  const normalized = normalizedProjectPath(projectPath);
  let hash = 2166136261;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `project-${(hash >>> 0).toString(36)}`;
}

function readExpandedProjectIds() {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(expandedProjectsStorageKey) ?? "[]"
    );
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function saveExpandedProjectIds(projectIds: string[]) {
  window.localStorage.setItem(
    expandedProjectsStorageKey,
    JSON.stringify(projectIds)
  );
}

function readStoredStringList(key: string) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function readStoredRecord(key: string) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string"
      )
    );
  } catch {
    return {};
  }
}

function readRegisteredProjects(): RegisteredProject[] {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(registeredProjectsStorageKey) ?? "[]"
    );
    if (!Array.isArray(value)) return [];
    return value.filter(
      (project): project is RegisteredProject =>
        Boolean(project) &&
        typeof project === "object" &&
        typeof project.id === "string" &&
        typeof project.path === "string" &&
        typeof project.name === "string" &&
        typeof project.createdAt === "number"
    );
  } catch {
    return [];
  }
}

function saveStoredValue(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function readMessageFeedback(): Record<string, "up" | "down"> {
  try {
    const raw = window.localStorage.getItem(messageFeedbackStorageKey);
    if (!raw) return {};
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, "up" | "down"] =>
          entry[1] === "up" || entry[1] === "down"
      )
    );
  } catch {
    return {};
  }
}

function readPreferredModel(): ModelId {
  const saved = window.localStorage.getItem(preferredModelStorageKey);
  return saved === "deepseek/deepseek-v4-pro"
    ? saved
    : "deepseek/deepseek-v4-flash";
}

async function loadInitialModel(): Promise<ModelId> {
  // 1. 后端 Linduo preferred
  try {
    const { modelId } = await fetchLinduoPreferredModel();
    if (modelId) {
      const list = await fetchLinduoChatModels();
      const match = list.find((m) => m.id === modelId);
      if (match) return `linduo:${match.modelId}` as ModelId;
    }
  } catch {
    /* 未登录或 Linduo 未配置 */
  }
  // 2. fallback 到 localStorage Codex
  const saved = window.localStorage.getItem(preferredModelStorageKey);
  if (saved === "deepseek/deepseek-v4-pro") return saved;
  if (saved === "chat-latest") return saved;
  return "deepseek/deepseek-v4-flash";
}

function readPreferredPermission(): PermissionMode {
  const saved = window.localStorage.getItem(preferredPermissionStorageKey);
  return saved === "ask" || saved === "fullAccess" ? saved : "agent";
}

function allowedStoredModel(model: string): model is ModelId {
  return model === "deepseek/deepseek-v4-flash" ||
    model === "deepseek/deepseek-v4-pro";
}

function approvalPreview(approval: ApprovalPrompt) {
  const detail = approval.diff || approval.detail;
  const firstMeaningfulLine = detail
    ?.split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return firstMeaningfulLine || approval.reason || approval.cwd || "等待确认操作";
}

function formatDuration(durationMs?: number) {
  if (durationMs === undefined) return "未完成";
  if (durationMs < 1000) return `${durationMs} ms`;
  return `${(durationMs / 1000).toFixed(1)} s`;
}

// 「项目」区右侧元信息 / 子项时间：ISO 字符串 -> 相对时间
function formatRelativeTime(iso: string | undefined, now: number = Date.now()): string {
  if (!iso) return "";
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return "";
  const diff = now - at;
  if (diff < 60_000) return "刚刚";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 86_400_000 * 7) return `${Math.floor(diff / 86_400_000)} 天前`;
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function taskStatusLabel(status: TaskStatus, pendingApprovalCount = 0) {
  const labels: Record<TaskStatus, string> = {
    running: "处理中",
    waitingApproval:
      pendingApprovalCount > 0
        ? `等待审批 ${pendingApprovalCount}`
        : "等待审批",
    completed: "已完成",
    failed: "失败",
    stopped: "已停止"
  };
  return labels[status];
}

function storedTaskStatus(task: StoredTask): MessageTaskStatus {
  const labels: Record<TaskStatus, string> = {
    running: "正在处理",
    waitingApproval: "等待你的批准",
    completed: "任务已完成",
    failed: "任务失败",
    stopped: "任务已停止"
  };
  return {
    status: task.status,
    label: labels[task.status],
    detail:
      task.status === "failed"
        ? task.failureReason
        : task.status === "waitingApproval"
          ? `${task.pendingApprovalCount ?? 0} 项操作等待处理`
          : undefined,
    pendingApprovalCount: task.pendingApprovalCount ?? 0
  };
}
