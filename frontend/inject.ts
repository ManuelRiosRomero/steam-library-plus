// Puts our controls into Steam's desktop library DOM. Plain DOM, no React patching.
// Anchors are resolved through Millennium's class map (stable friendly names), so hashed classes changing on a Steam update is fine.
import { findClassModule, appActionButtonClasses } from 'millennium';
import { openLibraryPlus } from './Modal';
import { getStatus, setStatus } from './status';
import { STATUSES, STATUS_COLOR, type Status } from './statuses';

declare const g_PopupManager: any;
declare const MainWindowBrowserManager: any;

const mainWindow = (): Window | undefined => g_PopupManager.GetExistingPopup('SP Desktop_uid0')?.window;

function injectPickButton(doc: Document) {
	doc.getElementById('lp-triage')?.remove(); // left over from an older build that had a second button
	if (doc.getElementById('lp-pick')) return;
	const cls = findClassModule((m: any) => m.SearchInput && m.Container)?.SearchInput;
	const row = cls ? doc.querySelector('.' + cls)?.parentElement : null;
	if (!row) return;
	const b = doc.createElement('button');
	b.id = 'lp-pick';
	b.title = 'Library Plus: pick a game for me, or sort my library';
	b.textContent = '🎲';
	b.style.cssText = 'background:none;border:0;color:#dcdedf;font-size:18px;cursor:pointer;padding:0 6px;line-height:1;';
	b.onclick = () => openLibraryPlus();
	row.appendChild(b);
}

function injectStatusSelect(doc: Document) {
	const p = String(MainWindowBrowserManager.m_lastLocation?.pathname ?? "").split("/"); // ["", "library", "app", "<appid>", ...]
	const appid = p[1] === "library" && p[2] === "app" ? Number(p[3]) : 0;
	const existing = [...doc.querySelectorAll('.lp-status')] as HTMLSelectElement[];
	if (!appid || (existing[0] && Number(existing[0].dataset.appid) !== appid)) existing.forEach((e) => e.remove());
	if (!appid) return;
	// The app page has two Play rows: the real one and a compact sticky copy shown when scrolled. Both get a dropdown.
	for (const play of doc.querySelectorAll('.' + appActionButtonClasses.PlayButtonContainer)) {
		const actionSection = play.parentElement; // PlayButtonContainer -> ActionSection -> Row (flex)
		if (!actionSection?.parentElement || actionSection.parentElement.querySelector('.lp-status')) continue;
		const sel = doc.createElement('select');
		sel.className = 'lp-status';
		sel.dataset.appid = String(appid);
		for (const s of ['', ...STATUSES]) {
			const o = doc.createElement('option');
			o.value = s;
			o.textContent = s || 'Status…';
			sel.appendChild(o);
		}
		sel.value = getStatus(appid) ?? '';
		sel.style.cssText = 'margin-left:12px;align-self:center;background:#23262e;color:#dcdedf;border:1px solid #3d4450;border-radius:2px;padding:6px 8px;font-size:13px;';
		sel.onchange = async () => {
			await setStatus(appid, (sel.value || null) as Status | null);
			doc.querySelectorAll<HTMLSelectElement>('.lp-status').forEach((o) => (o.value = sel.value));
			injectBadges(doc);
		};
		actionSection.insertAdjacentElement('afterend', sel);
	}
}


// Corner badge on every library grid tile. Tiles are .LibraryItemBox; the appid is in the artwork URL (/assets/<appid>/...).
function injectBadges(doc: Document) {
	for (const tile of doc.querySelectorAll<HTMLElement>('.LibraryItemBox')) {
		const src = tile.querySelector('img')?.src ?? '';
		const i = src.indexOf('/assets/');
		const appid = i >= 0 ? parseInt(src.slice(i + 8), 10) : 0;
		const status = appid ? getStatus(appid) : null;
		const old = tile.querySelector<HTMLElement>('.lp-badge');
		if (old && old.dataset.status === (status ?? '')) continue;
		old?.remove();
		if (!status) continue;
		const b = doc.createElement('div');
		b.className = 'lp-badge';
		b.dataset.status = status;
		b.textContent = status;
		b.style.cssText = `position:absolute;top:6px;left:6px;z-index:5;pointer-events:none;padding:2px 6px;border-radius:3px;font-size:11px;font-weight:700;letter-spacing:.3px;color:#fff;background:${STATUS_COLOR[status]};box-shadow:0 1px 3px rgba(0,0,0,.6);`;
		if (getComputedStyle(tile).position === 'static') tile.style.position = 'relative';
		tile.appendChild(b);
	}
}

export function startInjector() {
	const w = mainWindow();
	if (!w) { setTimeout(startInjector, 1000); return; }
	let timer: any;
	const tick = () => { injectPickButton(w.document); injectStatusSelect(w.document); injectBadges(w.document); };
	new (w as any).MutationObserver(() => { clearTimeout(timer); timer = setTimeout(tick, 150); }).observe(w.document.body, { childList: true, subtree: true });
	tick();
}
