// Per-game achievement counts from the Steam client (~300 ms per call).
// Cached in memory for the session and in localStorage for a week, so big fetches only hurt once.
declare const SteamClient: any;

export interface AchievementSummary { done: number; total: number }

const STORE_KEY = 'lp.achievements';
const TTL_MS = 7 * 24 * 3600 * 1000;

const resolved = new Map<number, AchievementSummary>();
const pending = new Map<number, Promise<AchievementSummary>>();

function loadStore() {
	try {
		const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}');
		const now = Date.now();
		for (const [id, v] of Object.entries<any>(raw)) if (now - v.ts < TTL_MS) resolved.set(Number(id), { done: v.done, total: v.total });
	} catch {}
}
loadStore();

let saveTimer: any;
function saveStore() {
	clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		try {
			const out: Record<string, any> = {};
			const ts = Date.now();
			resolved.forEach((v, id) => (out[id] = { ...v, ts }));
			localStorage.setItem(STORE_KEY, JSON.stringify(out));
		} catch {}
	}, 500);
}

/** Sync read of an already-fetched result (undefined if not fetched yet). */
export const peekAchievements = (appid: number) => resolved.get(appid);

export function getAchievements(appid: number): Promise<AchievementSummary> {
	const known = resolved.get(appid);
	if (known) return Promise.resolve(known);
	let p = pending.get(appid);
	if (!p) {
		p = SteamClient.Apps.GetMyAchievementsForApp(String(appid))
			.then((r: any) => {
				const list: any[] = r?.data?.rgAchievements ?? [];
				const s = { done: list.filter((a) => a.bAchieved).length, total: list.length };
				resolved.set(appid, s);
				saveStore();
				return s;
			})
			.catch(() => ({ done: 0, total: 0 }));
		pending.set(appid, p!);
	}
	return p!;
}

/** Fetch many; onProgress(done, total) fires after each one. */
export async function prefetchAchievements(appids: number[], onProgress?: (done: number, total: number) => void) {
	const todo = appids.filter((id) => !resolved.has(id));
	let done = 0;
	onProgress?.(0, todo.length);
	for (const id of todo) {
		await getAchievements(id);
		onProgress?.(++done, todo.length);
	}
}
