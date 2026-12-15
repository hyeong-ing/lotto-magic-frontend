import { getFortuneOptions } from '@/lib/api/fortuneApi';

export async function GET(request: Request) {
    try {
        return Response.json(await getFortuneOptions(request.signal));
    } catch {
        return Response.json({ message: '요소 목록을 불러오지 못했어요.' }, { status: 503 });
    }
}
