import assert from 'node:assert/strict';

const base = new URL(process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const home = process.env.TEST_PUBLIC_HOME;
const title = '무료 로또 번호 생성기 – 행운의 마법진 · LottoMagic';
const description = '120개 요소 중 마음에 드는 3개를 골라 무료로 로또 번호를 만들어 보세요. 마법진에서 오늘의 행운 점수를 확인하고 행운 메시지와 전설 뱃지를 모아 보세요.';

async function read(path, status = 200) {
    const response = await fetch(new URL(path, base), { redirect: 'manual' });
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get('x-robots-tag'), !home || path.startsWith('/api/') ? 'noindex' : null, path);
    return response.text();
}

const titles = new Set();
for (const path of ['/', '/collection?from=result', '/result', '/result?temporary=1', '/loading', '/result-error', '/legacy']) {
    const html = await read(path);
    const head = html.split('</head>')[0];
    const meta = key => head.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];
    const current = head.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(current && meta('description'), path);
    titles.add(current);
    const index = path === '/' && home;
    assert.equal(meta('robots')?.split(',')[0], index ? 'index' : 'noindex', path);
    assert.deepEqual([...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), index ? [home] : []);
    assert.doesNotMatch(html, /LOTTO_V2_RULES_FILE|v2-rules\.json|LOTTO_STATS_SECRET/);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
    assert.deepEqual(schemas.map(match => JSON.parse(match[1])), index ? [{
        '@context': 'https://schema.org', '@type': 'WebSite', name: 'LottoMagic',
        alternateName: '로또 번호 생성 마법진', url: home,
    }] : []);
    if (path !== '/') continue;
    const guide = html.match(/<section[^>]*aria-labelledby="guide-title"[^>]*>(.*?)<\/section>/s)?.[1];
    assert.ok(guide);
    for (const text of ['마음에 드는 요소 3가지', '테마마다 전설의 마법진', '1인 개발 사이트']) {
        assert.ok(guide.includes(text));
    }
    assert.equal(current, title);
    assert.equal(meta('description'), description);
    assert.equal(meta('og:url'), home);
    assert.equal(meta('og:image:height'), '600');
    assert.equal(meta('twitter:card'), 'summary_large_image');
    for (const kind of ['og', 'twitter']) {
        assert.equal(meta(kind + ':title'), title);
        assert.equal(meta(kind + ':description'), description);
        const image = new URL(meta(kind + ':image'));
        assert.equal(image.pathname, '/og-image.png');
        if (home) assert.equal(image.origin, new URL(home).origin);
    }
}
assert.equal(titles.size, 6);
const robots = await read('/robots.txt');
assert.match(robots, /Allow: \/$/m);
assert.doesNotMatch(robots, /Disallow/i);
assert.equal(robots.match(/Sitemap: (\S+)/)?.[1], home && new URL('/sitemap.xml', home).href);
const xml = await read('/sitemap.xml');
assert.match(xml, /<urlset /);
assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]), home ? [home] : []);
await read('/api/v2/lotto/options');
await read('/api/fortune/draw', 405);
await read('/api/stats/view', 405);
console.log('최초 HTML, 검색 노출 정책, 공유 메타, robots, sitemap, API 검증 통과');
