import { isIP } from 'node:net';

import { FortuneRequestSchema } from './api/fortuneApi.ts';

// Origin이 없는 서버 클라이언트는 기존 한도와 입력 검사를 거친다.
export function rejectForeignOrigin(request: Request) {
    const site = request.headers.get('sec-fetch-site');
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    const expected = process.env.VERCEL_ENV === 'production' ? 'https:' : new URL(request.url).protocol;
    if ((site && site !== 'same-origin' && site !== 'none') ||
        (origin !== null && (!host || origin !== expected + '//' + host))) {
        return Response.json({ message: '허용되지 않은 요청 출처입니다.' }, { status: 403 });
    }
}

// Vercel 방화벽과 별개인 프로세스별 안전장치. Vercel 이외의 환경에서는 전달 헤더를 신뢰하지 않는다.
export function minuteLimit(limit: number) {
    let counts = new Map<string, number>();
    let end = 0;
    return (request: Request) => {
        const now = Date.now();
        if (now >= end) {
            counts = new Map();
            end = now - now % 60000 + 60000;
            const current = counts;
            setTimeout(() => current.clear(), end - now).unref();
        }
        const address = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : null;
        const key = address && isIP(address) ? address : 'local';
        const count = counts.get(key) ?? 0;
        if (count >= limit || (!count && counts.size >= 4096)) {
            const headers = { 'Cache-Control': 'no-store', 'Retry-After': String(Math.ceil((end - now) / 1000)) };
            return Response.json({ message: '잠시 후 다시 시도해 주세요.' }, {
                status: count ? 429 : 503, headers,
            });
        }
        counts.set(key, count + 1);
    };
}

// 길이를 선언하지 않은 스트림도 JSON 파싱 전에 실제 바이트 수로 제한한다.
export async function readBody(request: Request, maxBytes: number) {
    if (Number(request.headers.get('content-length')) > maxBytes) return 413;
    if (!request.body) return new Uint8Array();

    const reader = request.body.getReader();
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    const timeout = AbortSignal.timeout(5000);
    const cancel = () => { void reader.cancel().catch(() => {}); };
    timeout.addEventListener('abort', cancel);
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (timeout.aborted) return 408;
            if (done) break;
            if (size + value.length > maxBytes) {
                cancel();
                return 413;
            }
            bytes.set(value, size);
            size += value.length;
        }
        return bytes.subarray(0, size);
    } catch {
        return 400;
    } finally {
        timeout.removeEventListener('abort', cancel);
        reader.releaseLock();
    }
}

export async function readSelection(request: Request) {
    const error = (status: number) => Response.json({ message: '선택한 요소를 확인해주세요.' }, { status });
    const type = request.headers.get('content-type') ?? '';
    if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(type) ||
        request.headers.has('content-encoding')) return error(415);
    const body = await readBody(request, 1024);
    if (typeof body === 'number') return error(body);
    try {
        const json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
        const selection = FortuneRequestSchema.strict().safeParse(json);
        return selection.success ? selection.data : error(400);
    } catch {
        return error(400);
    }
}
