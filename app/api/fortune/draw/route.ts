import { statsHeaders } from '@/lib/stats.server';
import { RequestConflict } from '@/lib/api/fetchLottoJson';
import { rejectForeignOrigin, minuteLimit, readSelection } from '@/lib/apiProtection.server';
import { drawFortune } from '@/lib/serviceAuth.server';

const limitDraw = minuteLimit(30);

export async function POST(request: Request) {
    const rejected = rejectForeignOrigin(request);
    if (rejected) return rejected;
    // WAF의 Log 단계에서만 같은 임계값을 앱에서 먼저 차단하지 않는다.
    if (process.env.VERCEL !== '1' || process.env.LOTTO_DRAW_RATE_MODE !== 'observe') {
        const limited = limitDraw(request);
        if (limited) return limited;
    }
    const selection = await readSelection(request);
    if (selection instanceof Response) return selection;
    try {
        const headers = await statsHeaders(request, selection.selectedElementIds).catch(() => undefined);
        const result = await drawFortune(selection, headers ?? undefined, request.signal);
        if (result.grade === 'HIDDEN') return new Response(null, { status: 503 });
        return Response.json({ result }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
        if (error instanceof RequestConflict) {
            return Response.json({ message: '이미 처리된 요청이에요. 새로 생성해주세요.' }, { status: 409 });
        }
        return Response.json({ message: '행운을 불러오지 못했어요. 다시 시도해주세요.' }, { status: 503 });
    }
}
