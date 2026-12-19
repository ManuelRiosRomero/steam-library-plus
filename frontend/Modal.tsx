// The single Library Plus popout window. Owns the window handle and the tab row;
// the two tabs live in PickModal.tsx and TriageModal.tsx and render as plain fragments.
import { ModalRoot, DialogButton, showModal } from 'millennium';
import { useState } from 'react';
import { btn, belowTitleStrip, mainWindow } from './ui';
import { PickBody } from './PickModal';
import { TriageBody } from './TriageModal';

const TABS = [
	{ id: 'pick', label: '🎲 Pick for me' },
	{ id: 'triage', label: '🗂 Sort my library' },
] as const;
export type Tab = (typeof TABS)[number]['id'];

let handle: { Close: () => void } | null = null;
const close = () => { try { handle?.Close(); } catch {} handle = null; };

function LibraryPlusModal({ initial }: { initial: Tab }) {
	const [tab, setTab] = useState<Tab>(initial);
	return (
		<ModalRoot className="LibraryPlusModal" onCancel={close} closeModal={close}>
			{/* belowTitleStrip goes on the first child only: the top 64px of a popout is an invisible drag strip that swallows clicks. */}
			<div style={{ ...belowTitleStrip, display: 'flex', gap: 6, marginBottom: 12, justifyContent: 'center' }}>
				{TABS.map((t) => (
					<DialogButton key={t.id} onClick={() => setTab(t.id)} style={{ ...btn, padding: '6px 12px', opacity: tab === t.id ? 1 : 0.55 }}>
						{t.label}
					</DialogButton>
				))}
			</div>
			{/* Conditional, not hidden: unmounting the triage tab also unbinds its number-key listener. */}
			{tab === 'pick' ? <PickBody close={close} /> : <TriageBody />}
		</ModalRoot>
	);
}

export function openLibraryPlus(tab: Tab = 'pick', parent?: EventTarget) {
	close();
	handle = showModal(<LibraryPlusModal initial={tab} />, parent ?? mainWindow(), { strTitle: 'Library Plus', popupWidth: 560, popupHeight: 760 });
}
