import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = new URL(process.env.TEST_BASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(origin.hostname));
for (const path of ['/api/v2/lotto/options', '/api/stats/view', '/api/fortune/draw']) {
    const url = new URL(path, origin);
    const method = path.endsWith('options') ? 'GET' : 'POST';
    for (const headers of [
        { origin: 'https://test.invalid' }, { origin: 'null' }, { 'sec-fetch-site': 'same-site' },
        { 'sec-fetch-site': 'cross-site' }, { origin: origin.origin },
    ]) {
        const response = await fetch(url, { method, headers });
        const expected = path.endsWith('draw') ? 415 : 200;
        assert.equal(response.status, headers.origin === origin.origin ? expected : 403);
        assert.equal(response.headers.get('access-control-allow-origin'), null);
        assert.equal(response.headers.get('cache-control'), 'no-store');
        if (response.status === 403) assert.equal(response.headers.get('set-cookie'), null);
    }
    const preflight = await fetch(url, {
        method: 'OPTIONS', headers: { origin: 'https://test.invalid', 'access-control-request-method': method },
    });
    assert.equal(preflight.headers.get('access-control-allow-origin'), null);
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
    for (const report of [true, false]) {
        const page = await browser.newPage({ baseURL: origin.href, reducedMotion: 'reduce' });
        const violations = [];
        const fonts = new Set();
        page.on('response', response => {
            if (response.request().resourceType() === 'font' && response.ok()) fonts.add(response.url());
        });
        await page.exposeFunction('captureViolation', directive => violations.push(directive));
        await page.addInitScript(() => {
            document.addEventListener('securitypolicyviolation', e => window.captureViolation(e.effectiveDirective));
        });
        // 격리된 브라우저에서만 동일 정책을 관찰 모드로 먼저 돌린다.
        if (report) await page.route('**/*', async route => {
            if (route.request().resourceType() !== 'document') return route.continue();
            const response = await route.fetch();
            const headers = response.headers();
            headers['content-security-policy-report-only'] = headers['content-security-policy'];
            delete headers['content-security-policy'];
            await route.fulfill({ response, headers });
        });
        for (const path of ['/', '/collection', '/result', '/loading', '/result-error', '/legacy']) {
            const response = await page.goto(path);
            const headers = response.headers();
            assert.match(headers[report ? 'content-security-policy-report-only' : 'content-security-policy'], /frame-ancestors 'none'/);
            assert.doesNotMatch(headers[report ? 'content-security-policy-report-only' : 'content-security-policy'], /unsafe-eval/);
            assert.equal(headers['referrer-policy'], 'same-origin');
            assert.equal(headers['x-frame-options'], 'DENY');
            assert.equal(headers['x-powered-by'], undefined);
            assert.equal(headers['x-content-type-options'], 'nosniff');
            if (path === '/') await page.getByRole('tabpanel').getByRole('button').first().waitFor();
            await page.evaluate(() => document.fonts.ready);
        }
        console.log({ report, fonts: fonts.size, violations: violations.slice(0,3) });
        assert.equal(fonts.size, 2);
        for (const url of fonts) assert.equal(new URL(url).origin, origin.origin);
        assert.deepEqual(violations, []);
        if (!report) {
            await page.goto('/');
            // 외부 통신 없이 별도 출처를 모의한다.
            let attempts = 0;
            await page.route('https://test.invalid/**', route => {
                attempts++;
                return route.fulfill({ contentType: 'application/javascript', body: 'window.externalLoaded=true' });
            });
            await page.evaluate(() => {
                const script = document.createElement('script');
                script.src = 'https://test.invalid/sample.js';
                document.head.append(script);
                const frame = document.createElement('iframe');
                frame.src = 'https://test.invalid/frame';
                document.body.append(frame);
            });
            await page.waitForTimeout(500);
            assert.ok(violations.includes('script-src-elem') && violations.includes('frame-src'));
            assert.equal(attempts, 0);
            assert.equal(await page.evaluate(() => window.externalLoaded), undefined);

            const parent = await browser.newPage();
            await parent.route('https://test.invalid/', route => route.fulfill({
                contentType: 'text/html', body: '<iframe src="' + origin.origin + '/"></iframe>',
            }));
            await parent.goto('https://test.invalid/');
            assert.equal(parent.frames().length, 2);
            assert.ok(!parent.frames()[1].url().startsWith(origin.origin));
            await parent.close();
        }
        await page.close();
    }
} finally {
    await browser.close();
}
