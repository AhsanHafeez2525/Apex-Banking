export enum JournalEntryStatus {
  PENDING = 'PENDING',
  POSTED = 'POSTED',
  REVERSED = 'REVERSED',
}

export const JournalEntryTransitions: Record<JournalEntryStatus, JournalEntryStatus[]> = {
  [JournalEntryStatus.PENDING]: [JournalEntryStatus.POSTED],
  [JournalEntryStatus.POSTED]: [JournalEntryStatus.REVERSED],
  [JournalEntryStatus.REVERSED]: [],
};
