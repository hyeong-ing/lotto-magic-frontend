import { z } from 'zod';
import { FortuneRequestSchema, ThemeIdSchema, type FortuneResult } from './api/fortuneApi.ts';
import { HiddenContentSchema, resolveSessionMessage, type FortuneMessage } from './fortuneMessages.ts';

const prefix = 'lottomagic:v2:collection:v1:';
const generationKey = prefix + 'generation';
const changeEvent = 'lottomagic:collection-changed';
const failedWrites = new WeakSet<Window>();

const entryFields = {
    id: z.string().min(1),
    date: z.iso.date(),
    score: z.number().int().min(0).max(100),
    ...FortuneRequestSchema.shape,
    hidden: HiddenContentSchema.optional(),
};
const entrySchema = z.discriminatedUnion('version', [
    z.object({ ...entryFields, version: z.literal(1), themeId: ThemeIdSchema }),
    z.object({ ...entryFields, version: z.literal(2) }),
]);
type Entry = z.infer<typeof entrySchema>;

function activePrefix(storage: Storage) {
    return prefix + (storage.getItem(generationKey) ?? 'initial') + '/';
}

export function readCollection() {
    const entries: Record<string, Entry> = Object.create(null);
    let unavailable = failedWrites.has(window);
    try {
        const storage = window.localStorage;
        const group = activePrefix(storage);
        for (let index = 0; index < storage.length; index++) {
            const key = storage.key(index);
            if (!key?.startsWith(group)) continue;
            try {
                const record = entrySchema.parse(JSON.parse(storage.getItem(key) ?? 'null'));
                if (key !== group + record.id) throw new Error();
                entries[record.id] = record;
            } catch {
                unavailable = true;
            }
        }
    } catch {
        unavailable = true;
    }
    return { entries, unavailable };
}

export function subscribeCollection(refresh: () => void) {
    function handleStorage(event: StorageEvent) {
        if (!event.key || event.key.startsWith(prefix)) refresh();
    }
    window.addEventListener('storage', handleStorage);
    window.addEventListener(changeEvent, refresh);
    return () => {
        window.removeEventListener('storage', handleStorage);
        window.removeEventListener(changeEvent, refresh);
    };
}

async function withCollectionLock<T>(write: () => T): Promise<T> {
    if (window.navigator?.locks) return window.navigator.locks.request(prefix, write);
    return write();
}

export async function recordFortune(result: FortuneResult, message: FortuneMessage): Promise<'new' | 'existing' | 'unavailable'> {
    try {
        const hidden = result.grade === 'HIDDEN' ? HiddenContentSchema.parse(message) : undefined;
        if (!resolveSessionMessage(result, message.id, hidden)) return 'unavailable';
        return await withCollectionLock(() => {
            const storage = window.localStorage;
            // 콘텐츠별 키를 분리해 다른 탭의 새로운 획득이 기존 항목을 덮어쓰지 않는다.
            const key = activePrefix(storage) + message.id;
            const previous = storage.getItem(key);
            if (previous !== null) {
                const saved = entrySchema.parse(JSON.parse(previous));
                return saved.id === message.id ? 'existing' : 'unavailable';
            }
            const entry: Entry = {
                version: 2, id: message.id, date: result.date,
                score: result.score, selectedElementIds: result.selectedElementIds, hidden,
            };
            storage.setItem(key, JSON.stringify(entry));
            failedWrites.delete(window);
            window.dispatchEvent(new Event(changeEvent));
            return 'new';
        });
    } catch {
        failedWrites.add(window);
        return 'unavailable';
    }
}

export async function resetCollection(): Promise<boolean> {
    try {
        return await withCollectionLock(() => {
            const storage = window.localStorage;
            const group = activePrefix(storage);
            // 먼저 세대를 한 번에 교체한다. 지우는 도중 이탈해도 이전 기록 일부가 다시 나타나지 않는다.
            storage.setItem(generationKey, String(Number(storage.getItem(generationKey) ?? 0) + 1));
            failedWrites.delete(window);
            for (let index = storage.length - 1; index >= 0; index--) {
                const key = storage.key(index);
                if (key?.startsWith(group)) storage.removeItem(key);
            }
            window.dispatchEvent(new Event(changeEvent));
            return true;
        });
    } catch {
        return false;
    }
}
