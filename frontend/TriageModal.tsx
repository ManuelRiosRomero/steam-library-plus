import { DialogButton } from 'millennium';
import { useEffect, useRef, useState } from 'react';
import { triageList, Candidate } from './picker';
import { getStatus, setStatus } from './status';
import { STATUS_COLOR, type Status } from './statuses';
import { GameCard, useAchievements, btn, ago } from './ui';

declare const appStore: any;

// Keys match the button order. `null` = skip: advance without writing anything.
const ANSWERS: { key: string; label: string; status: Status | null; color?: string }[] = [
	{ key: '1', label: 'Want to play', status: 'Next Up', color: '#1a6fa8' },
	{ key: '2', label: 'Maybe', status: 'Maybe', color: STATUS_COLOR['Maybe'] },
	{ key: '3', label: 'Not for me', status: 'Dropped', color: '#6b2b2b' },
	{ key: '4', label: 'Skip', status: null },
];

/** The "Sort my library" tab. */
export function TriageBody() {
	const [list] = useState<Candidate[]>(() => triageList(appStore.allApps, getStatus));
	const [i, setI] = useState(0);
	const app = list[i];
	const ach = useAchievements(app?.appid);
	const root = useRef<HTMLDivElement>(null);

	const act = async (s: Status | null) => {
		if (!app) return;
		if (s) await setStatus(app.appid, s);
		setI((k) => k + 1);
	};

	// Number keys inside the popout window. Unmounting this tab tears the listener down,
	// so digits cannot fire status writes while the Pick tab is showing.
	useEffect(() => {
		const doc = root.current?.ownerDocument;
		if (!doc) return;
		const h = (e: KeyboardEvent) => { const a = ANSWERS.find((x) => x.key === e.key); if (a) act(a.status); };
		doc.addEventListener('keydown', h);
		return () => doc.removeEventListener('keydown', h);
	}, [app]);

	const hook = app ? (app.minutes_playtime_forever ? `Played ${ago(app.rt_last_time_played)}. Worth going back to?` : 'Never played. Keep it on the list?') : '';

	return (
		<>
			<div ref={root} style={{ textAlign: 'center', opacity: 0.7, fontSize: 13, marginBottom: 10 }}>
				{app ? `${i + 1} of ${list.length} without a status · keys ${ANSWERS.map((a) => a.key).join(' / ')}` : ''}
			</div>
			{!app ? (
				<div style={{ textAlign: 'center', fontSize: 18, padding: 40 }}>All sorted. Nothing left without a status.</div>
			) : (
				<>
					<GameCard app={app} hook={hook} status={null} ach={ach} />
					<div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
						{ANSWERS.map((a) => (
							<DialogButton key={a.key} onClick={() => act(a.status)} style={{ ...btn, padding: '8px 12px', ...(a.color ? { background: a.color } : {}) }}>
								{a.key} · {a.label}
							</DialogButton>
						))}
					</div>
				</>
			)}
		</>
	);
}
