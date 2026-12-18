// 빌드된 Next와 응답을 보류하는 로컬 Spring 대역으로 실제 취소와 자동 재시도 여부를 확인한다.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import catalog from '../mocks/fortuneCatalog.json' with { type: 'json' };

const selectedElementIds = catalog.themes.find(theme => theme.id === 'base').elements.slice(0, 3).map(item => item.id);
const calls = [];
const closed = [];
const slow = createServer((req, res) => {
    calls.push(req.url);
    req.resume();
    res.on('close', () => closed.push(req.url));
});
slow.listen(0, '127.0.0.1');
await once(slow, 'listening');
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '14774'], {
    env: { ...process.env, LOTTO_API_BASE_URL: 'http://127.0.0.1:' + slow.address().port,
        LOTTO_STATS_MODE: 'test', LOTTO_SERVICE_SECRET: randomUUID(), LOTTO_STATS_SECRET: randomUUID() },
    stdio: ['ignore', 'pipe', 'inherit'],
});
try {
    for await (const chunk of child.stdout) {
        if (chunk.toString().includes('Ready')) break;
    }
    assert.equal(child.exitCode, null);
    const origin = 'http://127.0.0.1:14774';
    const view = '/api/stats/view';
    const start = performance.now();
    await Promise.all(['/api/fortune/draw', '/api/v2/lotto/options', view].map(async path => {
        const response = await fetch(origin + path, {
            method: path.endsWith('options') ? 'GET' : 'POST',
            headers: { origin, 'Content-Type': 'application/json', 'X-Request-Id': randomUUID() },
            body: path.endsWith('draw') ? JSON.stringify({ selectedElementIds }) : undefined,
            signal: AbortSignal.timeout(15000),
        });
        assert.equal(response.headers.get('set-cookie'), null);
        const elapsed = Math.round(performance.now() - start);
        console.log(path, response.status, elapsed);
        assert.equal(response.status, path === view ? 200 : 503);
        if (path === view) assert.equal((await response.json()).visitorCount, null);
        const expected = path === view ? 5000 : 10000;
        assert.ok(elapsed >= expected - 100 && elapsed < expected + 3000);
    }));
    assert.equal(calls.length, 3);
    await new Promise(resolve => setTimeout(resolve, 250));
    assert.deepEqual(closed.sort(), calls.sort());
} finally {
    child.kill();
    slow.closeAllConnections();
    slow.close();
}
