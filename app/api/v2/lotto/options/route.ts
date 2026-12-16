import { rejectForeignOrigin, minuteLimit } from '@/lib/apiProtection.server';
import { fetchServiceJson } from '@/lib/serviceAuth.server';
import { FortuneOptionsSchema } from '@/lib/api/fortuneApi';

const limitOptions = minuteLimit(60);

export async function GET(request: Request) {
    const rejected = rejectForeignOrigin(request);
    if (rejected) return rejected;
    const limited = limitOptions(request);
    if (limited) return limited;
    try {
        const data = await fetchServiceJson('/api/v2/lotto/options', { signal: request.signal });
        return Response.json(FortuneOptionsSchema.parse(data));
    } catch {
        return Response.json({ message: '요소 목록을 불러오지 못했어요.' }, { status: 503 });
    }
}
