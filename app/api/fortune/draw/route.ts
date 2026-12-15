import { FortuneRequestSchema } from '@/lib/api/fortuneApi';
import { drawFortune } from '@/lib/api/fortuneApi';

export async function POST(request: Request) {
    const selection = FortuneRequestSchema.safeParse(await request.json().catch(() => null));
    if (!selection.success) {
        return Response.json({ message: '선택한 요소를 확인해주세요.' }, { status: 400 });
    }
    try {
        const result = await drawFortune(selection.data);
        if (result.grade === 'HIDDEN') return new Response(null, { status: 503 });
        const draw = { result };
        return Response.json(draw, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
        return Response.json({ message: '행운을 불러오지 못했어요. 다시 시도해주세요.' }, { status: 503 });
    }
}
