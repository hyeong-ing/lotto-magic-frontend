import { z } from 'zod';
import { fetchLottoJson } from './fetchLottoJson.ts';

export const LottoOptionsResponseSchema = z.object({
    options: z.array(z.string()),
});

export const DrawLottoRequestSchema = z.object({
    selectedOptions: z.array(z.string()).length(3),
});

export const LottoDrawResponseSchema = z.object({
    numbers: z
        .array(z.number().int().min(1).max(45))
        .length(6)
        .refine(
            (numbers) => new Set(numbers).size === numbers.length,
            {
                message: '로또 번호는 중복될 수 없습니다.',
            }
        ),

    luckScore: z.number().int().min(0).max(100),
    luckMessage: z.string(),
    selectedOptions: z.array(z.string()).length(3),

    spellNumber: z.number().int().min(1).max(9),
    spellImageUrl: z.string(),
});

export type LottoOptionsResponse = z.infer<typeof LottoOptionsResponseSchema>;
export type DrawLottoRequest = z.infer<typeof DrawLottoRequestSchema>;
export type LottoDrawResponse = z.infer<typeof LottoDrawResponseSchema>;

export async function getLottoOptions(): Promise<LottoOptionsResponse> {
    const data = await fetchLottoJson('/api/lotto/options');
    return LottoOptionsResponseSchema.parse(data);
}

export async function drawLottoNumbers(
    requestBody: DrawLottoRequest
): Promise<LottoDrawResponse> {
    const safeRequestBody = DrawLottoRequestSchema.parse(requestBody);
    const data = await fetchLottoJson('/api/lotto/draw', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(safeRequestBody),
    });

    return LottoDrawResponseSchema.parse(data);
}
