import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from '../services/googleAuth';
import {
  WorkspaceApiError,
  appendSheetRow,
  createCalendarEvent,
  createContact,
  createMeetSpace,
  createTask,
  deleteCalendarEvent,
  deleteContact,
  deleteDriveFile,
  deleteTask,
  getGmailMessage,
  getSpreadsheetMeta,
  getUserProfile,
  listCalendarEvents,
  listContacts,
  listDriveFiles,
  listGmailMessages,
  listMeetRecords,
  listSpreadsheets,
  listTaskLists,
  listTasks,
  readSheetValues,
  sendGmailMessage,
  trashGmailMessage,
  updateTaskStatus,
  type CalendarEventItem,
  type ContactPerson,
  type DriveFile,
  type GmailMessageDetail,
  type GmailMessageSummary,
  type MeetConferenceRecord,
  type MeetSpace,
  type SpreadsheetMeta,
  type TaskItem,
  type TaskListItem,
  type UserProfileInfo,
} from '../services/googleWorkspace';
import { ConfirmActionModal, type ConfirmActionRequest } from './ConfirmActionModal';
import type { AuditEntry } from '../types/sarathi';

type ServiceTab = 'drive' | 'sheets' | 'gmail' | 'calendar' | 'tasks' | 'meet' | 'contacts';

const SERVICE_TABS: Array<{
  id: ServiceTab;
  label: string;
  description: string;
  icon: typeof FolderOpen;
}> = [
  { id: 'drive', label: 'Drive', description: 'Browse, search, and remove files', icon: FolderOpen },
  {
    id: 'sheets',
    label: 'Sheets',
    description: 'Inspect tabs, read cells, and append rows',
    icon: FileSpreadsheet,
  },
  { id: 'gmail', label: 'Gmail', description: 'Read, search, send, and trash emails', icon: Mail },
  {
    id: 'calendar',
    label: 'Calendar',
    description: 'View upcoming events and manage entries',
    icon: Calendar,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    description: 'Switch lists, add items, and update status',
    icon: CheckCircle2,
  },
  { id: 'meet', label: 'Meet', description: 'Create spaces and review recent records', icon: Video },
  {
    id: 'contacts',
    label: 'Contacts',
    description: 'View, search, add, and remove contacts',
    icon: Users,
  },
];

interface GoogleWorkspaceViewProps {
  onAuditEvent: (
    action: string,
    outcome: AuditEntry['outcome'],
    detail: string,
  ) => void;
}

function formatDateLabel(raw?: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function GoogleLogoSvg() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="w-5 h-5 block shrink-0"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading live Workspace data">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800/70 animate-pulse"
        />
      ))}
    </div>
  );
}

export function GoogleWorkspaceView({ onAuditEvent }: GoogleWorkspaceViewProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfileInfo | null>(null);

  const [activeTab, setActiveTab] = useState<ServiceTab>('drive');
  const [loadingTab, setLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Confirmation modal state
  const [confirmRequest, setConfirmRequest] = useState<ConfirmActionRequest | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Drive state
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveQuery, setDriveQuery] = useState('');

  // Sheets state
  const [spreadsheets, setSpreadsheets] = useState<DriveFile[]>([]);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState<string>('');
  const [sheetMeta, setSheetMeta] = useState<SpreadsheetMeta | null>(null);
  const [selectedSheetTitle, setSelectedSheetTitle] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [newRowInput, setNewRowInput] = useState('');

  // Gmail state
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailQuery, setGmailQuery] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<GmailMessageDetail | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Calendar state
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [calTitle, setCalTitle] = useState('');
  const [calStart, setCalStart] = useState('');
  const [calEnd, setCalEnd] = useState('');
  const [calDesc, setCalDesc] = useState('');

  // Tasks state
  const [taskLists, setTaskLists] = useState<TaskListItem[]>([]);
  const [selectedTaskListId, setSelectedTaskListId] = useState('');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Meet state
  const [meetRecords, setMeetRecords] = useState<MeetConferenceRecord[]>([]);
  const [createdSpace, setCreatedSpace] = useState<MeetSpace | null>(null);

  // Contacts state
  const [contacts, setContacts] = useState<ContactPerson[]>([]);
  const [contactQuery, setContactQuery] = useState('');
  const [newContactFirst, setNewContactFirst] = useState('');
  const [newContactLast, setNewContactLast] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  const handleApiError = useCallback((err: unknown, fallback: string) => {
    if (err instanceof WorkspaceApiError && err.status === 401) {
      clearCachedToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice('Your Google session expired. Please sign in again to continue.');
      setTabError(null);
      return;
    }
    const msg = err instanceof Error ? err.message : fallback;
    setTabError(msg);
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setProfile(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getUserProfile(token)
      .then((info) => {
        if (active) setProfile(info);
      })
      .catch(() => {
        // Non-blocking profile display enhancement
      });
    return () => {
      active = false;
    };
  }, [token]);

  const loadDrive = useCallback(
    async (accessToken: string, query?: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const files = await listDriveFiles(accessToken, query);
        setDriveFiles(files);
      } catch (err) {
        handleApiError(err, 'Unable to load Google Drive files.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadSheetTabValues = useCallback(
    async (accessToken: string, spreadsheetId: string, sheetTitle: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const rows = await readSheetValues(accessToken, spreadsheetId, sheetTitle);
        setSheetRows(rows);
      } catch (err) {
        handleApiError(err, 'Unable to read spreadsheet values.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadSpreadsheetDetails = useCallback(
    async (accessToken: string, spreadsheetId: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
        setSheetMeta(meta);
        const firstTab = meta.sheets[0]?.title ?? '';
        setSelectedSheetTitle(firstTab);
        if (firstTab) {
          const rows = await readSheetValues(accessToken, spreadsheetId, firstTab);
          setSheetRows(rows);
        } else {
          setSheetRows([]);
        }
      } catch (err) {
        handleApiError(err, 'Unable to load spreadsheet metadata.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadSheets = useCallback(
    async (accessToken: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const files = await listSpreadsheets(accessToken);
        setSpreadsheets(files);
        if (files.length > 0) {
          const targetId =
            selectedSpreadsheetId && files.some((f) => f.id === selectedSpreadsheetId)
              ? selectedSpreadsheetId
              : files[0].id;
          setSelectedSpreadsheetId(targetId);
          const meta = await getSpreadsheetMeta(accessToken, targetId);
          setSheetMeta(meta);
          const firstTab = meta.sheets[0]?.title ?? '';
          setSelectedSheetTitle(firstTab);
          if (firstTab) {
            const rows = await readSheetValues(accessToken, targetId, firstTab);
            setSheetRows(rows);
          } else {
            setSheetRows([]);
          }
        } else {
          setSelectedSpreadsheetId('');
          setSheetMeta(null);
          setSelectedSheetTitle('');
          setSheetRows([]);
        }
      } catch (err) {
        handleApiError(err, 'Unable to load Google Sheets.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError, selectedSpreadsheetId],
  );

  const loadGmail = useCallback(
    async (accessToken: string, query?: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const items = await listGmailMessages(accessToken, query);
        setGmailMessages(items);
      } catch (err) {
        handleApiError(err, 'Unable to load Gmail messages.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadCalendar = useCallback(
    async (accessToken: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const items = await listCalendarEvents(accessToken);
        setEvents(items);
      } catch (err) {
        handleApiError(err, 'Unable to load Google Calendar events.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadTasksForList = useCallback(
    async (accessToken: string, listId: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const items = await listTasks(accessToken, listId);
        setTasks(items);
      } catch (err) {
        handleApiError(err, 'Unable to load tasks.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadTasks = useCallback(
    async (accessToken: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const lists = await listTaskLists(accessToken);
        setTaskLists(lists);
        if (lists.length > 0) {
          const targetId =
            selectedTaskListId && lists.some((l) => l.id === selectedTaskListId)
              ? selectedTaskListId
              : lists[0].id;
          setSelectedTaskListId(targetId);
          const items = await listTasks(accessToken, targetId);
          setTasks(items);
        } else {
          setSelectedTaskListId('');
          setTasks([]);
        }
      } catch (err) {
        handleApiError(err, 'Unable to load Google Tasks.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError, selectedTaskListId],
  );

  const loadMeet = useCallback(
    async (accessToken: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const records = await listMeetRecords(accessToken);
        setMeetRecords(records);
      } catch (err) {
        handleApiError(err, 'Unable to load Google Meet conference records.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const loadContacts = useCallback(
    async (accessToken: string) => {
      setLoadingTab(true);
      setTabError(null);
      try {
        const items = await listContacts(accessToken);
        setContacts(items);
      } catch (err) {
        handleApiError(err, 'Unable to load Google Contacts.');
      } finally {
        setLoadingTab(false);
      }
    },
    [handleApiError],
  );

  const refreshActiveTab = useCallback(
    (accessToken: string, tab: ServiceTab) => {
      setActionNotice(null);
      switch (tab) {
        case 'drive':
          void loadDrive(accessToken, driveQuery);
          break;
        case 'sheets':
          void loadSheets(accessToken);
          break;
        case 'gmail':
          void loadGmail(accessToken, gmailQuery);
          break;
        case 'calendar':
          void loadCalendar(accessToken);
          break;
        case 'tasks':
          void loadTasks(accessToken);
          break;
        case 'meet':
          void loadMeet(accessToken);
          break;
        case 'contacts':
          void loadContacts(accessToken);
          break;
      }
    },
    [loadDrive, driveQuery, loadSheets, loadGmail, gmailQuery, loadCalendar, loadTasks, loadMeet, loadContacts],
  );

  useEffect(() => {
    if (!token || needsAuth) return;
    refreshActiveTab(token, activeTab);
    // Load when switching tab or freshly signing in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, needsAuth, activeTab]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      onAuditEvent(
        'Google Workspace Sign-In',
        'Granted',
        `Connected Google account (${result.user.email || 'verified user'}) in memory only`,
      );
    } catch {
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setDriveFiles([]);
      setSpreadsheets([]);
      setSheetMeta(null);
      setSheetRows([]);
      setGmailMessages([]);
      setSelectedEmail(null);
      setEvents([]);
      setTaskLists([]);
      setTasks([]);
      setMeetRecords([]);
      setCreatedSpace(null);
      setContacts([]);
      setProfile(null);
      setActionNotice(null);
      setTabError(null);
      onAuditEvent('Google Workspace Sign-Out', 'Revoked', 'Cleared in-memory Google access token');
    } catch {
      setTabError('Failed to sign out cleanly. Please refresh the page.');
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmRequest) return;
    setConfirmBusy(true);
    setTabError(null);
    setActionNotice(null);
    try {
      await confirmRequest.onConfirm();
      setConfirmRequest(null);
    } catch (err) {
      setConfirmRequest(null);
      handleApiError(err, 'The requested Google Workspace action failed.');
    } finally {
      setConfirmBusy(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-12">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-10 text-center space-y-3">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Checking Google Workspace session…
          </p>
        </div>
      </div>
    );
  }

  if (needsAuth || !token) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-10">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-10 space-y-8 shadow-sm">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
              <span>User-Controlled Workspace Hub</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Connect Google Workspace
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with your Google account to browse and manage your live files, spreadsheets,
              emails, calendar events, tasks, meetings, and contacts directly inside Sārathi. Access
              tokens stay strictly in browser memory, and every create, send, update, or delete
              action asks for your explicit confirmation first.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SERVICE_TABS.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-indigo-700 dark:text-cyan-400 shrink-0" />
                    <span>Google {service.label}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{service.description}</p>
                </div>
              );
            })}
          </div>

          {authNotice && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-200"
            >
              {authNotice}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleSignIn}
              className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 active:bg-slate-100 text-[#1f1f1f] border border-[#747775] dark:border-slate-500 text-sm font-medium shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              <GoogleLogoSvg />
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              No Workspace data is stored on our server or populated with sample data.
            </span>
          </div>
        </div>
      </div>
    );
  }

  const filteredContacts = contacts.filter((c) => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.displayName.toLowerCase().includes(q) ||
      (c.email?.toLowerCase().includes(q) ?? false) ||
      (c.phone?.toLowerCase().includes(q) ?? false)
    );
  });

  const displayName = profile?.displayName || user?.displayName || 'Connected Account';
  const displayEmail = profile?.email || user?.email || '';

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-cyan-300 flex items-center justify-center text-sm font-semibold shrink-0">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              Google Workspace
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {displayName}
              {displayEmail ? ` · ${displayEmail}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loadingTab}
            onClick={() => refreshActiveTab(token, activeTab)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingTab ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10 dark:hover:text-red-400 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Service Tabs */}
      <div
        role="tablist"
        aria-label="Google Workspace services"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {SERVICE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-indigo-700 text-white border-indigo-700 dark:bg-indigo-600 dark:border-indigo-500'
                  : 'bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {actionNotice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200"
        >
          {actionNotice}
        </div>
      )}

      {tabError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 flex items-center justify-between gap-3 text-xs text-red-900 dark:text-red-200"
        >
          <span>{tabError}</span>
          <button
            type="button"
            onClick={() => refreshActiveTab(token, activeTab)}
            className="font-semibold underline shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ---------------------------- DRIVE ---------------------------- */}
      {activeTab === 'drive' && (
        <section className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadDrive(token, driveQuery);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={driveQuery}
                onChange={(e) => setDriveQuery(e.target.value)}
                placeholder="Search Drive files by name…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
            >
              Search
            </button>
          </form>

          {loadingTab ? (
            <ListSkeleton rows={5} />
          ) : driveFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No Google Drive files matched your search.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden">
              {driveFiles.map((file) => (
                <li
                  key={file.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {file.mimeType} · Updated {formatDateLabel(file.modifiedTime)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-slate-500 hover:text-indigo-700 dark:hover:text-cyan-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Open in Google Drive"
                        aria-label={`Open ${file.name} in Google Drive`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmRequest({
                          title: 'Delete Google Drive file?',
                          description:
                            'This will permanently delete the selected file from your Google Drive. This action cannot be undone.',
                          detail: file.name,
                          confirmLabel: 'Delete file',
                          destructive: true,
                          onConfirm: async () => {
                            await deleteDriveFile(token, file.id);
                            onAuditEvent('Drive File Deleted', 'Confirmed', file.name);
                            setActionNotice(`Deleted "${file.name}" from Google Drive.`);
                            await loadDrive(token, driveQuery);
                          },
                        })
                      }
                      className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                      title="Delete file"
                      aria-label={`Delete ${file.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ---------------------------- SHEETS ---------------------------- */}
      {activeTab === 'sheets' && (
        <section className="space-y-4">
          {loadingTab && spreadsheets.length === 0 ? (
            <ListSkeleton rows={4} />
          ) : spreadsheets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No Google Sheets spreadsheets were found in your Drive.
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  aria-label="Select spreadsheet"
                  value={selectedSpreadsheetId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedSpreadsheetId(id);
                    if (id) void loadSpreadsheetDetails(token, id);
                  }}
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {spreadsheets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                {sheetMeta && sheetMeta.sheets.length > 0 && (
                  <select
                    aria-label="Select sheet tab"
                    value={selectedSheetTitle}
                    onChange={(e) => {
                      const title = e.target.value;
                      setSelectedSheetTitle(title);
                      if (selectedSpreadsheetId && title) {
                        void loadSheetTabValues(token, selectedSpreadsheetId, title);
                      }
                    }}
                    className="sm:w-56 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {sheetMeta.sheets.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cells = newRowInput
                    .split(',')
                    .map((c) => c.trim())
                    .filter((c) => c.length > 0);
                  if (!selectedSpreadsheetId || !selectedSheetTitle || cells.length === 0) return;
                  setConfirmRequest({
                    title: 'Append row to Google Sheet?',
                    description: `Append a new row to "${sheetMeta?.title ?? 'spreadsheet'}" on tab "${selectedSheetTitle}".`,
                    detail: cells.join(' | '),
                    confirmLabel: 'Append row',
                    onConfirm: async () => {
                      await appendSheetRow(
                        token,
                        selectedSpreadsheetId,
                        selectedSheetTitle,
                        cells,
                      );
                      setNewRowInput('');
                      onAuditEvent(
                        'Sheet Row Appended',
                        'Confirmed',
                        `${sheetMeta?.title ?? ''} (${selectedSheetTitle})`,
                      );
                      setActionNotice(`Appended row to "${selectedSheetTitle}".`);
                      await loadSheetTabValues(token, selectedSpreadsheetId, selectedSheetTitle);
                    },
                  });
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={newRowInput}
                  onChange={(e) => setNewRowInput(e.target.value)}
                  placeholder="Append row values separated by commas (e.g. Value 1, Value 2)…"
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={!newRowInput.trim() || !selectedSheetTitle}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Append Row</span>
                </button>
              </form>

              {loadingTab ? (
                <ListSkeleton rows={4} />
              ) : sheetRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No values found in range A1:J25 of &ldquo;{selectedSheetTitle}&rdquo;.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
                  <table className="w-full text-xs text-left border-collapse">
                    <tbody>
                      {sheetRows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={
                            rIdx === 0
                              ? 'bg-slate-50 dark:bg-slate-900/90 font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800'
                              : 'border-b last:border-b-0 border-slate-100 dark:border-slate-800/70 text-slate-700 dark:text-slate-300'
                          }
                        >
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-400 select-none w-10">
                            {rIdx + 1}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ---------------------------- GMAIL ---------------------------- */}
      {activeTab === 'gmail' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadGmail(token, gmailQuery);
              }}
              className="flex items-center gap-2 flex-1 max-w-lg"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={gmailQuery}
                  onChange={(e) => setGmailQuery(e.target.value)}
                  placeholder="Search Gmail (e.g. from:example.com or subject)…"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
              >
                Search
              </button>
            </form>
            <button
              type="button"
              onClick={() => setComposeOpen((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{composeOpen ? 'Hide Compose' : 'Compose'}</span>
            </button>
          </div>

          {composeOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!composeTo.trim() || !composeSubject.trim()) return;
                setConfirmRequest({
                  title: 'Send email via Gmail?',
                  description: `Send this email from ${displayEmail || 'your Gmail account'} to ${composeTo.trim()}?`,
                  detail: `Subject: ${composeSubject.trim()}`,
                  confirmLabel: 'Send email',
                  onConfirm: async () => {
                    await sendGmailMessage(
                      token,
                      composeTo.trim(),
                      composeSubject.trim(),
                      composeBody,
                    );
                    onAuditEvent('Gmail Sent', 'Confirmed', `Sent to ${composeTo.trim()}`);
                    setActionNotice(`Email sent to ${composeTo.trim()}.`);
                    setComposeTo('');
                    setComposeSubject('');
                    setComposeBody('');
                    setComposeOpen(false);
                    await loadGmail(token, gmailQuery);
                  },
                });
              }}
              className="p-4 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="Recipient email"
                  className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
              <textarea
                rows={4}
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                placeholder="Write a plain-text message…"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review &amp; Send</span>
                </button>
              </div>
            </form>
          )}

          {loadingTab ? (
            <ListSkeleton rows={5} />
          ) : gmailMessages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No Gmail messages found.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden max-h-[520px] overflow-y-auto">
                {gmailMessages.map((msg) => (
                  <li key={msg.id}>
                    <button
                      type="button"
                      onClick={async () => {
                        setEmailLoading(true);
                        try {
                          const detail = await getGmailMessage(token, msg.id);
                          setSelectedEmail(detail);
                        } catch (err) {
                          handleApiError(err, 'Unable to open email.');
                        } finally {
                          setEmailLoading(false);
                        }
                      }}
                      className={`w-full text-left px-4 py-3.5 space-y-1 transition-colors cursor-pointer ${
                        selectedEmail?.id === msg.id
                          ? 'bg-indigo-50 dark:bg-indigo-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {msg.subject}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {msg.from}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {msg.snippet}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 flex flex-col gap-3 min-h-[260px]">
                {emailLoading ? (
                  <ListSkeleton rows={3} />
                ) : !selectedEmail ? (
                  <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                    Select a message to read its content.
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {selectedEmail.subject}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                          {selectedEmail.from} · {selectedEmail.date}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRequest({
                            title: 'Move email to Trash?',
                            description: 'Move this message to your Gmail Trash folder?',
                            detail: selectedEmail.subject,
                            confirmLabel: 'Move to Trash',
                            destructive: true,
                            onConfirm: async () => {
                              await trashGmailMessage(token, selectedEmail.id);
                              onAuditEvent('Gmail Trashed', 'Confirmed', selectedEmail.subject);
                              setActionNotice(`Moved "${selectedEmail.subject}" to Trash.`);
                              setSelectedEmail(null);
                              await loadGmail(token, gmailQuery);
                            },
                          })
                        }
                        className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 shrink-0 cursor-pointer"
                        title="Move to Trash"
                        aria-label="Move message to Trash"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-300 overflow-y-auto max-h-[380px]">
                      {selectedEmail.bodyText}
                    </pre>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ---------------------------- CALENDAR ---------------------------- */}
      {activeTab === 'calendar' && (
        <section className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!calTitle.trim() || !calStart || !calEnd) return;
              const startDate = new Date(calStart);
              const endDate = new Date(calEnd);
              if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
                setTabError('Please choose valid start and end times.');
                return;
              }
              if (endDate <= startDate) {
                setTabError('End time must be after start time.');
                return;
              }
              setConfirmRequest({
                title: 'Create Google Calendar event?',
                description: 'Add this event to your primary Google Calendar.',
                detail: `${calTitle.trim()} · ${startDate.toLocaleString()} – ${endDate.toLocaleString()}`,
                confirmLabel: 'Create event',
                onConfirm: async () => {
                  await createCalendarEvent(token, {
                    summary: calTitle.trim(),
                    startIso: startDate.toISOString(),
                    endIso: endDate.toISOString(),
                    description: calDesc,
                  });
                  onAuditEvent('Calendar Event Created', 'Confirmed', calTitle.trim());
                  setActionNotice(`Created event "${calTitle.trim()}".`);
                  setCalTitle('');
                  setCalStart('');
                  setCalEnd('');
                  setCalDesc('');
                  await loadCalendar(token);
                },
              });
            }}
            className="p-4 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={calTitle}
                onChange={(e) => setCalTitle(e.target.value)}
                placeholder="Event title"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <input
                type="datetime-local"
                required
                aria-label="Start time"
                value={calStart}
                onChange={(e) => setCalStart(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <input
                type="datetime-local"
                required
                aria-label="End time"
                value={calEnd}
                onChange={(e) => setCalEnd(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={calDesc}
                onChange={(e) => setCalDesc(e.target.value)}
                placeholder="Optional description"
                className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Event</span>
              </button>
            </div>
          </form>

          {loadingTab ? (
            <ListSkeleton rows={4} />
          ) : events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No upcoming events found on your primary calendar.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {ev.summary || '(Untitled event)'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatDateLabel(ev.start?.dateTime || ev.start?.date)}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.htmlLink && (
                      <a
                        href={ev.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-slate-500 hover:text-indigo-700 dark:hover:text-cyan-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Open in Google Calendar"
                        aria-label={`Open ${ev.summary || 'event'} in Calendar`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmRequest({
                          title: 'Delete Google Calendar event?',
                          description:
                            'Remove this event from your primary Google Calendar? This cannot be undone.',
                          detail: ev.summary || ev.id,
                          confirmLabel: 'Delete event',
                          destructive: true,
                          onConfirm: async () => {
                            await deleteCalendarEvent(token, ev.id);
                            onAuditEvent('Calendar Event Deleted', 'Confirmed', ev.summary || ev.id);
                            setActionNotice(`Deleted "${ev.summary || 'event'}".`);
                            await loadCalendar(token);
                          },
                        })
                      }
                      className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                      title="Delete event"
                      aria-label={`Delete ${ev.summary || 'event'}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ---------------------------- TASKS ---------------------------- */}
      {activeTab === 'tasks' && (
        <section className="space-y-4">
          {taskLists.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                aria-label="Select task list"
                value={selectedTaskListId}
                onChange={(e) => {
                  const listId = e.target.value;
                  setSelectedTaskListId(listId);
                  if (listId) void loadTasksForList(token, listId);
                }}
                className="sm:w-64 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {taskLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedTaskListId || !newTaskTitle.trim()) return;
              setConfirmRequest({
                title: 'Create Google Task?',
                description: 'Add this new task to your selected Google Tasks list.',
                detail: newTaskTitle.trim(),
                confirmLabel: 'Create task',
                onConfirm: async () => {
                  await createTask(token, selectedTaskListId, {
                    title: newTaskTitle.trim(),
                    notes: newTaskNotes,
                  });
                  onAuditEvent('Task Created', 'Confirmed', newTaskTitle.trim());
                  setActionNotice(`Added task "${newTaskTitle.trim()}".`);
                  setNewTaskTitle('');
                  setNewTaskNotes('');
                  await loadTasksForList(token, selectedTaskListId);
                },
              });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="New task title…"
              className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newTaskNotes}
              onChange={(e) => setNewTaskNotes(e.target.value)}
              placeholder="Optional notes…"
              className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!selectedTaskListId || !newTaskTitle.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </form>

          {loadingTab ? (
            <ListSkeleton rows={4} />
          ) : tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No tasks in this list yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden">
              {tasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li
                    key={task.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmRequest({
                          title: done ? 'Reopen task?' : 'Mark task completed?',
                          description: done
                            ? 'Mark this task as needing action again in Google Tasks.'
                            : 'Mark this task as completed in Google Tasks.',
                          detail: task.title,
                          confirmLabel: done ? 'Reopen' : 'Mark completed',
                          onConfirm: async () => {
                            await updateTaskStatus(
                              token,
                              selectedTaskListId,
                              task.id,
                              done ? 'needsAction' : 'completed',
                            );
                            onAuditEvent('Task Updated', 'Confirmed', task.title);
                            setActionNotice(`Updated status for "${task.title}".`);
                            await loadTasksForList(token, selectedTaskListId);
                          },
                        })
                      }
                      className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </div>
                        {task.notes && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {task.notes}
                          </div>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmRequest({
                          title: 'Delete Google Task?',
                          description: 'Permanently delete this task from Google Tasks?',
                          detail: task.title,
                          confirmLabel: 'Delete task',
                          destructive: true,
                          onConfirm: async () => {
                            await deleteTask(token, selectedTaskListId, task.id);
                            onAuditEvent('Task Deleted', 'Confirmed', task.title);
                            setActionNotice(`Deleted task "${task.title}".`);
                            await loadTasksForList(token, selectedTaskListId);
                          },
                        })
                      }
                      className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 shrink-0 cursor-pointer"
                      title="Delete task"
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* ---------------------------- MEET ---------------------------- */}
      {activeTab === 'meet' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Create a Google Meet Space
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generates a live meeting link under your connected Google account.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setConfirmRequest({
                  title: 'Create a new Google Meet space?',
                  description:
                    'This will create a new meeting room space in Google Meet using your account.',
                  confirmLabel: 'Create space',
                  onConfirm: async () => {
                    const space = await createMeetSpace(token);
                    setCreatedSpace(space);
                    onAuditEvent('Meet Space Created', 'Confirmed', space.meetingCode || space.name);
                    setActionNotice('Created a new Google Meet space.');
                    await loadMeet(token);
                  },
                })
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg shrink-0 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              <span>New Meeting Space</span>
            </button>
          </div>

          {createdSpace && (
            <div className="rounded-xl border border-indigo-200 dark:border-cyan-500/40 bg-indigo-50/70 dark:bg-indigo-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-semibold text-indigo-900 dark:text-cyan-300">
                  Meeting Space Ready
                </div>
                <div className="font-mono text-xs text-slate-700 dark:text-slate-200 break-all">
                  {createdSpace.meetingUri || createdSpace.meetingCode || createdSpace.name}
                </div>
              </div>
              {createdSpace.meetingUri && (
                <a
                  href={createdSpace.meetingUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 rounded-lg shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Meet</span>
                </a>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recent Conference Records
            </h3>
            {loadingTab ? (
              <ListSkeleton rows={3} />
            ) : meetRecords.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No past Google Meet conference records found.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden">
                {meetRecords.map((rec) => (
                  <li key={rec.name} className="px-4 py-3.5 space-y-0.5">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 font-mono truncate">
                      {rec.space || rec.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Started {formatDateLabel(rec.startTime)}
                      {rec.endTime ? ` · Ended ${formatDateLabel(rec.endTime)}` : ''}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ---------------------------- CONTACTS ---------------------------- */}
      {activeTab === 'contacts' && (
        <section className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={contactQuery}
              onChange={(e) => setContactQuery(e.target.value)}
              placeholder="Filter contacts by name, email, or phone…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newContactFirst.trim()) return;
              const full = `${newContactFirst.trim()} ${newContactLast.trim()}`.trim();
              setConfirmRequest({
                title: 'Add contact to Google Contacts?',
                description: 'Create a new contact under your connected Google account.',
                detail: [full, newContactEmail.trim(), newContactPhone.trim()]
                  .filter(Boolean)
                  .join(' · '),
                confirmLabel: 'Create contact',
                onConfirm: async () => {
                  await createContact(token, {
                    givenName: newContactFirst.trim(),
                    familyName: newContactLast.trim(),
                    email: newContactEmail.trim(),
                    phone: newContactPhone.trim(),
                  });
                  onAuditEvent('Contact Created', 'Confirmed', full);
                  setActionNotice(`Added contact "${full}".`);
                  setNewContactFirst('');
                  setNewContactLast('');
                  setNewContactEmail('');
                  setNewContactPhone('');
                  await loadContacts(token);
                },
              });
            }}
            className="p-4 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
          >
            <input
              type="text"
              required
              value={newContactFirst}
              onChange={(e) => setNewContactFirst(e.target.value)}
              placeholder="First name"
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newContactLast}
              onChange={(e) => setNewContactLast(e.target.value)}
              placeholder="Last name"
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <input
              type="email"
              value={newContactEmail}
              onChange={(e) => setNewContactEmail(e.target.value)}
              placeholder="Email (optional)"
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <input
              type="tel"
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Contact</span>
            </button>
          </form>

          {loadingTab ? (
            <ListSkeleton rows={4} />
          ) : filteredContacts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No contacts found.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden">
              {filteredContacts.map((person) => (
                <li
                  key={person.resourceName}
                  className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {person.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {[person.email, person.phone].filter(Boolean).join(' · ') || 'No contact info'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmRequest({
                        title: 'Delete Google Contact?',
                        description:
                          'Permanently delete this contact from your Google Contacts? This cannot be undone.',
                        detail: person.displayName,
                        confirmLabel: 'Delete contact',
                        destructive: true,
                        onConfirm: async () => {
                          await deleteContact(token, person.resourceName);
                          onAuditEvent('Contact Deleted', 'Confirmed', person.displayName);
                          setActionNotice(`Deleted contact "${person.displayName}".`);
                          await loadContacts(token);
                        },
                      })
                    }
                    className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 shrink-0 cursor-pointer"
                    title="Delete contact"
                    aria-label={`Delete ${person.displayName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ConfirmActionModal
        request={confirmRequest}
        busy={confirmBusy}
        onCancel={() => setConfirmRequest(null)}
        onConfirm={() => {
          void runConfirmedAction();
        }}
      />
    </div>
  );
}
