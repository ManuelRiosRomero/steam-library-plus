// Game status stored as plain Steam collections. No other storage.
import { allUserCollections } from './hideCollections';
import { STATUSES, type Status } from './statuses';

declare const collectionStore: any;
declare const appStore: any;

export { STATUSES, type Status } from './statuses';

function findCollection(name: Status): any | undefined {
	return allUserCollections().find((c: any) => c.displayName === name && !c.bIsDynamic);
}

export async function ensureCollections(): Promise<void> {
	for (const name of STATUSES) {
		if (findCollection(name)) continue;
		await collectionStore.NewUnsavedCollection(name, undefined, []).Save();
	}
}

export function getStatus(appid: number): Status | null {
	for (const name of STATUSES) {
		const c = findCollection(name);
		if (c && c.allApps.some((a: any) => a.appid === appid)) return name;
	}
	return null;
}

export async function setStatus(appid: number, status: Status | null): Promise<void> {
	await ensureCollections();
	const app = appStore.GetAppOverviewByAppID(appid);
	if (!app) throw new Error(`no app ${appid}`);
	for (const name of STATUSES) {
		const c = findCollection(name);
		const has = c.allApps.some((a: any) => a.appid === appid);
		if (name === status && !has) c.AsDragDropCollection().AddApps([app]);
		if (name !== status && has) c.AsDragDropCollection().RemoveApps([app]);
		if (has !== (name === status)) await c.Save();
	}
}
