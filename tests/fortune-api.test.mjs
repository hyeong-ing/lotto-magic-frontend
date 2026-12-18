import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { QueryClient, MutationObserver } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ZodError } from 'zod';

process.env.NEXT_PUBLIC_API_BASE_URL = 'https://lottomagic.test';
process.env.LOTTO_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const {
    createFortuneDrawMutation, fortuneOptionsQuery, getFortuneOptions,
    FortuneOptionsSchema, FortuneRequestSchema, FortuneResultSchema, ThemeIdSchema,
} = await import('../lib/api/fortuneApi.ts');
const { canDrawFortune, selectTheme, toggleFortuneElement } = await import('../lib/fortuneSelection.ts');

process.env.LOTTO_SERVICE_SECRET = crypto.randomUUID();
const { drawFortune } = await import('../lib/serviceAuth.server.ts');
const endpoint = process.env.NEXT_PUBLIC_API_BASE_URL + '/api/v2/lotto';
const selection = { selectedElementIds: ['space-03', 'animal-01', 'luck-02'] };
const result = {
    ...selection, date: '2024-02-29', numbers: [1, 2, 3, 4, 5, 45],
    score: 60, grade: 'ADVANCED', messageSeed: 0,
};
const catalog = {
    themes: ThemeIdSchema.options.map((id) => ({
        id, name: id, elements: Array.from({ length: 20 }, (_, index) => ({
            id: id + '-' + String(index + 1).padStart(2, '0'), name: '요소 ' + index, emoji: '🌙',
        })),
    })),
};
const server = setupServer();
before(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
after(() => server.close());

test('options validates seven complete distinct catalogs and preserves server order through Query', async () => {
    let requests = 0;
    const response = { themes: catalog.themes.toReversed() };
    server.use(http.get(endpoint + '/options', () => {
        requests++;
        return HttpResponse.json(response);
    }));
    const client = new QueryClient();
    const [a, b] = await Promise.all([client.fetchQuery(fortuneOptionsQuery), client.fetchQuery(fortuneOptionsQuery)]);
    assert.deepEqual(a, response);
    assert.deepEqual(a, b);
    assert.equal(requests, 1);
    assert.equal(a.themes.flatMap((theme) => theme.elements).length, 140);
    client.clear();
    const invalid = structuredClone(catalog);
    invalid.themes[0].elements[1] = invalid.themes[0].elements[0];
    assert.equal(FortuneOptionsSchema.safeParse(invalid).success, false);
    invalid.themes[0].elements[1] = catalog.themes[1].elements[0];
    assert.equal(FortuneOptionsSchema.safeParse(invalid).success, false);
    assert.equal(FortuneOptionsSchema.safeParse({ themes: catalog.themes.slice(1) }).success, false);
    assert.equal(FortuneOptionsSchema.safeParse({ themes: catalog.themes.map(() => catalog.themes[0]) }).success, false);
});

test('draw preserves element order and accepts only the response for this selection', async () => {
    server.use(http.post(endpoint + '/draw', async ({ request }) => {
        assert.deepEqual(await request.json(), selection);
        return HttpResponse.json(result);
    }));
    assert.deepEqual(await drawFortune({ ...selection, themeId: 'nature' }), result);
    for (const ids of [
        ['base-01', 'base-02', 'base-20'], ['base-03', 'luck-04', 'nature-01'], ['space-01', 'space-02', 'space-16'], ['space-01', 'nature-02', 'space-03'], selection.selectedElementIds,
    ]) assert.deepEqual(FortuneRequestSchema.parse({ selectedElementIds: ids }), { selectedElementIds: ids });
    server.use(http.post(endpoint + '/draw', () =>
        HttpResponse.json({ ...result, selectedElementIds: selection.selectedElementIds.toReversed() })));
    await assert.rejects(drawFortune(selection), /조합과 응답/);
});

test('invalid draw requests fail before fetch', async () => {
    for (const item of [
        null, {}, { selectedElementIds: null }, { selectedElementIds: [null, 'space-01', 'animal-01'] },
        { selectedElementIds: [...selection.selectedElementIds, 'space-04'] },
        { ...selection, selectedElementIds: ['space-01', 'space-01', 'space-02'] },
        { ...selection, selectedElementIds: ['space-01', 'space-20', 'unknown-13'] },
        { ...selection, selectedElementIds: ['space-01', 'space-20', 'space-21'] },
        { ...selection, selectedElementIds: selection.selectedElementIds.slice(0, 2) },
    ]) {
        assert.equal(FortuneRequestSchema.safeParse(item).success, false);
        await assert.rejects(drawFortune(item), ZodError);
    }
});

test('all eight grades enforce score bounds, signed-int seed and earned badge fields', () => {
    for (const [grade, min, max] of [
        ['BASIC', 27, 39], ['COMMON', 40, 59], ['ADVANCED', 60, 75],
        ['RARE', 76, 87], ['HEROIC', 88, 99],
    ]) {
        for (const score of [min, max]) assert.ok(FortuneResultSchema.safeParse({ ...result, grade, score }).success);
        for (const score of [min - 1, max + 1]) assert.equal(FortuneResultSchema.safeParse({ ...result, grade, score }).success, false);
    }
    assert.ok(FortuneResultSchema.safeParse({ ...result, messageSeed: 2147483647 }).success);
    for (const messageSeed of [-1, 2147483648, 0.1, null, undefined]) {
        assert.equal(FortuneResultSchema.safeParse({ ...result, messageSeed }).success, false);
    }
    const special = { ...result, messageSeed: undefined };
    for (const fields of [
        { grade: 'SUPREME', score: 100 },
        { grade: 'LEGENDARY', score: 100, badgeId: 'legend-space' },
        { grade: 'HIDDEN', score: 0 },
    ]) assert.ok(FortuneResultSchema.safeParse({ ...special, ...fields }).success);
    for (const fields of [
        { grade: 'LEGENDARY', score: 100, badgeId: 'legend-other' },
        { grade: 'SUPREME', score: 100, messageSeed: 0 }, { grade: 'HIDDEN', score: 100 },
        { grade: 'SUPREME', score: 100, badgeId: 'legend-space' }, { grade: 'LEGENDARY', score: 100 },
        { grade: 'LEGENDARY', score: 100, badgeId: 'legend-base' },
        { grade: 'ADVANCED', score: 0, messageSeed: 0 },
    ]) assert.equal(FortuneResultSchema.safeParse({ ...special, ...fields }).success, false);
    for (const fields of [
        { date: '2023-02-29' }, { grade: 'OTHER' }, { numbers: [1, 2, 3, 4, 4, 6] },
        { numbers: [1, 2, 3, 4, 5, 46] }, { numbers: [0, 1, 2, 3, 4, 5] }, { numbers: [1, 2] },
        { selectedElementIds: ['space-01', 'space-02', 'space-01'] },
    ]) assert.equal(FortuneResultSchema.safeParse({ ...result, ...fields }).success, false);
});

test('HIDDEN is a successful draw; HTTP, malformed JSON and schema errors propagate', async () => {
    server.use(http.post(endpoint + '/draw', () => HttpResponse.json({ ...result, grade: 'HIDDEN', score: 0, messageSeed: undefined })));
    assert.equal((await drawFortune(selection)).grade, 'HIDDEN');
    server.use(http.post(endpoint + '/draw', () => HttpResponse.json({ message: '준비 중' }, { status: 503 })));
    await assert.rejects(drawFortune(selection), /준비 중/);
    server.use(http.get(endpoint + '/options', () => new HttpResponse('bad body', { status: 500 })));
    await assert.rejects(getFortuneOptions(), /요청 처리/);
    server.use(http.get(endpoint + '/options', () => new HttpResponse('not JSON')));
    await assert.rejects(getFortuneOptions(), SyntaxError);
    server.use(http.post(endpoint + '/draw', () => HttpResponse.json({ ...result, score: 26 })));
    await assert.rejects(drawFortune(selection), ZodError);
});

test('선택 순서와 전체 개수를 탐색 탭과 독립적으로 유지하고 다른 테마의 요소도 취소한다', () => {
    let state = { browsingThemeId: 'space', selectedElementIds: [] };
    for (const id of selection.selectedElementIds) {
        state = selectTheme(state, id.split('-')[0]);
        state = toggleFortuneElement(state, id);
    }
    assert.deepEqual(state.selectedElementIds, selection.selectedElementIds);
    assert.equal(canDrawFortune(state, false), true);
    assert.equal(canDrawFortune(state, true), false);
    assert.equal(toggleFortuneElement(state, 'space-05'), state);
    assert.equal(selectTheme(state, 'luck'), state);
    state = selectTheme(state, 'nature');
    state = toggleFortuneElement(state, 'animal-01');
    assert.deepEqual(state.selectedElementIds, ['space-03', 'luck-02']);
    assert.equal(canDrawFortune(state, false), false);
    assert.equal(toggleFortuneElement(state, 'space-21'), state);
    assert.equal(toggleFortuneElement(state, 'bad-01'), state);
    assert.deepEqual(toggleFortuneElement(state, 'love-01').selectedElementIds, ['space-03', 'luck-02', 'love-01']);
});

test('overlapping identical mutations share a request; the next click can draw again', async () => {
    let count = 0;
    server.use(http.post(endpoint + '/draw', () => {
        count++;
        return HttpResponse.json(result);
    }));
    const client = new QueryClient();
    const observer = new MutationObserver(client, createFortuneDrawMutation(drawFortune));
    const first = observer.mutate(selection);
    const duplicate = observer.mutate(structuredClone(selection));
    assert.deepEqual(await Promise.all([first, duplicate]), [result, result]);
    assert.equal(count, 1);
    await observer.mutate(selection);
    assert.equal(count, 2);
    client.clear();
});
