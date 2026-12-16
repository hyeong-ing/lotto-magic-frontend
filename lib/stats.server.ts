import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { z } from 'zod';

export async function statsHeaders(request: Request, selectedElementIds?: string[]) {
    const mode = process.env.LOTTO_STATS_MODE;
    const secret = process.env.LOTTO_STATS_SECRET;
    const production = mode === 'prod';
    const origin = request.headers.get('origin');
    if (!origin || origin === 'null' || request.headers.get('sec-fetch-site') === 'cross-site') return;
    const url = new URL(origin);
    if (url.host !== request.headers.get('host') || (production && url.protocol !== 'https:')) return;
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    if (production ? process.env.VERCEL_ENV !== 'production' || local :
        !local || (mode !== 'test' && mode !== 'local') || process.env.VERCEL_ENV === 'production') return;
    if (!secret || !/^[\x21-\x7e]{32,}$/.test(secret)) return;

    const sign = (value: string) => createHmac('sha256', secret).update(value).digest('hex');
    const jar = await cookies();
    const name = production ? '__Host-lotto-visitor' : 'lotto-visitor-' + mode;
    const [id, signature, extra] = jar.get(name)?.value.split('.') ?? [];
    if (extra !== undefined || !z.uuidv4().safeParse(id).success || !/^[a-f0-9]{64}$/.test(signature) ||
        !timingSafeEqual(Buffer.from(signature), Buffer.from(sign('cookie:' + id)))) {
        // 첫 조회는 쿠키가 실제로 저장된 뒤에만 기록한다.
        if (selectedElementIds) return;
        const fresh = randomUUID();
        jar.set(name, fresh + '.' + sign('cookie:' + fresh), {
            httpOnly: true, sameSite: 'lax', secure: production, path: '/', maxAge: 365 * 86400,
        });
        return null;
    }

    const event = z.uuid().safeParse(request.headers.get('X-Request-Id'));
    if (!event.success) return;
    const subject = sign('subject:' + id);
    const kind = selectedElementIds ? 'draw' : 'view';
    // 같은 요청 ID를 다른 브라우저나 종류에서 사용해도 충돌하지 않게 한다.
    const digest = Buffer.from(sign([kind, subject, event.data.toLowerCase()].join(':')), 'hex');
    digest[6] = (digest[6] & 0x0f) | 0x40;
    digest[8] = (digest[8] & 0x3f) | 0x80;
    const eventId = digest.toString('hex', 0, 16).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
    const time = String(Math.floor(Date.now() / 1000));
    const payload = [kind, eventId, subject, time, selectedElementIds?.join(',') ?? ''];
    return {
        'X-Stats-Id': eventId,
        'X-Stats-Subject': subject,
        'X-Stats-Time': time,
        'X-Stats-Signature': sign(payload.join('\n')),
    };
}
