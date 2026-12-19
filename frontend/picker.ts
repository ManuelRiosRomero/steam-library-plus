import { Status } from './status';
import { AchievementSummary } from './achievements';

export interface Candidate {
	appid: number;
	display_name: string;
	installed: boolean;
	app_type: number;
	minutes_playtime_forever: number;
	rt_last_time_played: number;
	review_percentage_with_bombs?: number;
	store_tag?: number[];
}

export type Mood = 'finish' | 'new' | 'quick' | 'surprise';
export const MOODS: { id: Mood; label: string; hint: string }[] = [
	{ id: 'finish', label: 'Finish something', hint: 'closest to 100% achievements' },
	{ id: 'new', label: 'Something new', hint: 'never played, best reviewed first' },
	{ id: 'quick', label: 'Quick session', hint: 'tagged Short / Casual / Arcade / Roguelike / Puzzle / Relaxing' },
	{ id: 'surprise', label: 'Surprise me', hint: 'random, Next Up first' },
];

// Steam store tag ids (verified in NOTES.md).
export const QUICK_TAGS = [4234 /* Short */, 597 /* Casual */, 1773 /* Arcade */, 1716 /* Roguelike */, 3959 /* Roguelite */, 1664 /* Puzzle */, 1654 /* Relaxing */];

export interface RankContext {
	statusOf: (appid: number) => Status | null;
	achievementsOf: (appid: number) => AchievementSummary | undefined; // undefined = unknown
	includeUninstalled?: boolean;
}

export const completion = (a?: AchievementSummary) => (a && a.total > 0 ? a.done / a.total : 0);

/** Ordered list of candidates for a mood. Index 0 is the pick; "Next" walks down the list. */
export function rank<T extends Candidate>(apps: T[], mood: Mood, ctx: RankContext, rand = Math.random): T[] {
	const pool = apps.filter((a) => (a.installed || ctx.includeUninstalled) && a.app_type === 1 && !['Finished', 'Dropped'].includes(ctx.statusOf(a.appid) as string));
	const statusRank = (a: T) => ({ Playing: 0, 'Next Up': 1, Maybe: 2 } as Record<string, number>)[ctx.statusOf(a.appid) ?? ''] ?? 3;
	const review = (a: T) => a.review_percentage_with_bombs ?? 0;
	let list: T[];
	switch (mood) {
		case 'finish':
			list = pool
				.filter((a) => a.minutes_playtime_forever > 0 && completion(ctx.achievementsOf(a.appid)) < 1)
				.sort((x, y) => completion(ctx.achievementsOf(y.appid)) - completion(ctx.achievementsOf(x.appid)) || y.minutes_playtime_forever - x.minutes_playtime_forever);
			break;
		case 'new':
			list = pool.filter((a) => !a.minutes_playtime_forever).sort((x, y) => review(y) - review(x));
			break;
		case 'quick':
			list = pool.filter((a) => (a.store_tag ?? []).some((t) => QUICK_TAGS.includes(t))).sort((x, y) => review(y) - review(x));
			break;
		default:
			// Fisher-Yates. sort(() => rand() - 0.5) is not a uniform shuffle and keeps resurfacing the same games.
			list = [...pool];
			for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
	}
	// Playing / Next Up / Maybe always float to the top, keeping the mood's order inside each group.
	return list.map((a, i) => ({ a, i })).sort((x, y) => statusRank(x.a) - statusRank(y.a) || x.i - y.i).map((x) => x.a);
}

/** Games with no status yet, for the triage questionnaire: never played first, best reviewed first. */
export function triageList<T extends Candidate>(apps: T[], statusOf: (appid: number) => Status | null): T[] {
	const review = (a: T) => a.review_percentage_with_bombs ?? 0;
	return apps
		.filter((a) => a.app_type === 1 && !statusOf(a.appid))
		.sort((x, y) => Number(!!x.minutes_playtime_forever) - Number(!!y.minutes_playtime_forever) || review(y) - review(x));
}

// Self-check: fails loudly if the ranking rules break. Runs once at load.
export function selfCheck(): void {
	const mk = (appid: number, extra: Partial<Candidate> = {}): Candidate => ({ appid, display_name: String(appid), installed: true, app_type: 1, minutes_playtime_forever: 0, rt_last_time_played: 0, review_percentage_with_bombs: 50, ...extra });
	const status: Record<number, Status> = { 1: 'Finished', 2: 'Next Up', 3: 'Dropped', 5: 'Maybe' };
	const ach: Record<number, AchievementSummary> = { 4: { done: 9, total: 10 }, 5: { done: 1, total: 10 }, 7: { done: 10, total: 10 } };
	const ctx: RankContext = { statusOf: (id) => status[id] ?? null, achievementsOf: (id) => ach[id] };
	const apps = [
		mk(1, { minutes_playtime_forever: 100 }), // Finished: never picked
		mk(2, { minutes_playtime_forever: 30, review_percentage_with_bombs: 60 }), // Next Up
		mk(3), // Dropped: never picked
		mk(4, { minutes_playtime_forever: 50 }), // 90% achievements
		mk(5, { minutes_playtime_forever: 500 }), // Maybe, 10% achievements
		mk(6, { installed: false }), // not installed: never picked
		mk(7, { minutes_playtime_forever: 20 }), // 100%: excluded from finish
		mk(8, { review_percentage_with_bombs: 95 }), // never played, top review
		mk(9, { review_percentage_with_bombs: 70, store_tag: [4234] }), // never played, Short
	];
	const ids = (m: Mood) => rank(apps, m, ctx, () => 0.5).map((a) => a.appid);
	const assert = (ok: boolean, msg: string) => { if (!ok) throw new Error('[LibraryPlus selfCheck] ' + msg + ' got ' + JSON.stringify({ finish: ids('finish'), new: ids('new'), quick: ids('quick'), surprise: ids('surprise') })); };
	assert(JSON.stringify(ids('finish')) === '[2,5,4]', 'finish: Next Up then Maybe then the rest by completion; 100% and unplayed excluded');
	assert(JSON.stringify(ids('new')) === '[8,9]', 'new: never played by review');
	assert(JSON.stringify(ids('quick')) === '[9]', 'quick: Short tag only');
	const s = ids('surprise');
	assert(s[0] === 2 && s.length === 6 && !s.includes(1) && !s.includes(3) && !s.includes(6), 'surprise: Next Up first, excludes Finished/Dropped/uninstalled');
	assert(s[1] === 5, 'surprise: Maybe floats below Next Up but above games with no status');
	assert(rank(apps, 'surprise', { ...ctx, includeUninstalled: true }, () => 0.5).length === 7, 'includeUninstalled adds the uninstalled game');
	assert(JSON.stringify(triageList(apps, ctx.statusOf).map((a) => a.appid)) === '[8,9,6,4,7]', 'triage: no-status games only (Maybe leaves the queue), never played first, by review');
}
