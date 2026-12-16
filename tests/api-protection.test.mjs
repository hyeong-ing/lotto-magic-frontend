import assert from 'node:assert/strict';
import { test } from 'node:test';
import { minuteLimit, readSelection } from '../lib/apiProtection.server.ts';

const url = 'http://localhost/api/fortune/draw';

test('fixed minute counters separate trusted addresses, expire, and cap memory', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 60500 });
    const original = process.env.VERCEL;
    try {
        process.env.VERCEL = '1';
        const limit = minuteLimit(30);
        const hit = ip => limit(new Request(url, { headers: { 'x-vercel-forwarded-for': ip } }));
        for (let i = 0; i < 30; i++) assert.equal(hit('192.0.2.1'), undefined);
        assert.equal(hit('192.0.2.1').status, 429);
        assert.equal(hit('192.0.2.2'), undefined);
        t.mock.timers.tick(59000);
        assert.equal(hit('192.0.2.1').headers.get('Retry-After'), '1');
        t.mock.timers.tick(500);
        assert.equal(hit('192.0.2.1'), undefined);
        for (let i = 1; i < 4096; i++) assert.equal(hit('2001:db8::' + i.toString(16)), undefined);
        assert.equal(hit('192.0.2.2').status, 503);
        assert.equal(hit('192.0.2.1'), undefined);
        t.mock.timers.tick(60000);
        assert.equal(hit('192.0.2.2'), undefined);

        delete process.env.VERCEL;
        const local = minuteLimit(1);
        assert.equal(local(new Request(url)), undefined);
        assert.equal(local(new Request(url, { headers: { 'x-vercel-forwarded-for': '192.0.2.3' } })).status, 429);
    } finally {
        if (original === undefined) delete process.env.VERCEL;
        else process.env.VERCEL = original;
    }
});

test('draw validates media, decoded input and streamed bytes before signing', async () => {
    const data = { selectedElementIds: ['space-01', 'animal-02', 'love-03'] };
    const json = JSON.stringify(data);
    const read = (body, type = 'application/json') => readSelection(new Request(url, {
        method: 'POST', body, duplex: 'half', headers: { 'Content-Type': type },
    }));
    assert.deepEqual(await read(json.padEnd(1024), 'application/json; charset=utf-8'), data);
    assert.equal((await read(json, 'text/plain')).status, 415);
    assert.equal((await read('{')).status, 400);
    assert.equal((await read(JSON.stringify({ ...data, date: '2000-01-01' }))).status, 400);
    assert.equal((await read(JSON.stringify({ selectedElementIds: Array(3).fill('space-01') }))).status, 400);
    const stream = new ReadableStream({
        start(controller) {
            controller.enqueue(new TextEncoder().encode(json.padEnd(1024)));
            controller.enqueue(new Uint8Array([32]));
        },
    });
    assert.equal((await read(stream)).status, 413);
});
