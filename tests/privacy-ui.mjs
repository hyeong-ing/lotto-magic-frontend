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
        await page.route('**/api/stats/view', async route => {
            const request = route.request();
            assert.equal(request.postData(), null);
            assert.ok(!await request.headerValue('cookie'));
            assert.ok(!await request.headerValue('x-stats-subject'));
            const response = await route.fetch();
            assert.ok(!response.headers()['set-cookie']);
            const body = await response.json();
            assert.ok(!('confirmCookie' in body));
            views++;
            await route.fulfill({ response });
        });
        const privacy = await page.goto('/privacy');
        assert.equal(privacy.headers()['x-frame-options'], 'DENY');
        assert.match(privacy.headers()['content-security-policy'], /frame-ancestors 'none'/);
        assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
        await page.getByRole('heading', { name: '개인정보 처리방침' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(views, 0);
        const policy = await page.locator('main').innerText();
        for (const term of ['10분', '브라우저 기준 추정치', '만료일 없음', 'Vercel', 'Render', 'Neon', 'Google', '시행일', '30일 이내', 'lottomagic.contact@gmail.com']) {
            assert.ok(policy.includes(term));
        }
        assert.doesNotMatch(policy, /365일|35일|48시간|oddcoding64|jsDelivr|LOTTO_|jdbc:|localhost|HMAC|v2-rules|dayDigits|lastDayMonths/);
        assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/privacy-' + width + '.png', fullPage: true });

        // 이전 버전의 쿠키가 남아 있어도 통계·추첨 API에 보내지 않는다.
        await page.context().addCookies([{ name: 'lotto-visitor-test', value: 'obsolete', url: base.origin, httpOnly: true }]);
        await page.goto('/');
        await page.getByRole('button', { name: '오늘 하루 보지 않기' }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        const footer = page.getByRole('navigation', { name: '개인정보와 문의' });
        await footer.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await footer.getByRole('button').count(), 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/home-' + width + '.png', fullPage: true });
        await page.waitForFunction(() => !!localStorage.getItem('lotto-visit-date'));
        assert.equal(views, 1);
        const before = views;
        await footer.getByRole('button', { name: '문의하기' }).click();
        const mail = page.getByRole('link', { name: /메일 보내기/ });
        assert.equal(await mail.getAttribute('href'), 'mailto:lottomagic.contact@gmail.com?subject=' + encodeURIComponent('LottoMagic 문의'));
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await footer.getByRole('button', { name: '개인정보 처리방침' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByText(/회원가입이나/).waitFor();
        for (const title of ['브라우저 저장소', '이용 통계와 보관 기간', '외부 서비스와 국외 이전', '문의와 권리 행사']) {
            await dialog.getByRole('button', { name: '다음 항목' }).click();
            await dialog.getByRole('heading', { name: new RegExp(title) }).waitFor();
            const article = dialog.getByRole('article');
            assert.ok(await article.evaluate(el => el.scrollWidth <= el.clientWidth));
            if (title.includes('통계')) await article.getByRole('table').waitFor();
            if (title.includes('권리')) assert.equal(await article.getByRole('link', { name: 'lottomagic.contact@gmail.com' }).getAttribute('href'), 'mailto:lottomagic.contact@gmail.com');
            if (process.env.SHOTS && title.includes('권리')) {
                await dialog.screenshot({ path: process.env.SHOTS + '/dialog-' + width + '.png' });
            }
        }
        await dialog.getByRole('button', { name: '이전 항목' }).click();
        await dialog.getByText('4 / 5').waitFor();
        await dialog.getByText(/googlekrsupport/).scrollIntoViewIfNeeded();
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(views, before);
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
        assert.deepEqual((await page.context().cookies(base.href)).filter(c => c.name.includes('visitor')).map(c => c.value), ['obsolete']);
        assert.equal(views, 1);
        assert.equal(external.length, 0);
        assert.deepEqual(violations, []);
        console.log({ width, views, external: external.length });
        await page.close();
    }
} finally {
    await browser.close();
}
