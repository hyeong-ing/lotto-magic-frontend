import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { fetchLottoJson } from './fetchLottoJson.ts';

export const ThemeIdSchema = z.enum(['space', 'luck', 'animal', 'love', 'daily', 'nature']);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const FortuneElementIdSchema = z.templateLiteral([ThemeIdSchema, '-', z.string().regex(/^(0[1-9]|1[0-9]|20)$/)]);

export const FortuneOptionsSchema = z.object({
    themes: z.array(z.object({
        id: ThemeIdSchema,
        name: z.string().min(1),
        elements: z.array(z.object({
            id: FortuneElementIdSchema,
            name: z.string().min(1),
            emoji: z.string().min(1),
        })).length(20),
    }).refine((theme) =>
        theme.elements.every((element) => element.id.startsWith(theme.id + '-')) &&
        new Set(theme.elements.map((element) => element.id)).size === theme.elements.length
    )).length(6).refine((themes) => new Set(themes.map((theme) => theme.id)).size === themes.length),
});

export const FortuneRequestSchema = z.object({
    selectedElementIds: z.array(FortuneElementIdSchema).length(3)
        .refine((ids) => new Set(ids).size === ids.length),
});
export type FortuneRequest = z.infer<typeof FortuneRequestSchema>;

const normalScores = {
    BASIC: [27, 39],
    COMMON: [40, 59],
    ADVANCED: [60, 75],
    RARE: [76, 87],
    HEROIC: [88, 99],
} as const;

export const FortuneResultSchema = z.object({
    ...FortuneRequestSchema.shape,
    date: z.iso.date(),
    grade: z.enum(['BASIC', 'COMMON', 'ADVANCED', 'RARE', 'HEROIC', 'SUPREME', 'LEGENDARY', 'HIDDEN']),
    score: z.number().int().min(0).max(100),
    numbers: z.array(z.number().int().min(1).max(45)).length(6)
        .refine((numbers) => numbers.every((value, index) => index === 0 || numbers[index - 1] < value)),
    messageSeed: z.number().int().min(0).max(2147483647).optional(),
    badgeId: z.templateLiteral(['legend-', ThemeIdSchema]).optional(),
}).refine((result) => {
    const { grade, score, messageSeed, badgeId } = result;
    switch (grade) {
        case 'LEGENDARY':
            return score === 100 && badgeId !== undefined && messageSeed === undefined;
        case 'SUPREME':
            return score === 100 && badgeId === undefined && messageSeed === undefined;
        case 'HIDDEN':
            return score === 0 && badgeId === undefined && messageSeed === undefined;
        default: {
            const [min, max] = normalScores[grade];
            return score >= min && score <= max && messageSeed !== undefined && badgeId === undefined;
        }
    }
}, { message: '행운 점수와 등급 정보가 일치하지 않습니다.' });

export type FortuneResult = z.infer<typeof FortuneResultSchema>;

export async function getFortuneOptions(signal?: AbortSignal) {
    const data = await fetchLottoJson('/api/v2/lotto/options', { signal }, true);
    return FortuneOptionsSchema.parse(data);
}

export async function drawFortune(requestBody: FortuneRequest): Promise<FortuneResult> {
    const selection = FortuneRequestSchema.parse(requestBody);
    const data = await fetchLottoJson('/api/v2/lotto/draw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selection),
    });
    return parseDrawResult(data, selection);
}

export function parseDrawResult(data: unknown, selection: FortuneRequest) {
    const result = FortuneResultSchema.parse(data);
    if (result.selectedElementIds.some((id, index) => id !== selection.selectedElementIds[index])) {
        throw new Error('선택한 조합과 응답이 일치하지 않습니다.');
    }
    return result;
}

export const fortuneOptionsQuery = queryOptions({
    queryKey: ['lotto-v2', 'options'],
    queryFn: ({ signal }) => getFortuneOptions(signal),
});

// 생성 화면마다 한 번 생성한다. 같은 선택을 연속 제출해도 번호를 두 번 뽑지 않는다.
export function createFortuneDrawMutation<T>(draw: (selection: FortuneRequest) => Promise<T>) {
    let pending: { key: string; result: Promise<T> } | undefined;
    return mutationOptions({
        mutationKey: ['lotto-v2', 'draw'],
        retry: false,
        mutationFn(request: FortuneRequest) {
            const key = JSON.stringify(request.selectedElementIds);
            if (pending) {
                return pending.key === key ? pending.result : Promise.reject(new Error('결과를 생성하고 있습니다.'));
            }
            const result = draw(request).finally(() => { pending = undefined; });
            pending = { key, result };
            return result;
        },
    });
}
