'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';

const key = ['today-visitors'];

async function recordView() {
    const event = crypto.randomUUID();
    const send = async () => {
        const response = await fetch('/api/stats/view', {
            method: 'POST', headers: { 'X-Request-Id': event }, signal: AbortSignal.timeout(8000),
        });
        return response.json();
    };
    // 여러 탭의 최초 방문 때 서로 다른 쿠키가 발급되지 않도록 한다.
    const visit = async () => {
        const first = await send();
        return first.confirmCookie ? send() : first;
    };
    return navigator.locks ? navigator.locks.request('lotto-visitor', visit) : visit();
}

export function PageStats() {
    const path = usePathname();
    const client = useQueryClient();
    useEffect(() => {
        if (!['/', '/collection', '/result'].includes(path)) return;
        let current = true;
        let expiry: number | undefined;
        function visit() {
            window.clearTimeout(expiry);
            client.setQueryData(key, null);
            void recordView().then(summary => {
                if (!current || typeof summary.visitorCount !== 'number') return;
                // 전날의 숫자는 자정에 지우되 새 조회나 방문을 만들지 않는다.
                const remaining = Date.parse(summary.date + 'T00:00:00+09:00') + 86_400_000 - Date.now();
                if (remaining > 0 && remaining <= 86_400_000) {
                    client.setQueryData(key, summary.visitorCount);
                    expiry = window.setTimeout(() => client.setQueryData(key, null), remaining);
                }
            }).catch(() => { /* 통계 장애는 서비스 이용을 막지 않는다. */ });
        }
        function restore(event: PageTransitionEvent) {
            if (event.persisted) visit();
        }
        // Strict Mode의 첫 효과 정리와 즉시 이동하는 경로를 제외한다.
        const timer = window.setTimeout(visit, 0);
        window.addEventListener('pageshow', restore);
        return () => {
            current = false;
            window.clearTimeout(timer);
            window.clearTimeout(expiry);
            window.removeEventListener('pageshow', restore);
        };
    }, [path, client]);
    return null;
}

export function TodayVisitors() {
    const { data } = useQuery<number | null>({ queryKey: key, enabled: false });
    return <span title="한국 시간 기준, 익명 브라우저별 하루 한 번">
        오늘의 이용자 {data == null ? <span role="img" aria-label="집계 준비 중">—</span> : data.toLocaleString('ko-KR')}
    </span>;
}
