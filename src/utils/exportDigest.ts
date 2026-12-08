export const MAX_EXPORT_MESSAGES = 100;
export const MAX_EXPORT_MESSAGE_CHARS = 4000;

export interface ExportDigestMessageInput {
  role: 'user' | 'assistant';
  mode?: string;
  timestamp?: string;
  text: string;
}

function sanitizeExportControlText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizeExportDigestMessages(messages: ExportDigestMessageInput[]): Array<{
  role: 'user' | 'assistant';
  mode: string;
  timestamp: string;
  text: string;
}> {
  return messages
    .filter(
      (m) =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.text === 'string',
    )
    .slice(-MAX_EXPORT_MESSAGES)
    .map((m) => ({
      role: m.role,
      mode: typeof m.mode === 'string' ? sanitizeExportControlText(m.mode, 24) : 'companion',
      timestamp: typeof m.timestamp === 'string' ? sanitizeExportControlText(m.timestamp, 32) : '',
      text: sanitizeExportControlText(m.text, MAX_EXPORT_MESSAGE_CHARS),
    }));
}

export async function computeExportMessagesHash(
  messages: ExportDigestMessageInput[],
): Promise<string> {
  const canonical = JSON.stringify(normalizeExportDigestMessages(messages));
  const encoded = new TextEncoder().encode(canonical);
  const digestBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digestBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
