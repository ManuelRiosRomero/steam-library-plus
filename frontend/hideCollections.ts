// Pins the status collections to the bottom of Steam's library sidebar (and hides them if asked)
// without touching the DOM: Steam's sidebar reads the MobX computed `collectionStore.userCollections`,
// so we wrap its derivation. Our own code reads the untouched list through `allUserCollections()`.

import { STATUSES } from './statuses';

declare const collectionStore: any;

const SHOW_KEY = 'lp.showStatusCollections';
export const showStatusCollections = () => { try { return localStorage.getItem(SHOW_KEY) !== '0'; } catch { return true; } };

// 0 for the user's own collections (they sort first, keeping Steam's order among themselves),
// then 1..n for the status collections in STATUSES order, so Dropped lands last.
const order = (c: any) => (STATUSES as readonly string[]).indexOf(c.displayName) + 1;
let original: ((this: any) => any[]) | null = null;

function computedValue() {
	const sym = Object.getOwnPropertySymbols(collectionStore).find((s) => s.toString() === 'Symbol(mobx administration)');
	return sym ? collectionStore[sym]?.values_?.get('userCollections') : undefined;
}

/** The unfiltered list, for the plugin's own use. */
export function allUserCollections(): any[] {
	const cv = computedValue();
	return original && cv ? original.call(collectionStore) : collectionStore.userCollections;
}

function apply(hide: boolean, recomputeNow: boolean) {
	const cv = computedValue();
	if (!cv) { console.warn('[LibraryPlus] could not find userCollections computed; sidebar not reordered'); return; }
	if (!original) original = cv.derivation;
	const orig = original!;
	cv.derivation = function (this: any) {
		const all = orig.call(this);
		// slice() first: sorting orig's return value in place would mutate Steam's own derived array.
		return (hide ? all.filter((c: any) => !order(c)) : all.slice()).sort((x: any, y: any) => order(x) - order(y));
	};
	cv.dependenciesState_ = 2; // STALE: force the next read to recompute
	cv.onBecomeStale_?.();
	// At plugin start the store is not initialized yet and reading it throws; Steam reads it itself once ready.
	if (recomputeNow) { try { void collectionStore.userCollections; } catch {} }
}

export function setShowStatusCollections(show: boolean) {
	try { localStorage.setItem(SHOW_KEY, show ? '1' : '0'); } catch {}
	apply(!show, true);
}

export function initHideCollections() {
	// Always applied: the reorder is wanted whether or not the collections are hidden.
	try { apply(!showStatusCollections(), false); } catch (e) { console.warn('[LibraryPlus] hideCollections init failed', e); }
}
