import type { MemoryNote } from '../types/sarathi';

export function chatMemory(notes: readonly MemoryNote[], memoryPaused: boolean) {
  return {
    memoryPaused,
    memoryNotes: memoryPaused ? [] : notes.map(({ label, category, pinned }) => ({
      label, category, pinned,
    })),
  };
}
