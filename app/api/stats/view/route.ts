import { z } from 'zod';

import { rejectForeignOrigin, minuteLimit, readBody } from '@/lib/apiProtection.server';
import { fetchServiceJson } from '@/lib/serviceAuth.server';
import { statsHeaders } from '@/lib/stats.server';

const summary = z.object({ date: z.iso.date(), visitorCount: z.number().int().nonnegative().nullable() });

const limitView = minuteLimit(120);

export async function POST(request: Request) {
    const rejected = rejectForeignOrigin(request);
    if (rejected) return rejected;
    const limited = limitView(request);
    if (limited) return limited;
    const body = await readBody(request, 0);
    if (typeof body === 'number') return Response.json({ visitorCount: null }, { status: body });
    const options = { headers: { 'Cache-Control': 'no-store' } };
    try {
        const headers = await statsHeaders(request);
        if (headers === null) return Response.json({ confirmCookie: true }, options);
        if (headers) {
            const result = await fetchServiceJson('/api/v2/stats/view', {
                headers, signal: request.signal,
            });
            return Response.json(summary.parse(result), options);
        }
    } catch {
        console.warn('방문 통계 조회 실패');
    }
    return Response.json({ visitorCount: null }, options);
}
