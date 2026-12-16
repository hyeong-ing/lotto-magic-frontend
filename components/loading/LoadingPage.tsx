'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { FadeLoader } from 'react-spinners';

import { transitionToPage } from '@/components/common/PageLink';
import BrandHeader from '@/components/common/BrandHeader';
import { discardDraw, finishDraw, getActiveDraw, leaveForResult, startFortuneDraw } from '@/lib/fortuneFlow';
import styles from './LoadingPage.module.css';

const loadingCaption = '우주에서 미래를 엿보는 중...';

export default function LoadingPage() {
    const router = useRouter();
    const [skipped, setSkipped] = useState(false);
    const [sequenceDone, setSequenceDone] = useState(false);
    const [failure, setFailure] = useState('');
    const [attempt, setAttempt] = useState(0);
    const leaving = useRef(false);
    const cleanup = useRef<number | undefined>(undefined);

    useEffect(() => {
        window.clearTimeout(cleanup.current);
        const draw = getActiveDraw();
        const timer = window.setTimeout(() => setSequenceDone(true),
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 5000);
        return () => {
            window.clearTimeout(timer);
            // Strict Mode remounts reuse this draw. A real departure cancels it.
            if (draw) cleanup.current = window.setTimeout(() => discardDraw(draw), 0);
        };
    }, [attempt]);

    useEffect(() => {
        if (leaving.current) return;
        let here = true;
        const draw = getActiveDraw();
        if (!draw) {
            let legacy = false;
            try {
                const source = new URLSearchParams(window.location.search);
                legacy = source.get('legacy') === '1' && Boolean(sessionStorage.getItem('lotto-result'));
            } catch { /* blocked storage */ }
            if (!legacy) router.replace('/');
            else if (skipped || sequenceDone) {
                leaving.current = true;
                transitionToPage(() => router.replace('/result'));
            }
            return;
        }
        async function complete() {
            if (!draw) return;
            const outcome = await draw.response;
            if (!here || draw !== getActiveDraw()) return;
            if (!outcome || outcome === 'duplicate') {
                setFailure(outcome === 'duplicate' ? '이미 처리된 요청이에요. 다시 시도하면 새로 생성해요.' : '행운을 불러오지 못했어요.');
                return;
            }
            if ('retryAfter' in outcome) {
                setFailure('요청이 많아요. ' + outcome.retryAfter + '초 후 다시 시도해 주세요.');
                return;
            }
            if (!skipped && !sequenceDone) return;
            const stored = await finishDraw(draw, outcome);
            if (here && draw === getActiveDraw()) {
                leaving.current = true;
                leaveForResult(draw, outcome.result.grade);
                transitionToPage(() => router.replace(stored ? '/result' : '/result?temporary=1'));
            }
        }
        void complete();
        return () => { here = false; };
    }, [attempt, skipped, sequenceDone, router]);

    function retry() {
        const draw = getActiveDraw();
        if (!draw) return;
        startFortuneDraw(draw.selection);
        setFailure('');
        setSkipped(false);
        setSequenceDone(false);
        setAttempt(value => value + 1);
    }

    const waiting = skipped || sequenceDone;
    return (
        <main className={styles.page}>
            <div className={styles.shell}>
                <BrandHeader />
                <div className={styles.spaceFrame}>
                    <Image src="/space.png" alt="" fill priority sizes="292px" className={styles.space} />
                    <div className={styles.spinner} aria-hidden="true">
                        <FadeLoader color="#B9FF9D99" height={10} width={3} radius={2} margin={0} />
                    </div>
                    <Image src="/alien.png" alt="외계인" width={136} height={136} priority className={styles.alien} />
                </div>
                <p className={styles.caption} role="status">{failure ? failure :
                    waiting ? '결과를 기다리고 있어요…' : <>
                        <span className={styles.accessibleCaption}>{loadingCaption}</span>
                        <span aria-hidden="true" className={styles.typing}>
                            {Array.from(loadingCaption, (letter, index) => (
                                <span key={index} style={{ animationDelay: (index * 4 / (loadingCaption.length - 1)) + 's' }}>{letter}</span>
                            ))}
                        </span>
                    </>}</p>
                <div className={styles.controls}>
                    {failure ? <>
                        <button onClick={retry}>다시 시도</button>
                        <button onClick={() => transitionToPage(() => router.replace('/'))}>처음으로</button>
                    </> : <button disabled={waiting} onClick={() => setSkipped(true)}>{waiting ? '응답 대기 중' : '스킵'}</button>}
                </div>
            </div>
        </main>
    );
}
