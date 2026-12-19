import { definePlugin, Field, DialogButton, TextField, Dropdown, Toggle } from 'millennium';
import { useState } from 'react';
import { getStatus, setStatus, ensureCollections } from './status';
import { STATUSES, type Status } from './statuses';
import { rank, selfCheck } from './picker';
import { openLibraryPlus } from './Modal';
import { startInjector } from './inject';
import { getAchievements } from './achievements';
import { initHideCollections, showStatusCollections, setShowStatusCollections } from './hideCollections';

declare const appStore: any;

const Icon = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 5 }}>
		<rect x="3" y="3" width="18" height="18" rx="3" />
		<circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
		<circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
		<circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
	</svg>
);

const statusOptions = [{ data: '', label: '(none)' }, ...STATUSES.map((s) => ({ data: s, label: s }))];

const Panel = () => {
	const apps: any[] = appStore.allApps;
	const installed = apps.filter((a) => a.installed && a.app_type === 1);
	const [appid, setAppid] = useState('');
	const [msg, setMsg] = useState('');
	const [showCols, setShowCols] = useState(showStatusCollections);
	const id = Number(appid);
	const name = appStore.GetAppOverviewByAppID(id)?.display_name ?? '';

	const apply = async (s: Status | '') => {
		try { await setStatus(id, s || null); setMsg(`${name}: ${getStatus(id) ?? 'none'}`); }
		catch (e: any) { setMsg('error: ' + e.message); }
	};

	return (
		<>
			<Field label="Pick for me" description="Installed games, not Finished/Dropped. Choose a mood in the window.">
				<DialogButton onClick={() => openLibraryPlus('pick')}>Pick</DialogButton>
			</Field>
			<Field label="Sort my library" description="Go through games with no status: want to play / maybe / not for me / skip.">
				<DialogButton onClick={() => openLibraryPlus('triage')}>Triage</DialogButton>
			</Field>
			<Field label="Show status collections in the sidebar" description="Playing / Next Up / Maybe / Finished / Dropped sit at the bottom of the library sidebar. Turn this off to hide them — they still exist and still sync.">
				<Toggle value={showCols} onChange={(v: boolean) => { setShowCols(v); setShowStatusCollections(v); }} />
			</Field>
			<Field label="Library" description={`${apps.length} apps, ${installed.length} installed games`} />
			<Field label="Set status (debug)" description={name ? `${name} — ${getStatus(id) ?? 'none'}` : 'type an appid'} childrenLayout="below">
				<TextField value={appid} onChange={(e: any) => setAppid(e.target.value)} />
				<Dropdown rgOptions={statusOptions} selectedOption={getStatus(id) ?? ''} onChange={(o) => apply(o.data)} disabled={!name} />
				<div>{msg}</div>
			</Field>
		</>
	);
};

export default definePlugin(() => {
	selfCheck();
	initHideCollections();
	startInjector();
	// Console access for testing: LibraryPlus.pick(), LibraryPlus.rank('finish'), LibraryPlus.setStatus(appid, 'Next Up'), ...
	(window as any).LibraryPlus = {
		pick: () => openLibraryPlus('pick'), triage: () => openLibraryPlus('triage'), getStatus, setStatus, ensureCollections, getAchievements,
		rank: (mood: any) => rank(appStore.allApps, mood, { statusOf: getStatus, achievementsOf: () => undefined }).map((a) => a.display_name),
	};
	console.log('[LibraryPlus] loaded');
	return { title: 'Library Plus', icon: <Icon />, content: <Panel /> };
});
