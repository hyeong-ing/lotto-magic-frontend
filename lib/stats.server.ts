import { createHmac } from 'node:crypto';
import { z } from 'zod';

export function statsHeaders(request: Request, selectedElementIds?: string[]) {
    const mode = process.env.LOTTO_STATS_MODE;
    const secret = process.env.LOTTO_STATS_SECRET;
    const production = mode === 'prod';
    const origin = request.headers.get('origin');
    if (!origin || !URL.canParse(origin) || request.headers.get('sec-fetch-site') === 'cross-site') return;
    const url = new URL(origin);
    if (url.host !== request.headers.get('host') || (production && url.protocol !== 'https:')) return;
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    if (production ? process.env.VERCEL_ENV !== 'production' || local :
        !local || (mode !== 'test' && mode !== 'local') || process.env.VERCEL_ENV === 'production') return;
    if (!secret || !/^[\x21-\x7e]{32,}$/.test(secret)) return;

    const sign = (value: string) => createHmac('sha256', secret).update(value).digest('hex');
    const event = z.uuid().safeParse(request.headers.get('X-Request-Id'));
    if (!event.success) return;
    const read = !selectedElementIds && request.headers.get('X-Stats-Read') === '1';
    const kind = selectedElementIds ? 'draw' : read ? 'read' : 'view';
    // 중복 방지는 요청 종류와 일회성 요청 ID 단위로만 수행한다.
    const digest = Buffer.from(sign(kind + ':' + event.data.toLowerCase()), 'hex');
    digest[6] = (digest[6] & 0x0f) | 0x40;
    digest[8] = (digest[8] & 0x3f) | 0x80;
    const eventId = digest.toString('hex', 0, 16).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
    const time = String(Math.floor(Date.now() / 1000));
    const payload = [kind, eventId, time, selectedElementIds?.join(',') ?? ''];
    return {
        'X-Stats-Id': eventId,
        ...(read && { 'X-Stats-Read': '1' }),
        'X-Stats-Time': time,
        'X-Stats-Signature': sign(payload.join('\n')),
    };
}
