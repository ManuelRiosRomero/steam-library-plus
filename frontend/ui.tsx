// Small shared pieces for the Pick and Triage windows.
import { useEffect, useState } from 'react';
import { Candidate, completion } from './picker';
import { AchievementSummary, getAchievements } from './achievements';
import { Status, STATUS_COLOR } from './statuses';

declare const appStore: any;
declare const g_PopupManager: any;

// Modals must be parented to the visible main window, not the headless SharedJSContext.
export const mainWindow = () => g_PopupManager.GetExistingPopup('SP Desktop_uid0')?.window ?? window;

export const hours = (m: number) => (m ? (m < 60 ? `${m} min` : `${(m / 60).toFixed(m < 600 ? 1 : 0)} h`) : 'never played');
export const ago = (t: number) => {
	if (!t) return 'never';
	const d = Math.floor((Date.now() / 1000 - t) / 86400);
	return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : d < 365 ? `${Math.round(d / 30)} months ago` : `${(d / 365).toFixed(1)} years ago`;
};
export const tagNames = (a: Candidate, n = 4, only?: number[]) =>
	(a.store_tag ?? []).filter((t) => !only || only.includes(t)).slice(0, n).map((t) => appStore.GetLocalizationForStoreTag(t)).filter(Boolean);

export const btn = { width: 'auto', minWidth: 0, padding: '8px 14px' } as const;
// Popout windows have an invisible 64px drag strip at the top; nothing there receives clicks.
export const belowTitleStrip = { marginTop: 44, WebkitAppRegion: 'no-drag' } as any;

export const Chip = ({ children, color = '#2a475e' }: { children: any; color?: string }) => (
	<span style={{ background: color, color: '#c6d4df', padding: '2px 8px', borderRadius: 3, fontSize: 12 }}>{children}</span>
);

/** Achievement summary for the shown game, fetched on demand. */
export function useAchievements(appid?: number): AchievementSummary | undefined {
	const [a, setA] = useState<AchievementSummary>();
	useEffect(() => {
		setA(undefined);
		if (!appid) return;
		let live = true;
		getAchievements(appid).then((r) => live && setA(r));
		return () => { live = false; };
	}, [appid]);
	return a;
}

export function GameCard({ app, hook, status, ach }: { app: Candidate; hook: string; status: Status | null; ach?: AchievementSummary }) {
	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
			<img src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${app.appid}/header.jpg`} style={{ width: 460, borderRadius: 4 }} />
			<div style={{ fontSize: 22, fontWeight: 700, textAlign: 'center' }}>{app.display_name}</div>
			<div style={{ fontSize: 15, color: '#66c0f4', textAlign: 'center' }}>{hook}</div>
			{ach && ach.total > 0 && (
				<div style={{ width: 460 }}>
					<div style={{ height: 6, background: '#1b2838', borderRadius: 3 }}>
						<div style={{ height: 6, width: `${completion(ach) * 100}%`, background: '#66c0f4', borderRadius: 3 }} />
					</div>
					<div style={{ fontSize: 12, opacity: 0.7, marginTop: 3 }}>{ach.done}/{ach.total} achievements</div>
				</div>
			)}
			<div style={{ fontSize: 13, opacity: 0.8, textAlign: 'center' }}>
				{hours(app.minutes_playtime_forever)} · last played {ago(app.rt_last_time_played)} · {app.review_percentage_with_bombs ?? '?'}% positive
			</div>
			<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
				{status && <Chip color={STATUS_COLOR[status]}>{status}</Chip>}
				{!app.installed && <Chip color="#5a3b1a">Not installed</Chip>}
				{tagNames(app).map((t) => <Chip key={t}>{t}</Chip>)}
			</div>
		</div>
	);
}
