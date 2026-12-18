import { createHash, createHmac, randomUUID } from 'node:crypto';

import { createApiUrl, fetchLottoJson } from './api/fetchLottoJson.ts';
import { FortuneRequestSchema, parseDrawResult, type FortuneRequest } from './api/fortuneApi.ts';

type ServicePath = '/api/v2/lotto/options' | '/api/v2/lotto/draw' | '/api/v2/stats/view';

// 통계 활성화 여부와 무관하게 Next가 실제로 전송하는 요청에 서명한다.
export function serviceHeaders(method: string, path: ServicePath, body: string) {
    const key = process.env.LOTTO_SERVICE_SECRET;
    if (!key || !/^[!-~]{32,128}$/.test(key) || key === process.env.LOTTO_STATS_SECRET) {
        throw new Error('서버 인증 설정을 확인해 주세요.');
    }
    const time = String(Math.floor(Date.now() / 1000));
    const nonce = randomUUID();
    const hash = createHash('sha256').update(body).digest('hex');
    const payload = ['lotto-v2', method, path, time, nonce, hash].join('\n');
    return {
        'X-Service-Time': time,
        'X-Service-Nonce': nonce,
        'X-Service-Signature': createHmac('sha256', key).update(payload).digest('hex'),
    };
}

export async function fetchServiceJson(path: ServicePath, init: {
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
} = {}) {
    const origin = new URL(createApiUrl(path));
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
    if (origin.href !== origin.origin + path || (origin.protocol !== 'https:' &&
        (origin.protocol !== 'http:' || !local || process.env.VERCEL_ENV === 'production'))) {
        throw new Error('서버 연결 설정을 확인해 주세요.');
    }
    const method = path === '/api/v2/lotto/options' ? 'GET' : 'POST';
    const controller = new AbortController();
    const abort = () => controller.abort();
    init.signal?.throwIfAborted();
    init.signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, path === '/api/v2/stats/view' ? 5000 : 10000);
    try {
        return await fetchLottoJson(path, {
            signal: controller.signal, body: init.body, method, cache: 'no-store', redirect: 'error',
            headers: { ...init.headers, ...serviceHeaders(method, path, init.body ?? '') },
        });
    } finally {
        clearTimeout(timer);
        init.signal?.removeEventListener('abort', abort);
    }
}

export async function drawFortune(request: FortuneRequest, stats?: Record<string, string>, signal?: AbortSignal) {
    const selection = FortuneRequestSchema.parse(request);
    const data = await fetchServiceJson('/api/v2/lotto/draw', {
        headers: { ...stats, 'Content-Type': 'application/json' },
        body: JSON.stringify(selection), signal,
    });
    return parseDrawResult(data, selection);
}
