import { FortuneRequestSchema, parseDrawResult, type FortuneRequest, type FortuneResult } from './api/fortuneApi';
import { HiddenContentSchema, selectFortuneMessage } from './fortuneMessages';
import { recordFortune } from './fortuneCollection';
import { saveFortuneSession } from './fortuneStorage';

async function requestDraw(selection: FortuneRequest, signal: AbortSignal) {
    try {
        const response = await fetch('/api/fortune/draw', {
            method: 'POST', credentials: 'omit',
            headers: { 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID?.() ?? '' },
            body: JSON.stringify(selection),
            signal,
        });
        if (response.status === 429) {
            const seconds = Number(response.headers.get('Retry-After'));
            return { retryAfter: Number.isInteger(seconds) && seconds > 0 && seconds <= 60 ? seconds : 60 };
        }
        if (response.status === 409) return 'duplicate' as const;
        if (!response.ok) throw new Error();
        const payload = await response.json();
        const result = parseDrawResult(payload.result, selection);
        const hidden = result.grade === 'HIDDEN' ? HiddenContentSchema.parse(payload.hidden) : undefined;
        const message = await selectFortuneMessage(result, hidden);
        return { result, message };
    } catch {
        return null;
    }
}

type Draw = {
    selection: FortuneRequest;
    controller: AbortController;
    response: ReturnType<typeof requestDraw>;
    saved?: Promise<boolean>;
};
let active: Draw | null = null;
// 메모리에서만 전달한다. 같은 선택을 다시 추첨해도 매번 새로 발급한다.
let pendingGrade: FortuneResult['grade'] | undefined;

export function leaveForResult(draw: Draw, grade: FortuneResult['grade']) {
    if (active !== draw) return;
    pendingGrade = grade;
    discardDraw(draw);
}

export function consumeReveal(grade: FortuneResult['grade']) {
    const fresh = pendingGrade === grade;
    pendingGrade = undefined;
    return fresh && ['SUPREME', 'LEGENDARY', 'HIDDEN'].includes(grade);
}

export function startFortuneDraw(selection: FortuneRequest) {
    const valid = FortuneRequestSchema.parse(selection);
    pendingGrade = undefined;
    active?.controller.abort();
    const controller = new AbortController();
    active = { selection: valid, controller, response: requestDraw(valid, controller.signal) };
}

export function getActiveDraw() {
    return active;
}

export function discardDraw(draw: Draw) {
    if (active === draw) {
        draw.controller.abort();
        active = null;
    }
}

export function finishDraw(draw: Draw, outcome: Extract<Awaited<Draw['response']>, { result: FortuneResult }>) {
    // Strict Mode와 빠른 전환도 한 추첨을 두 번 등록하지 않는다.
    draw.saved ??= (async () => {
        const status = await recordFortune(outcome.result, outcome.message);
        return active === draw && saveFortuneSession(outcome.result, outcome.message, status === 'unavailable' ? 'failed' : status);
    })();
    return draw.saved;
}
