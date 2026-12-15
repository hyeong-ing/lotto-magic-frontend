import { z } from 'zod';
import { FortuneResultSchema, ThemeIdSchema, type FortuneResult, type ThemeId } from './api/fortuneApi.ts';
import { HiddenContentSchema, resolveSessionMessage, type FortuneMessage } from './fortuneMessages.ts';

const themeKey = 'lottomagic:v2:last-theme:v1';
const resultKey = 'lottomagic:v2:result:v1';
const collectionStatusSchema = z.enum(['new', 'existing', 'failed']);
export type CollectionStatus = z.infer<typeof collectionStatusSchema>;

const sessionSchema = z.object({
    result: FortuneResultSchema,
    messageId: z.string(),
    hidden: HiddenContentSchema.optional(),
    collectionStatus: collectionStatusSchema.optional(),
});

export function readLastTheme(): ThemeId {
    try {
        const theme = ThemeIdSchema.safeParse(window.localStorage.getItem(themeKey));
        return theme.success ? theme.data : 'space';
    } catch {
        return 'space';
    }
}

export function saveLastTheme(theme: ThemeId): boolean {
    try {
        window.localStorage.setItem(themeKey, ThemeIdSchema.parse(theme));
        return true;
    } catch {
        return false;
    }
}

type FortuneSession = { result: FortuneResult; message: FortuneMessage; collectionStatus?: CollectionStatus; temporary?: true };
let unsavedDraw: FortuneSession | null = null;

export function saveFortuneSession(result: FortuneResult, message: FortuneMessage, collectionStatus?: CollectionStatus): boolean {
    try {
        const hidden = result.grade === 'HIDDEN' ? HiddenContentSchema.parse(message) : undefined;
        const session = sessionSchema.parse({ result, messageId: message.id, hidden, collectionStatus });
        if (!resolveSessionMessage(session.result, session.messageId, hidden)) return false;
        try {
            window.sessionStorage.setItem(resultKey, JSON.stringify(session));
            unsavedDraw = null;
        } catch {
            // 현재 추첨은 저장 공간이 없어도 결과 화면으로 전달한다.
            if (collectionStatus) {
                unsavedDraw = { result, message, collectionStatus, temporary: true };
                try { window.sessionStorage.removeItem(resultKey); } catch { /* 읽기 전용 저장소 */ }
            }
            return false;
        }
        return true;
    } catch {
        return false;
    }
}

export function clearFortuneSession() {
    unsavedDraw = null;
    try {
        window.sessionStorage.removeItem(resultKey);
    } catch {
        // 접근이 차단된 경우 현재 탭의 임시 결과만 지울 수 있다.
    }
}

export function readFortuneSession(temporaryOnly = false): FortuneSession | null {
    if (unsavedDraw || temporaryOnly) return unsavedDraw;
    try {
        const json = window.sessionStorage.getItem(resultKey);
        if (!json) return null;
        const { result, messageId, hidden, collectionStatus } = sessionSchema.parse(JSON.parse(json));
        const message = resolveSessionMessage(result, messageId, hidden);
        return message ? { result, message, ...(collectionStatus && { collectionStatus }) } : null;
    } catch {
        return null;
    }
}
