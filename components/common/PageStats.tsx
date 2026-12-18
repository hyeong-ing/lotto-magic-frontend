'use client';

import { useEffect } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';

const key = ['today-visitors'];

const visitKey = 'lotto-visit-date';

async function recordView() {
    // 탭 간 잠금 안에서 날짜를 다시 읽어 동시에 열린 홈의 중복 집계를 줄인다.
    const visit = async () => {
        const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
        let readOnly = true;
        try {
            readOnly = localStorage.getItem(visitKey) === calendar.format(new Date());
        } catch { /* 저장소 차단 시 조회만 한다. */ }
        const response = await fetch('/api/stats/view', {
            method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(8000),
            headers: { 'X-Request-Id': crypto.randomUUID(), ...(readOnly && { 'X-Stats-Read': '1' }) },
        });
        const summary = await response.json();
        if (!readOnly && response.ok && typeof summary.visitorCount === 'number' && summary.date === calendar.format(new Date())) {
            try {
                localStorage.setItem(visitKey, summary.date);
            } catch { /* 용량이 부족해도 집계 결과를 표시한다. */ }
        }
        return summary;
    };
    return navigator.locks ? navigator.locks.request(visitKey, visit) : visit();
}

export function PageStats() {
    const path = usePathname();
    const client = useQueryClient();
    useEffect(() => {
        if (path !== '/') return;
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
    const { data } = useQuery<number | null>({ queryKey: key, queryFn: skipToken });
    return <span title="한국 시간 기준, 브라우저의 일일 방문 추정치">
        오늘의 이용자 {data == null ? <span role="img" aria-label="집계 준비 중">—</span> : data.toLocaleString('ko-KR')}
    </span>;
}
