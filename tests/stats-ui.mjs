import assert from 'node:assert/strict';
import catalog from '../mocks/fortuneCatalog.json' with { type: 'json' };
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const secret = randomBytes(32).toString('hex');
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
let date = today();
const events = new Set();
let views = 0;
let outage = false;
const fixture = createServer(async (request, response) => {
    const reply = (body, status = 200) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(body));
    };
    if (request.url.endsWith('/options')) return reply(catalog);
    const draw = request.url.endsWith('/draw');
    let body = '';
    for await (const chunk of request) body += chunk;
    const ids = body ? JSON.parse(body).selectedElementIds : [];
    const { 'x-stats-id': event, 'x-stats-subject': subject, 'x-stats-time': time, 'x-stats-signature': signature } = request.headers;
    assert.equal(subject, undefined);
    const read = request.headers['x-stats-read'] === '1';
    const payload = [draw ? 'draw' : read ? 'read' : 'view', event, time, ids.join(',')].join('\n');
    assert.equal(signature, createHmac('sha256', secret).update(payload).digest('hex'));
    assert.match(event, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.equal(request.headers.cookie, undefined);
    if (events.has(event)) return reply({}, 409);
    events.add(event);
    if (draw) {
        return reply({ date, numbers: [1, 2, 3, 4, 5, 6], selectedElementIds: ids, grade: 'COMMON', score: 46, messageSeed: 0 });
    }
    assert.equal(body, '');
    if (!read && !outage) views++;
    reply({ date, visitorCount: outage ? null : views, internal: true });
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
    const marker = () => page.evaluate(() => localStorage.getItem('lotto-visit-date'));
    async function visit(target, refresh = false) {
        const summary = target.waitForResponse('**/api/stats/view');
        if (refresh) await target.reload();
        else await target.goto('/');
        const response = await summary;
        assert.equal(response.headers()['set-cookie'], undefined);
        assert.equal(response.request().postData(), null);
        assert.ok(!JSON.stringify(response.request().headers()).includes(date));
        assert.deepEqual(await response.json(), { date, visitorCount: outage ? null : views });
        await target.getByText(outage ? '오늘의 이용자 —' : '오늘의 이용자 ' + views).waitFor();
    }
    await Promise.all([visit(page), visit(tab)]);
    await visit(page, true);
    assert.equal(views, 1);
    assert.equal(await marker(), date);
    assert.equal((await context.cookies()).some(c => c.name.includes('visitor')), false);
    await page.evaluate(() => localStorage.removeItem('lotto-visit-date'));
    outage = true;
    await visit(page, true);
    assert.equal(await marker(), null);
    outage = false;
    await visit(page, true);
    assert.equal(views, 2);
    const blocked = await context.newPage();
    await blocked.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await visit(blocked);
    assert.equal(views, 2);
    await blocked.close();
    const statuses = await page.evaluate(async selectedElementIds => {
        const id = crypto.randomUUID();
        const send = async () => (await fetch('/api/fortune/draw', {
            method: 'POST', headers: { 'X-Request-Id': id, 'Content-Type': 'application/json' },
            body: JSON.stringify({ selectedElementIds }),
        })).status;
        await fetch('/api/stats/view', { method: 'POST', headers: { 'X-Request-Id': id } });
        return [await send(), await send()];
    }, catalog.themes.find(theme => theme.id === 'base').elements.slice(0, 3).map(item => item.id));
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
    // 한국 자정 직전과 직후를 서로 다른 방문일로 처리한다.
    outage = false;
    const boundary = await browser.newPage({ baseURL, timezoneId: 'America/Los_Angeles' });
    date = '2030-01-01';
    views = 0;
    await boundary.clock.setFixedTime(new Date(date + 'T23:59:59+09:00'));
    await visit(boundary);
    assert.equal(views, 1);
    date = '2030-01-02';
    views = 0;
    await boundary.clock.setFixedTime(new Date(date + 'T00:00:01+09:00'));
    await visit(boundary, true);
    await visit(boundary, true);
    assert.equal(views, 1);
    console.log('통계 서명, 새 탭·새로고침, 저장소 삭제·차단, 한국 자정, 응답 필터, 중복 추첨, 장애 시 결과 표시 통과');
} finally {
    await browser?.close();
    server.kill();
    fixture.close();
}
