'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

import BrandHeader from '@/components/common/BrandHeader';
import PageLink from '@/components/common/PageLink';
import { showMagicToast } from '@/components/common/MagicToast';
import { clearFortuneSession, type readFortuneSession } from '@/lib/fortuneStorage';
import FortuneScene from './FortuneScene';
import { night, paper, artPath, palettes, symbolPath } from './resultArt';
import styles from './FortuneResultView.module.css';

type Session = NonNullable<ReturnType<typeof readFortuneSession>>;

function registrationLabel({ collectionStatus, result, message }: Session) {
    if (collectionStatus === 'failed') return '도감에 저장하지 못했어요. 브라우저 저장 공간을 확인해주세요.';
    if (collectionStatus === 'existing') {
        return result.grade === 'LEGENDARY' ? message.title + ' · 이미 획득한 뱃지예요.' : '이미 도감에 담긴 기록이에요.';
    }
    if (collectionStatus !== 'new') return result.grade === 'LEGENDARY' ? message.title : '';
    if (result.grade === 'LEGENDARY') return message.title + ' · 첫 전설 뱃지 획득';
    if (result.grade === 'HIDDEN') return '새 특별 기록을 도감에 담았어요.';
    return '새 행운 메시지를 도감에 담았어요.';
}

export default function FortuneResultView({ session }: { session: Session & { reveal: boolean } }) {
    const sheet = useRef<HTMLDivElement>(null);
    const [playing, setPlaying] = useState(session.reveal);
    const [Reveal, setReveal] = useState<typeof import('./SpecialReveal').default>();
    const finish = useCallback(() => setPlaying(false), []);

    useEffect(() => {
        if (!playing) return;
        let here = true;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        motion.addEventListener('change', finish);
        const timeout = window.setTimeout(finish, 1800);
        void import('./SpecialReveal').then(module => {
            window.clearTimeout(timeout);
            if (here) setReveal(() => module.default);
        }).catch(finish);
        return () => {
            here = false;
            window.clearTimeout(timeout);
            motion.removeEventListener('change', finish);
        };
    }, [playing, finish]);

    const { result, message } = session;
    const scene = useRef<SVGSVGElement>(null);
    const [saving, setSaving] = useState(false);
    const palette = palettes[result.grade];
    const symbol = symbolPath(result);
    const isHidden = result.grade === 'HIDDEN';
    const special = Boolean(symbol || isHidden);
    const registration = registrationLabel(session);

    async function handleCopyClick() {
        try {
            await navigator.clipboard.writeText(result.numbers.join(', '));
            showMagicToast('복사완료!');
        } catch {
            showMagicToast('번호 복사에 실패했어요.');
        }
    }

    async function handleSaveClick() {
        if (saving || !scene.current) return;
        // Capture the constellation before loading the exporter or waiting for fonts.
        const drawing = scene.current.cloneNode(true) as SVGSVGElement;
        if (result.grade === 'HEROIC') {
            const skies = [...scene.current.querySelectorAll('[data-sky]')];
            const visible = skies.findIndex(group => Number(getComputedStyle(group).opacity) > 0);
            drawing.querySelectorAll('[data-sky]').forEach((group, i) => {
                group.setAttribute('opacity', i === Math.max(0, visible) ? '1' : '0');
            });
        }
        setSaving(true);
        try {
            const { saveResultImage } = await import('./saveResultImage');
            await saveResultImage(drawing, result, message);
            showMagicToast('결과 이미지를 준비했어요.');
        } catch {
            showMagicToast('이미지를 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <main className={styles.page} style={{ backgroundColor: isHidden ? night : paper }}>
            {playing && Reveal && <Reveal result={result} message={message} sheet={sheet} onFinish={finish} />}
            <div ref={sheet} inert={playing} className={styles.sheet} data-grade={result.grade} data-special={special}
                 style={{ '--accent': palette.accent, '--ink': palette.ink } as CSSProperties}>
                <BrandHeader />
                <section className={styles.card} aria-label="오늘의 행운 결과">
                    {palette.cornerWidth && <span className={styles.corners} aria-hidden="true" style={{
                        '--corner': 'url(' + artPath(result.grade.toLowerCase() + '-corner') + ')',
                        '--corner-width': palette.cornerWidth + 'px',
                    } as CSSProperties}><i /><i /><i /><i /></span>}
                    <h2>{isHidden ? '특별 기록 발견' : '오늘의 행운'} · {palette.label}</h2>
                    <strong className={styles.score}>
                        {symbol && <Image data-symbol="" loading="eager" onError={event => { event.currentTarget.hidden = true; }} className={styles.symbol} src={symbol} alt={palette.label + ' 상징'} width={37} height={37} unoptimized />}
                        {isHidden ? 'ERROR' : result.score + '점'}
                    </strong>
                    <p className={styles.message}>{message.text}</p>
                    {isHidden && <p className={styles.title}>{message.title}</p>}
                </section>
                <FortuneScene result={result} sceneRef={scene} />
                <div className={styles.actions}>
                    {registration && <p className={styles.registration} data-failed={session.collectionStatus === 'failed'}>{registration}</p>}
                    {session.temporary && <p className={styles.registration} data-failed="true">임시 결과예요. 새로고침하면 사라져요.</p>}
                    <nav aria-label="결과 메뉴" className={styles.mainLinks}>
                        <PageLink href="/" onNavigate={clearFortuneSession}>처음으로</PageLink>
                        <PageLink href={session.temporary ? '/collection?from=temporary-result' : '/collection?from=result'}>행운 도감</PageLink>
                    </nav>
                    <nav aria-label="번호 및 이미지" className={styles.tools}>
                        <button type="button" onClick={handleCopyClick}>번호 복사</button>
                        <button type="button" onClick={handleSaveClick} disabled={saving} aria-busy={saving}>
                            {saving ? '저장 중…' : '이미지 저장'}
                        </button>
                        <a href="https://www.dhlottery.co.kr/" target="_blank" rel="noreferrer">로또 사러가기</a>
                    </nav>
                </div>
            </div>
        </main>
    );
}
