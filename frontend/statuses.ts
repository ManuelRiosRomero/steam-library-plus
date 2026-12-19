// The status names, in priority order. Imported by status.ts and hideCollections.ts, which
// import each other — keeping the names here is what stops the two from needing a hand-synced copy.
// Order is load-bearing: getStatus() returns the first match, and the sidebar sorts by this index.
export const STATUSES = ['Playing', 'Next Up', 'Maybe', 'Finished', 'Dropped'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_COLOR: Record<Status, string> = { 'Playing': '#4c9a2a', 'Next Up': '#1a9fff', 'Maybe': '#a87d1a', 'Finished': '#6b6f78', 'Dropped': '#8a3b3b' };
