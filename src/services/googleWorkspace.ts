export class WorkspaceApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

async function wsFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const payload = (await res.json()) as { error?: { message?: string } };
      if (payload?.error?.message) {
        detail = payload.error.message;
      }
    } catch {
      // Ignore non-JSON error responses
    }
    throw new WorkspaceApiError(detail, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

// ---------------------------------------------------------------------------
// Google Drive
// ---------------------------------------------------------------------------
export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export async function listDriveFiles(
  accessToken: string,
  query?: string,
  pageSize = 20,
): Promise<DriveFile[]> {
  const filters = ['trashed = false'];
  if (query && query.trim()) {
    const escaped = query.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    filters.push(`name contains '${escaped}'`);
  }
  const params = new URLSearchParams({
    q: filters.join(' and '),
    pageSize: String(pageSize),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });
  const data = await wsFetch<{ files?: DriveFile[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken,
  );
  return data.files ?? [];
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  await wsFetch<void>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}

// ---------------------------------------------------------------------------
// Google Sheets
// ---------------------------------------------------------------------------
export interface SheetTab {
  sheetId: number;
  title: string;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheets: SheetTab[];
}

export async function listSpreadsheets(accessToken: string, pageSize = 20): Promise<DriveFile[]> {
  const params = new URLSearchParams({
    q: "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
    pageSize: String(pageSize),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
  });
  const data = await wsFetch<{ files?: DriveFile[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken,
  );
  return data.files ?? [];
}

export async function getSpreadsheetMeta(
  accessToken: string,
  spreadsheetId: string,
): Promise<SpreadsheetMeta> {
  const params = new URLSearchParams({
    fields: 'spreadsheetId,properties.title,sheets.properties(sheetId,title)',
  });
  const data = await wsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
    accessToken,
  );
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title ?? 'Untitled Spreadsheet',
    sheets: (data.sheets ?? []).map((s, idx) => ({
      sheetId: s.properties?.sheetId ?? idx,
      title: s.properties?.title ?? `Sheet ${idx + 1}`,
    })),
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
): Promise<string[][]> {
  const escapedTitle = sheetTitle.replace(/'/g, "''");
  const range = `'${escapedTitle}'!A1:J25`;
  const data = await wsFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    accessToken,
  );
  return data.values ?? [];
}

export async function appendSheetRow(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  values: string[],
): Promise<void> {
  const escapedTitle = sheetTitle.replace(/'/g, "''");
  const range = `'${escapedTitle}'!A:J`;
  await wsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values: [values] }),
    },
  );
}

// ---------------------------------------------------------------------------
// Gmail
// ---------------------------------------------------------------------------
export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

function getHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  name: string,
): string {
  const match = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return match?.value ?? '';
}

function decodeBase64Url(input: string): string {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

function extractPlainText(payload: GmailPart | undefined): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts && payload.parts.length > 0) {
    for (const part of payload.parts) {
      const found = extractPlainText(part);
      if (found) return found;
    }
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data).replace(/<[^>]+>/g, ' ').trim();
  }
  return '';
}

function encodeBase64UrlUtf8(raw: string): string {
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function listGmailMessages(
  accessToken: string,
  query?: string,
  maxResults = 15,
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({ maxResults: String(maxResults) });
  if (query && query.trim()) {
    params.set('q', query.trim());
  }
  const listData = await wsFetch<{ messages?: Array<{ id: string; threadId: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    accessToken,
  );
  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (ref) => {
      const meta = await wsFetch<{
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name?: string; value?: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        accessToken,
      );
      return {
        id: meta.id,
        threadId: meta.threadId,
        subject: getHeader(meta.payload?.headers, 'Subject') || '(No subject)',
        from: getHeader(meta.payload?.headers, 'From') || 'Unknown sender',
        date: getHeader(meta.payload?.headers, 'Date') || '',
        snippet: meta.snippet ?? '',
      };
    }),
  );
  return details;
}

export async function getGmailMessage(
  accessToken: string,
  messageId: string,
): Promise<GmailMessageDetail> {
  const data = await wsFetch<{
    id: string;
    threadId: string;
    snippet?: string;
    payload?: GmailPart & { headers?: Array<{ name?: string; value?: string }> };
  }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`,
    accessToken,
  );
  return {
    id: data.id,
    threadId: data.threadId,
    subject: getHeader(data.payload?.headers, 'Subject') || '(No subject)',
    from: getHeader(data.payload?.headers, 'From') || 'Unknown sender',
    date: getHeader(data.payload?.headers, 'Date') || '',
    snippet: data.snippet ?? '',
    bodyText: extractPlainText(data.payload) || data.snippet || '(Empty message body)',
  };
}

export async function sendGmailMessage(
  accessToken: string,
  to: string,
  subject: string,
  body: string,
): Promise<void> {
  const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim();
  const safeTo = to.replace(/[\r\n]+/g, '').trim();
  const raw = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    body,
  ].join('\r\n');

  await wsFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', accessToken, {
    method: 'POST',
    body: JSON.stringify({ raw: encodeBase64UrlUtf8(raw) }),
  });
}

export async function trashGmailMessage(accessToken: string, messageId: string): Promise<void> {
  await wsFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/trash`,
    accessToken,
    { method: 'POST' },
  );
}

// ---------------------------------------------------------------------------
// Google Calendar
// ---------------------------------------------------------------------------
export interface CalendarEventItem {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

export async function listCalendarEvents(
  accessToken: string,
  maxResults = 20,
): Promise<CalendarEventItem[]> {
  const params = new URLSearchParams({
    maxResults: String(maxResults),
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: new Date().toISOString(),
  });
  const data = await wsFetch<{ items?: CalendarEventItem[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    accessToken,
  );
  return data.items ?? [];
}

export async function createCalendarEvent(
  accessToken: string,
  input: { summary: string; startIso: string; endIso: string; description?: string },
): Promise<CalendarEventItem> {
  return wsFetch<CalendarEventItem>(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        summary: input.summary.trim(),
        description: input.description?.trim() || undefined,
        start: { dateTime: input.startIso },
        end: { dateTime: input.endIso },
      }),
    },
  );
}

export async function deleteCalendarEvent(accessToken: string, eventId: string): Promise<void> {
  await wsFetch<void>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}

// ---------------------------------------------------------------------------
// Google Tasks
// ---------------------------------------------------------------------------
export interface TaskListItem {
  id: string;
  title: string;
}

export interface TaskItem {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'needsAction' | 'completed';
}

export async function listTaskLists(accessToken: string): Promise<TaskListItem[]> {
  const data = await wsFetch<{ items?: TaskListItem[] }>(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
    accessToken,
  );
  return data.items ?? [];
}

export async function listTasks(accessToken: string, taskListId: string): Promise<TaskItem[]> {
  const params = new URLSearchParams({ showCompleted: 'true', maxResults: '50' });
  const data = await wsFetch<{ items?: TaskItem[] }>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?${params.toString()}`,
    accessToken,
  );
  return data.items ?? [];
}

export async function createTask(
  accessToken: string,
  taskListId: string,
  input: { title: string; notes?: string; dueIso?: string },
): Promise<TaskItem> {
  return wsFetch<TaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        title: input.title.trim(),
        notes: input.notes?.trim() || undefined,
        due: input.dueIso || undefined,
      }),
    },
  );
}

export async function updateTaskStatus(
  accessToken: string,
  taskListId: string,
  taskId: string,
  status: 'needsAction' | 'completed',
): Promise<TaskItem> {
  return wsFetch<TaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
}

export async function deleteTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
): Promise<void> {
  await wsFetch<void>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}

// ---------------------------------------------------------------------------
// Google Meet
// ---------------------------------------------------------------------------
export interface MeetSpace {
  name: string;
  meetingUri?: string;
  meetingCode?: string;
}

export interface MeetConferenceRecord {
  name: string;
  startTime?: string;
  endTime?: string;
  space?: string;
}

export async function createMeetSpace(accessToken: string): Promise<MeetSpace> {
  return wsFetch<MeetSpace>('https://meet.googleapis.com/v2/spaces', accessToken, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function listMeetRecords(accessToken: string): Promise<MeetConferenceRecord[]> {
  const data = await wsFetch<{ conferenceRecords?: MeetConferenceRecord[] }>(
    'https://meet.googleapis.com/v2/conferenceRecords?pageSize=15',
    accessToken,
  );
  return data.conferenceRecords ?? [];
}

// ---------------------------------------------------------------------------
// Google Contacts / People API
// ---------------------------------------------------------------------------
export interface ContactPerson {
  resourceName: string;
  etag?: string;
  displayName: string;
  email?: string;
  phone?: string;
}

export interface UserProfileInfo {
  displayName?: string;
  email?: string;
}

interface RawPerson {
  resourceName: string;
  etag?: string;
  names?: Array<{ displayName?: string }>;
  emailAddresses?: Array<{ value?: string }>;
  phoneNumbers?: Array<{ value?: string }>;
}

export async function getUserProfile(accessToken: string): Promise<UserProfileInfo> {
  const data = await wsFetch<RawPerson>(
    'https://people.googleapis.com/v1/people/me?personFields=names,emailAddresses',
    accessToken,
  );
  return {
    displayName: data.names?.[0]?.displayName,
    email: data.emailAddresses?.[0]?.value,
  };
}

export async function listContacts(accessToken: string, pageSize = 30): Promise<ContactPerson[]> {
  const params = new URLSearchParams({
    personFields: 'names,emailAddresses,phoneNumbers',
    pageSize: String(pageSize),
  });
  const data = await wsFetch<{ connections?: RawPerson[] }>(
    `https://people.googleapis.com/v1/people/me/connections?${params.toString()}`,
    accessToken,
  );
  return (data.connections ?? []).map((p) => ({
    resourceName: p.resourceName,
    etag: p.etag,
    displayName: p.names?.[0]?.displayName ?? p.emailAddresses?.[0]?.value ?? 'Unnamed contact',
    email: p.emailAddresses?.[0]?.value,
    phone: p.phoneNumbers?.[0]?.value,
  }));
}

export async function createContact(
  accessToken: string,
  input: { givenName: string; familyName?: string; email?: string; phone?: string },
): Promise<ContactPerson> {
  const data = await wsFetch<RawPerson>(
    'https://people.googleapis.com/v1/people:createContact',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        names: [
          {
            givenName: input.givenName.trim(),
            familyName: input.familyName?.trim() || undefined,
          },
        ],
        emailAddresses: input.email?.trim() ? [{ value: input.email.trim() }] : undefined,
        phoneNumbers: input.phone?.trim() ? [{ value: input.phone.trim() }] : undefined,
      }),
    },
  );
  return {
    resourceName: data.resourceName,
    etag: data.etag,
    displayName: data.names?.[0]?.displayName ?? input.givenName.trim(),
    email: data.emailAddresses?.[0]?.value,
    phone: data.phoneNumbers?.[0]?.value,
  };
}

export async function deleteContact(accessToken: string, resourceName: string): Promise<void> {
  await wsFetch<void>(
    `https://people.googleapis.com/v1/${resourceName}:deleteContact`,
    accessToken,
    { method: 'DELETE' },
  );
}
