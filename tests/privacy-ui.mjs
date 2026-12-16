// PRIVACY_REVIEW=1로 빌드한 로컬 Next와 테스트 전용 통계 모드에서만 실행한다.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.TEST_BASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const browser = await chromium.launch({ channel: 'chrome' });

try {
    for (const width of [320, 390, 1440]) {
        const page = await browser.newPage({
            baseURL: base.origin, viewport: { width, height: 850 }, reducedMotion: 'reduce',
        });
        page.setDefaultTimeout(10000);
        const external = [];
        const violations = [];
        let views = 0;
        await page.exposeFunction('reportPolicy', directive => violations.push(directive));
        await page.addInitScript(() => {
            document.addEventListener('securitypolicyviolation', event => window.reportPolicy(event.effectiveDirective));
        });
        page.on('request', request => {
            const url = new URL(request.url());
            if (url.origin !== base.origin && /^https?:$/.test(url.protocol)) external.push(request);
        });
        // 같은 브라우저의 사이트 저장소는 유지하고 테스트 통계 쿠키의 수신만 막는다.
        await page.route('**/api/stats/view', async route => {
            const request = route.request();
            const response = await fetch(new URL('/api/stats/view', base), {
                method: 'POST', redirect: 'error',
                headers: { origin: base.origin, 'X-Request-Id': request.headers()['x-request-id'] },
            });
            assert.ok(response.headers.get('set-cookie')?.startsWith('lotto-visitor-test='));
            const body = await response.json();
            assert.equal(body.confirmCookie, true);
            views++;
            await route.fulfill({ json: body });
        });
        const privacy = await page.goto('/privacy');
        assert.equal(privacy.headers()['x-frame-options'], 'DENY');
        assert.match(privacy.headers()['content-security-policy'], /frame-ancestors 'none'/);
        assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
        await page.getByRole('heading', { name: '개인정보 처리방침' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(views, 0);
        assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/privacy-' + width + '.png', fullPage: true });

        await page.goto('/');
        await page.getByRole('button', { name: '오늘 하루 보지 않기' }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        const footer = page.getByRole('navigation', { name: '개인정보와 문의' });
        await footer.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await footer.getByRole('link').count(), 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/home-' + width + '.png', fullPage: true });
        await footer.getByRole('link', { name: '쿠키 및 저장소' }).click();
        await page.waitForURL('**/privacy#storage');
        await page.waitForFunction(() => {
            const y = document.getElementById('storage')?.getBoundingClientRect().top;
            return y >= 0 && y < innerHeight;
        });
        assert.equal(views, 2);
        await page.getByRole('link', { name: /처음으로/ }).first().click();
        await page.waitForURL(base.origin + '/');
        await footer.getByRole('link', { name: '개인정보 처리방침' }).click();
        await page.waitForURL('**/privacy');
        await page.getByRole('link', { name: /처음으로/ }).first().click();
        const tiles = page.getByRole('tabpanel').getByRole('button');
        for (let i = 0; i < 3; i++) await tiles.nth(i).click();
        const draw = page.waitForResponse(r => r.url().endsWith('/api/fortune/draw'));
        await page.getByRole('button', { name: /쿵짝쿵짝 만들기/ }).click();
        const response = await draw;
        assert.equal(response.status(), 200);
        assert.ok(!await response.request().headerValue('cookie'));
        await page.getByRole('button', { name: '번호 복사' }).waitFor();
        await page.getByRole('link', { name: '행운 도감' }).click();
        await page.getByRole('tab', { name: /행운 메시지/ }).waitFor();
        assert.ok(await page.evaluate(() => Object.keys(localStorage).some(k => k.includes('collection:v1:') && k.includes('/'))));
        assert.equal((await page.context().cookies(base.href)).some(c => c.name.includes('visitor')), false);
        assert.ok(external.length > 0);
        for (const request of external) {
            assert.ok(request.url().startsWith('https://cdn.jsdelivr.net/gh/projectnoonnu/'));
            assert.equal(request.resourceType(), 'font');
            assert.ok(!await request.headerValue('cookie') && !await request.headerValue('referer'));
        }
        assert.deepEqual(violations, []);
        console.log({ width, views, fonts: external.length, originSent: !!await external[0].headerValue('origin') });
        await page.close();
    }
} finally {
    await browser.close();
}
