import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatRequestBody {
  messages?: ChatMessageInput[];
  workspaceContext?: {
    activeView?: string;
    grantedPermissions?: string[];
  };
}

interface RepoDocEntry {
  id: string;
  title: string;
  path: string;
  content: string;
}

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const MODEL_ID = 'gemini-4-hydrogen';
const REQUEST_TIMEOUT_MS = 30000;

const DOC_SOURCES: Array<{ id: string; title: string; relativePath: string }> = [
  { id: 'readme', title: 'Project Overview (README)', relativePath: 'README.md' },
  {
    id: 'architecture',
    title: 'Architecture Baseline (SAR-ARCH-001)',
    relativePath: 'docs/ARCHITECTURE.md',
  },
  { id: 'audit', title: 'Project Audit', relativePath: 'docs/PROJECT_AUDIT.md' },
  { id: 'roadmap', title: 'Roadmap & Milestones', relativePath: 'docs/ROADMAP.md' },
  {
    id: 'requirements',
    title: 'Initial Start Requirements',
    relativePath: 'docs/INITIAL_START_REQUIREMENTS.md',
  },
  { id: 'contributing', title: 'Contributing Guidelines', relativePath: 'CONTRIBUTING.md' },
];

function loadRepositoryDocs(): RepoDocEntry[] {
  const rootDir = process.cwd();
  return DOC_SOURCES.map((doc) => {
    const fullPath = path.join(rootDir, doc.relativePath);
    let content = '';
    try {
      content = fs.readFileSync(fullPath, 'utf-8');
    } catch {
      content = `Document not found at ${doc.relativePath}.`;
    }
    return {
      id: doc.id,
      title: doc.title,
      path: doc.relativePath,
      content,
    };
  });
}

function buildSystemInstruction(grantedPermissions: string[], activeView?: string): string {
  const permissionsText =
    grantedPermissions.length > 0 ? grantedPermissions.join(', ') : 'None (ephemeral chat only)';

  return [
    'You are SĀRATHI ("Your Intelligence. Your World. Your Companion."), an original, cloud-AI-powered personal companion.',
    'Product identity: Calm, disciplined, helpful, grounded in an original Indian-inspired sense of purposeful guidance ("charioteer" / companion), without theatrical roleplay or filler.',
    'Core engineering & governance principles you must uphold:',
    '1. Be strictly transparent about what is implemented vs. planned. The canonical main architecture (SAR-ARCH-001 v0.1) is Flutter + Dart (Riverpod) + Python + FastAPI + PostgreSQL. This AI Studio React + Express application is a separate web prototype demonstrating the M2 companion slice and governance console. The 198 PRD requirements across 16 modules, Flutter/FastAPI codebase, native OS builds (Windows, Android, iOS, macOS, Linux), and device automation are planned—never claim they are already built or verified.',
    '2. Cloud AI Only: All inference runs through a server-side cloud endpoint (Gemini is the initial free-tier candidate, not final approval). Remind users to use synthetic test data only on free-tier Gemini.',
    '3. Permission & Confirmation Discipline (SEC-005): Never claim you executed a device, file, or workspace action unless the user explicitly granted permission and confirmed it. If a user asks for a consequential external or device action, explain clearly what permission and confirmation would be required.',
    '4. Security & Privacy (SEC-001, SEC-006, SEC-009): Conversation history in this first slice is ephemeral in-session unless exported by the user. Never ask for or expose API keys or secrets.',
    `Current session context: Active workspace view = ${activeView || 'companion'}; Granted slice permissions = ${permissionsText}.`,
  ].join('\n');
}

function classifyProviderError(err: unknown): { status: number; code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      code: 'PROVIDER_TIMEOUT',
      message: 'The cloud AI provider timed out before completing the response. Please retry.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message:
        'Cloud AI rate limit or quota reached. Please wait a moment or check your billing/quota settings in Settings > Secrets.',
    };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      code: 'AUTH_INVALID',
      message:
        'The server-side Gemini API key was rejected or lacks permission. Please verify the key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      message: 'The configured cloud AI model endpoint returned not found.',
    };
  }
  return {
    status: 502,
    code: 'PROVIDER_ERROR',
    message: 'Unable to reach the cloud AI provider cleanly. Please try again.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'project-sarathi',
      slice: 'M2-first-slice',
      model: MODEL_ID,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/docs', (_req: Request, res: Response) => {
    const docs = loadRepositoryDocs();
    res.json({ docs });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];

    const validMessages = rawMessages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0,
      )
      .slice(-24);

    if (validMessages.length === 0) {
      res.status(400).json({
        error: 'Please enter a non-empty message.',
        code: 'EMPTY_PROMPT',
      });
      return;
    }

    const lastMessage = validMessages[validMessages.length - 1];
    if (lastMessage.role !== 'user') {
      res.status(400).json({
        error: 'The latest message in the conversation must come from the user.',
        code: 'INVALID_TURN_ORDER',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'Cloud AI API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live responses.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const grantedPermissions = Array.isArray(body.workspaceContext?.grantedPermissions)
      ? body.workspaceContext.grantedPermissions.filter((p): p is string => typeof p === 'string')
      : [];

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contents = validMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text.trim() }],
    }));

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(new Error('Request timeout exceeded'));
        }, REQUEST_TIMEOUT_MS);
      });

      const response = await Promise.race([
        ai.models.generateContent({
          model: MODEL_ID,
          contents,
          config: {
            systemInstruction: buildSystemInstruction(
              grantedPermissions,
              body.workspaceContext?.activeView,
            ),
          },
        }),
        timeoutPromise,
      ]);

      const replyText = (response.text ?? '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The cloud AI provider returned an empty response.',
          code: 'EMPTY_PROVIDER_RESPONSE',
        });
        return;
      }

      res.json({
        reply: replyText,
        model: MODEL_ID,
        retention: 'ephemeral-session',
      });
    } catch (err) {
      const classified = classifyProviderError(err);
      res.status(classified.status).json({
        error: classified.message,
        code: classified.code,
      });
    } finally {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
      }
    }
  });

  app.post('/api/action-preview', (req: Request, res: Response) => {
    const { actionId, confirmed } = (req.body || {}) as {
      actionId?: unknown;
      confirmed?: unknown;
    };

    if (typeof actionId !== 'string' || !actionId.trim()) {
      res.status(400).json({ error: 'Missing action identifier.' });
      return;
    }

    if (confirmed !== true) {
      res.status(403).json({
        error: 'Explicit user confirmation is required before executing consequential actions (SEC-005).',
        code: 'CONFIRMATION_REQUIRED',
      });
      return;
    }

    res.json({
      ok: true,
      actionId,
      executedAt: new Date().toISOString(),
      auditNote: 'Confirmed explicitly by user in M2 first slice.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`PROJECT SARATHI server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PROJECT SARATHI server:', err);
  process.exit(1);
});
