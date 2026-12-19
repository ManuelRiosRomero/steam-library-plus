import { DialogButton } from 'millennium';
import { useEffect, useState } from 'react';
import { rank, Candidate, Mood, MOODS, completion, QUICK_TAGS } from './picker';
import { getStatus, setStatus } from './status';
import { type Status } from './statuses';
import { prefetchAchievements, peekAchievements, AchievementSummary } from './achievements';
import { GameCard, useAchievements, btn, ago, tagNames } from './ui';

declare const appStore: any;
declare const SteamClient: any;

const INCLUDE_KEY = 'lp.includeUninstalled';
const readInclude = () => { try { return localStorage.getItem(INCLUDE_KEY) === '1'; } catch { return false; } };
const writeInclude = (v: boolean) => { try { localStorage.setItem(INCLUDE_KEY, v ? '1' : '0'); } catch {} };

function hook(a: Candidate, mood: Mood, ach?: AchievementSummary): string {
	const pct = Math.round(completion(ach) * 100);
	if (mood === 'finish' && ach?.total) return `You are ${pct}% through (${ach.done} of ${ach.total} achievements). Finish it!`;
	if (mood === 'new') return `Never played. ${a.review_percentage_with_bombs ?? '?'}% positive on Steam.`;
	if (mood === 'quick') return `Good for a short session: tagged ${tagNames(a, 3, QUICK_TAGS).join(', ')}.`;
	if (!a.minutes_playtime_forever) return 'Still untouched. Give it a first try.';
	if (ach?.total && pct >= 50) return `Already ${pct}% of achievements. Close it out!`;
	return `Last played ${ago(a.rt_last_time_played)}. Pick up where you left off.`;
}

/** The "Pick for me" tab. `close` shuts the whole Library Plus window. */
export function PickBody({ close }: { close: () => void }) {
	const [mood, setMood] = useState<Mood>('surprise');
	const [include, setInclude] = useState(readInclude);
	const [ready, setReady] = useState(false);
	const [progress, setProgress] = useState('');
	const [list, setList] = useState<Candidate[]>([]);
	const [i, setI] = useState(0);
	// Bumped on every mood click so re-picking the mood you are already on re-runs rank().
	// Without it React bails out of the identical setMood and "Surprise me" never rerolls.
	const [nonce, setNonce] = useState(0);
	const [, bump] = useState(0);
	const refresh = () => bump((n) => n + 1);

	// "Finish something" needs achievement counts for every played game in the pool; fetch the missing ones, then rank.
	useEffect(() => {
		setReady(false);
		const all: Candidate[] = appStore.allApps;
		const need = mood === 'finish'
			? all.filter((a) => a.app_type === 1 && (a.installed || include) && a.minutes_playtime_forever > 0 && !peekAchievements(a.appid)).map((a) => a.appid)
			: [];
		let live = true;
		prefetchAchievements(need, (d, t) => live && setProgress(t ? ` ${d}/${t}` : '')).then(() => {
			if (!live) return;
			setList(rank(all, mood, { statusOf: getStatus, achievementsOf: peekAchievements, includeUninstalled: include }));
			setI(0);
			setReady(true);
		});
		return () => { live = false; };
	}, [mood, include, nonce]);

	const app = list[i];
	const ach = useAchievements(app?.appid);
	const status = app ? getStatus(app.appid) : null;
	const next = () => setI((k) => (list.length ? (k + 1) % list.length : 0));
	const play = () => {
		if (!app) return;
		if (app.installed) SteamClient.Apps.RunGame(String(app.appid), '', 0, 0);
		else SteamClient.Installs.OpenInstallWizard([app.appid]);
		close();
	};
	const mark = async (s: Status) => { if (!app) return; await setStatus(app.appid, status === s ? null : s); refresh(); };
	const toggleInclude = () => { const v = !include; writeInclude(v); setInclude(v); };

	return (
		<>
			<div style={{ display: 'flex', gap: 6, marginBottom: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
				{MOODS.map((m) => (
					<DialogButton key={m.id} title={m.hint} onClick={() => { setMood(m.id); setNonce((n) => n + 1); }} style={{ ...btn, padding: '6px 10px', opacity: mood === m.id ? 1 : 0.55 }}>
						{m.label}
					</DialogButton>
				))}
			</div>
			<label style={{ display: 'block', textAlign: 'center', fontSize: 12, opacity: 0.75, marginBottom: 12, cursor: 'pointer' }}>
				<input type="checkbox" checked={include} onChange={toggleInclude} style={{ marginRight: 6 }} />
				Include games I have not installed
			</label>
			{!ready ? (
				<div style={{ textAlign: 'center', opacity: 0.7 }}>Checking your achievements…{progress}</div>
			) : !app ? (
				<div style={{ textAlign: 'center', opacity: 0.8 }}>Nothing fits this mood. Try another one{include ? '' : ', or include not-installed games'}.</div>
			) : (
				<>
					<GameCard app={app} hook={hook(app, mood, ach)} status={status} ach={ach} />
					<div style={{ display: 'flex', gap: 6, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
						<DialogButton onClick={play} style={{ ...btn, background: '#5c7e10' }}>{app.installed ? 'Play' : 'Install'}</DialogButton>
						<DialogButton onClick={next} style={btn}>Next ({i + 1}/{list.length})</DialogButton>
						<DialogButton onClick={() => mark('Next Up')} style={btn}>{status === 'Next Up' ? 'Unmark Next Up' : 'Next Up'}</DialogButton>
						<DialogButton onClick={() => mark('Finished').then(next)} style={btn}>Finished</DialogButton>
						<DialogButton onClick={() => mark('Dropped').then(next)} style={{ ...btn, background: '#6b2b2b' }} title="Never suggest this game again">Not for me</DialogButton>
					</div>
				</>
			)}
		</>
	);
}
