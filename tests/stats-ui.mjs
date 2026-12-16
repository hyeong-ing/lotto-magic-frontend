import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const secret = randomBytes(32).toString('hex');
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const viewers = new Set();
const events = new Set();
let views = 0;
let outage = false;
const fixture = createServer(async (request, response) => {
    const reply = (body, status = 200) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(body));
    };
    if (request.url.endsWith('/options')) return reply({ themes:
        ['space', 'luck', 'animal', 'love', 'daily', 'nature'].map(id => ({
            id, name: id, elements: Array.from({ length: 20 }, (_, index) => ({
                id: id + '-' + String(index + 1).padStart(2, '0'), name: String(index), emoji: '🌙',
            })),
        })) });
    const draw = request.url.endsWith('/draw');
    let body = '';
    for await (const chunk of request) body += chunk;
    const ids = body ? JSON.parse(body).selectedElementIds : [];
    const { 'x-stats-id': event, 'x-stats-subject': subject, 'x-stats-time': time, 'x-stats-signature': signature } = request.headers;
    const payload = [draw ? 'draw' : 'view', event, subject, time, ids.join(',')].join('\n');
    assert.equal(signature, createHmac('sha256', secret).update(payload).digest('hex'));
    assert.match(event, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.equal(request.headers.cookie, undefined);
    if (events.has(event)) return reply({}, 409);
    events.add(event);
    const date = today();
    if (draw) {
        assert.ok(viewers.has(subject));
        return reply({ date, numbers: [1, 2, 3, 4, 5, 6], selectedElementIds: ids, grade: 'COMMON', score: 46, messageSeed: 0 });
    }
    views++;
    viewers.add(subject);
    reply({ date, visitorCount: outage ? null : viewers.size, subject });
});
fixture.listen(0, '127.0.0.1');
await once(fixture, 'listening');
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '14912'], {
    env: { ...process.env, LOTTO_SERVICE_SECRET: randomBytes(32).toString('hex'), LOTTO_STATS_MODE: 'test', LOTTO_STATS_SECRET: secret,
        LOTTO_API_BASE_URL: 'http://127.0.0.1:' + fixture.address().port },
    stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
    const baseURL = 'http://127.0.0.1:14912';
    for await (const chunk of server.stdout) {
        if (chunk.toString().includes('Ready')) break;
    }
    assert.equal(server.exitCode, null);
    browser = await chromium.launch({ channel: 'chrome' });
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    const tab = await context.newPage();
    async function visit(target, refresh = false) {
        const summary = target.waitForResponse(async res => res.url().endsWith('/api/stats/view') && !(await res.json()).confirmCookie);
        if (refresh) await target.reload();
        else await target.goto('/');
        assert.deepEqual(await (await summary).json(), { date: today(), visitorCount: outage ? null : 1 });
        await target.getByText(outage ? '오늘의 이용자 —' : '오늘의 이용자 1').waitFor();
    }
    await Promise.all([visit(page), visit(tab)]);
    await visit(page, true);
    assert.equal(views, 3);
    assert.equal(viewers.size, 1);
    const cookie = (await context.cookies()).find(item => item.name === 'lotto-visitor-test');
    assert.ok(cookie.httpOnly && cookie.sameSite === 'Lax');
    const statuses = await page.evaluate(async () => {
        const id = crypto.randomUUID();
        const send = async () => (await fetch('/api/fortune/draw', {
            method: 'POST', headers: { 'X-Request-Id': id, 'Content-Type': 'application/json' },
            body: JSON.stringify({ selectedElementIds: ['space-01','space-02','space-03'] }),
        })).status;
        await fetch('/api/stats/view', { method: 'POST', headers: { 'X-Request-Id': id } });
        return [await send(), await send()];
    });
    assert.deepEqual(statuses, [200, 409]);
    outage = true;
    await visit(page, true);
    await page.getByRole('button', { name: '오늘 하루 보지 않기' }).click();
    const tiles = page.getByRole('tabpanel').getByRole('button');
    // 방문자 수 응답을 보류해도 홈에서 선택이 끝나야 한다.
    const pending = page.waitForRequest('**/api/stats/view');
    const { promise: hold, resolve: release } = Promise.withResolvers();
    await page.route('**/api/stats/view', async route => {
        await hold;
        await route.continue();
    }, { times: 1 });
    await page.reload();
    await pending;
    try {
        await page.getByText('오늘의 이용자 —').waitFor();
        for (let i = 0; i < 3; i++) await tiles.nth(i).click();
        await page.getByText('선택한 요소 3 / 3').waitFor();
    } finally {
        release();
    }
    await page.getByRole('button', { name: /쿵짝쿵짝 만들기/ }).click();
    await page.getByText('번호 복사').waitFor();
    // 서명이 틀리거나 형식이 잘못된 쿠키는 새로 발급하고 확인 전까지 집계하지 않는다.
    const confirm = () => page.evaluate(async () => (await fetch('/api/stats/view', {
        method: 'POST', headers: { 'X-Request-Id': crypto.randomUUID() },
    })).json());
    const before = views;
    assert.ok(cookie.expires > Date.now() / 1000 + 364 * 86400);
    for (const value of [cookie.value + '.extra', cookie.value.split('.')[0] + '.' + '0'.repeat(64)]) {
        await context.addCookies([{ ...cookie, value }]);
        assert.deepEqual(await confirm(), { confirmCookie: true });
    }
    await context.clearCookies({ name: cookie.name });
    assert.deepEqual(await confirm(), { confirmCookie: true });
    assert.equal(views, before);
    await confirm();
    assert.equal(viewers.size, 2);
    console.log('통계 서명, 새 탭·새로고침, 쿠키, 응답 필터, 중복 추첨, 장애 시 결과 표시 통과');
} finally {
    await browser?.close();
    server.kill();
    fixture.close();
}
