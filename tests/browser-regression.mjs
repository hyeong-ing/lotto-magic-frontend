import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const baseURL = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:13981';
assert(['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname));
const output = process.env.TEST_OUTPUT;
const visual = Boolean(output);
const report = [];
const browser = await chromium.launch({ channel: 'chrome' });
const fixture = {
    numbers: [3, 11, 19, 27, 34, 42], luckScore: 84,
    luckMessage: '우주 통신 연결 완료', spellNumber: 3, spellImageUrl: '/3.png',
    selectedOptions: ['행운', '조상님의도움', '제왕의자리'],
};

async function check(viewport) {
    const context = await browser.newContext({ baseURL, viewport, locale: 'ko-KR' });
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', request => {
        if (request.url().includes('/api/lotto/')) requests.push(request.method() + ' ' + new URL(request.url()).pathname);
    });
    await page.addInitScript(() => {
        window.layoutShift = 0;
        new PerformanceObserver(list => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.layoutShift += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
    });
    async function shot(name) {
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (!visual) return;
        await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(Array.from(document.images, image => image.decode()));
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
        await page.screenshot({
            path: path.join(output, viewport.width + '-' + name + '.png'), animations: 'disabled',
            style: '[data-sonner-toaster],nextjs-portal{visibility:hidden!important} [data-tone], [class*="lottoBall"]{transform:none!important;opacity:1!important}',
        });
    }
    const optionsResponse = page.waitForResponse(response => response.url().endsWith('/api/lotto/options'));
    await page.goto('/legacy');
    assert.equal((await optionsResponse).status(), 200);
    const toggle = page.locator('[aria-expanded]').first();
    const create = page.getByRole('button', { name: /만들기/ });
    await toggle.focus();
    await page.keyboard.press('Tab');
    const closedTab = await create.evaluate(el => el === document.activeElement);
    await toggle.blur();
    await create.blur();
    await shot('home');
    const home = await page.evaluate(() => ({
        navigationMs: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
        jsBytes: performance.getEntriesByType('resource').filter(r => new URL(r.name).pathname.endsWith('.js')).reduce((n, r) => n + r.encodedBodySize, 0),
        font: document.fonts.check('16px YoonChoWooSan'), layoutShift: window.layoutShift,
    }));
    await create.click();
    await page.getByText('요소 3가지를 선택해주세요.').waitFor();
    await toggle.click();
    const options = page.locator('button[class*="optionButton"]');
    assert.equal(await options.count(), 16);
    await options.nth(0).click();
    const ariaPressed = await options.nth(0).getAttribute('aria-pressed');
    await options.nth(0).click();
    assert.equal(await page.locator('[class*="selectedInfo"] strong').textContent(), '0');
    for (let i = 0; i < 3; i++) await options.nth(i).click();
    await options.nth(3).click();
    await page.getByText('요소는 3개까지만 선택할 수 있어요.').waitFor();
    assert.equal(await page.locator('[class*="selectedInfo"] strong').textContent(), '3');
    await shot('selection');
    const drawPromise = page.waitForResponse(response => response.url().endsWith('/api/lotto/draw'));
    const start = performance.now();
    await create.click();
    const draw = await drawPromise;
    const drawMs = Math.round(performance.now() - start);
    assert.equal(draw.status(), 200);
    const result = await draw.json();
    const requestTiming = draw.request().timing();
    const apiResponseMs = Math.round(requestTiming.responseEnd);
    assert.equal(new Set(result.numbers).size, 6);
    assert.equal(result.numbers.length, 6);
    assert(result.numbers.every(n => Number.isInteger(n) && n >= 1 && n <= 45));
    assert(result.luckScore >= 0 && result.luckScore <= 100);
    await page.waitForURL('**/loading?legacy=1');
    await page.getByAltText('외계인', {exact:true}).waitFor();
    await shot('loading');
    await page.getByText(result.luckMessage, {exact:true}).waitFor();
    const resultMs = Math.round(performance.now() - start);
    const afterResponseMs = resultMs - drawMs;
    assert.equal(await page.locator('[class*="lottoBall"]').count(), 6);
    await page.reload();
    await page.getByText(result.luckMessage, {exact:true}).waitFor();
    if (visual) {
        await page.evaluate(data => sessionStorage.setItem('lotto-result',JSON.stringify(data)), fixture);
        await page.reload();
        await page.getByText(fixture.luckMessage, {exact:true}).waitFor();
        await page.getByAltText('랜덤 마법진').evaluate(img => img.decode());
        await shot('result');
    }
    await page.evaluate(() => {
        navigator.clipboard.writeText = async value => { window.copiedNumbers = value; };
    });
    await page.getByRole('button', { name: /복사하기/ }).click();
    await page.getByText('복사완료!').waitFor();
    assert.equal(await page.evaluate(() => window.copiedNumbers), (visual ? fixture : result).numbers.join(', '));
    await page.getByRole('button',{name:/다시.*시도하기/s}).click();
    await page.waitForURL(baseURL + '/');
    const record = {viewport, home, drawMs, apiResponseMs, afterResponseMs, resultMs, closedTab, ariaPressed, requests: [...requests], errors: [...errors]};
    if (visual || process.env.REQUIRE_FIXES === '1') {
        await page.goto('/result-error');
        await page.getByText('오류가 발생했습니다.').waitFor();
        await shot('error');
        await page.getByRole('link',{name:/메인페이지/}).click();
        await page.waitForURL(baseURL + '/');
        await page.goto('/legacy');
        await toggle.click();
        for (let i=0;i<3;i++) await options.nth(i).click();
        await page.route('**/api/lotto/draw', route => route.fulfill({status:503, json:{message:'테스트 서버 오류'}}));
        await create.click();
        await page.getByText('테스트 서버 오류').waitFor();
        assert.equal(new URL(page.url()).pathname, '/legacy');
        if (process.env.REQUIRE_FIXES === '1') {
            await page.unroute('**/api/lotto/draw');
            await page.evaluate(() => {
                Storage.prototype.setItem = function () { throw new DOMException('quota', 'QuotaExceededError'); };
            });
            await create.click();
            await page.getByText('결과를 저장하지 못했어요. 브라우저 저장 공간을 확인해주세요.').waitFor();
            assert.equal(new URL(page.url()).pathname, '/legacy');
            record.blockedWriteHandled = true;
        }
        await page.addInitScript(() => {
            Storage.prototype.getItem = function(key) {
                if(key === 'lotto-result') throw new DOMException('denied', 'SecurityError');
                return null;
            };
        });
        await page.goto('/result');
        record.storageRecovery = await page.waitForURL(baseURL+'/', { timeout: 3500 }).then(()=>true,()=>false);
    }
    report.push(record);
    await context.close();
}
try {
    if (visual) await mkdir(output,{recursive:true});
    for(const viewport of [{width:390,height:844},{width:1440,height:900}]) await check(viewport);
    if (process.env.REQUIRE_FIXES === '1') for (const record of report) {
        assert(record.closedTab && record.ariaPressed === 'true' && record.storageRecovery);
    }
    if (visual) await writeFile(path.join(output,'observations.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report));
} finally {
    await browser.close();
}
