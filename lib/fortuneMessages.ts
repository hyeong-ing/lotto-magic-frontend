import { z } from 'zod';
import type { FortuneResult, BadgeThemeId } from './api/fortuneApi.ts';

export type FortuneMessage = { id: string; text: string; title?: string; badgeId?: string };

export const HiddenContentSchema = z.object({
    text: z.string().min(1),
    title: z.string().min(1),
});
export type HiddenContent = z.infer<typeof HiddenContentSchema>;

// 숫자는 영구 콘텐츠 ID다. 문구를 다른 슬롯으로 옮길 때에도 함께 이동한다.
export const fortuneMessages = {
    BASIC: [
        { id: 'fortune-001', text: '예시 메시지' },
        { id: 'fortune-002', text: '예시 메시지' },
        { id: 'fortune-003', text: '예시 메시지' },
        { id: 'fortune-004', text: '예시 메시지' },
        { id: 'fortune-005', text: '예시 메시지' },
        { id: 'fortune-006', text: '예시 메시지' },
    ],
    COMMON: [
        { id: 'fortune-007', text: '예시 메시지' },
        { id: 'fortune-008', text: '예시 메시지' },
        { id: 'fortune-009', text: '예시 메시지' },
        { id: 'fortune-010', text: '예시 메시지' },
        { id: 'fortune-011', text: '예시 메시지' },
        { id: 'fortune-012', text: '예시 메시지' },
        { id: 'fortune-013', text: '예시 메시지' },
        { id: 'fortune-014', text: '예시 메시지' },
        { id: 'fortune-015', text: '예시 메시지' },
        { id: 'fortune-016', text: '예시 메시지' },
    ],
    ADVANCED: [
        { id: 'fortune-017', text: '예시 메시지' },
        { id: 'fortune-018', text: '예시 메시지' },
        { id: 'fortune-019', text: '예시 메시지' },
        { id: 'fortune-020', text: '예시 메시지' },
        { id: 'fortune-021', text: '예시 메시지' },
        { id: 'fortune-022', text: '예시 메시지' },
        { id: 'fortune-023', text: '예시 메시지' },
        { id: 'fortune-024', text: '예시 메시지' },
    ],
    RARE: [
        { id: 'fortune-025', text: '예시 메시지' },
        { id: 'fortune-026', text: '예시 메시지' },
        { id: 'fortune-027', text: '예시 메시지' },
        { id: 'fortune-028', text: '예시 메시지' },
        { id: 'fortune-029', text: '예시 메시지' },
        { id: 'fortune-030', text: '예시 메시지' },
    ],
    HEROIC: [
        { id: 'fortune-031', text: '예시 메시지' },
        { id: 'fortune-032', text: '예시 메시지' },
        { id: 'fortune-033', text: '예시 메시지' },
        { id: 'fortune-034', text: '예시 메시지' },
    ],
    SUPREME: [
        { id: 'fortune-035', text: '예시 메시지' },
        { id: 'fortune-036', text: '예시 메시지' },
        { id: 'fortune-037', text: '예시 메시지' },
        { id: 'fortune-038', text: '예시 메시지' },
        { id: 'fortune-039', text: '예시 메시지' },
    ],
} satisfies Record<string, readonly FortuneMessage[]>;

export const legendMessages = {
    space: {
        id: 'fortune-040', badgeId: 'legend-space', title: '예시 뱃지',
        text: '예시 메시지',
    },
    luck: {
        id: 'fortune-041', badgeId: 'legend-luck', title: '예시 뱃지',
        text: '예시 메시지',
    },
    animal: {
        id: 'fortune-042', badgeId: 'legend-animal', title: '예시 뱃지',
        text: '예시 메시지',
    },
    love: {
        id: 'fortune-043', badgeId: 'legend-love', title: '예시 뱃지',
        text: '예시 메시지',
    },
    daily: {
        id: 'fortune-044', badgeId: 'legend-daily', title: '예시 뱃지',
        text: '예시 메시지',
    },
    nature: {
        id: 'fortune-045', badgeId: 'legend-nature', title: '예시 뱃지',
        text: '예시 메시지',
    },
} satisfies Record<BadgeThemeId, FortuneMessage>;

const hiddenMessageId = 'fortune-046';
const supremeCacheKey = 'lottomagic:v2:supreme:v1';
const daySchema = z.object({ date: z.iso.date(), entries: z.record(z.string(), z.string()) });
const cacheSchema = daySchema.extend({ previous: daySchema.optional() });
type SupremeCache = z.infer<typeof cacheSchema>;
const memory = new WeakMap<Window, SupremeCache>();

function getSupremeMessage(result: FortuneResult) {
    const options = fortuneMessages.SUPREME;
    const pick = () => options[Math.floor(Math.random() * options.length)];
    if (typeof window === 'undefined') return pick();

    const key = [...result.selectedElementIds].sort().join('/');
    let stored: SupremeCache | undefined;
    let storage: Storage | undefined;
    try {
        storage = window.localStorage;
        const json = storage.getItem(supremeCacheKey);
        if (json) stored = cacheSchema.safeParse(JSON.parse(json)).data;
    } catch {
        // 저장소가 차단됐거나 JSON을 읽을 수 없어도 현재 탭에서 계속 선택한다.
    }

    // 다른 탭의 기록과 저장 실패 중 쌓인 메모리 기록을 날짜별로 병합한다.
    const days = new Map<string, Record<string, string>>();
    for (const cache of [memory.get(window), stored]) {
        for (const bucket of [cache?.previous, cache]) {
            if (bucket) days.set(bucket.date, { ...days.get(bucket.date), ...bucket.entries });
        }
    }
    const latest = [result.date, ...days.keys()].sort().pop()!;
    const previous = new Date(Date.parse(latest) - 86_400_000).toISOString().slice(0, 10);
    if (result.date !== latest && result.date !== previous) return pick();

    const entries = days.get(result.date) ?? {};
    // 같은 테마에서만 선택하던 이전 버전은 정렬 ID 앞에 테마를 한 번 더 저장했다.
    const legacyKey = result.selectedElementIds[0].split('-')[0] + '/' + key;
    const savedId = entries[key] ?? entries[legacyKey];
    const message = options.find(item => item.id === savedId) ?? pick();
    entries[key] = message.id;
    days.set(result.date, entries);

    // 자정에 응답 순서가 바뀌어도 직전 서버 날짜의 최초 메시지를 복원한다.
    const cached: SupremeCache = { date: latest, entries: days.get(latest) ?? {} };
    const previousEntries = days.get(previous);
    if (previousEntries) cached.previous = { date: previous, entries: previousEntries };
    memory.set(window, cached);
    try {
        storage?.setItem(supremeCacheKey, JSON.stringify(cached));
    } catch {
        // 용량 부족 시 같은 탭 내 최초 선택은 메모리에서 복원한다.
    }
    return message;
}

function fixedMessage(result: FortuneResult, hidden?: HiddenContent): FortuneMessage {
    switch (result.grade) {
        case 'HIDDEN':
            return { id: hiddenMessageId, ...HiddenContentSchema.parse(hidden) };
        case 'LEGENDARY': {
            const message = Object.values(legendMessages).find(item => item.badgeId === result.badgeId);
            if (!message) throw new Error('전설 뱃지 정보를 확인해주세요.');
            return message;
        }
        case 'SUPREME':
            throw new Error('최고 행운은 최초 선택한 메시지가 필요해요.');
        default: {
            const options = fortuneMessages[result.grade];
            if (result.messageSeed == null) throw new Error('메시지 선택값이 없어요.');
            return options[result.messageSeed % options.length];
        }
    }
}

export async function selectFortuneMessage(result: FortuneResult, hidden?: HiddenContent): Promise<FortuneMessage> {
    if (result.grade !== 'SUPREME') return fixedMessage(result, hidden);

    // 동일 출처의 탭에서 동시에 최초 선택할 때도 같은 잠금을 사용한다.
    try {
        if (typeof window !== 'undefined' && window.navigator?.locks) {
            return await window.navigator.locks.request(supremeCacheKey, () => getSupremeMessage(result));
        }
    } catch {
        // 격리된 브라우저 문맥에서 잠금 접근을 거부할 수 있다.
    }
    return getSupremeMessage(result);
}

// 복원에서는 난수를 다시 뽑지 않고 세션에 기록한 ID와 응답을 대조한다.
export function resolveSessionMessage(result: FortuneResult, messageId: string, hidden?: HiddenContent) {
    if (result.grade === 'SUPREME') {
        return fortuneMessages.SUPREME.find(item => item.id === messageId) ?? null;
    }
    const message = fixedMessage(result, hidden);
    return message.id === messageId ? message : null;
}
