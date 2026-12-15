'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import BrandHeader from '@/components/common/BrandHeader';
import PageLink, { transitionToPage } from '@/components/common/PageLink';
import { fortuneOptionsQuery, type ThemeId } from '@/lib/api/fortuneApi';
import { startFortuneDraw } from '@/lib/fortuneFlow';
import { canDrawFortune, selectTheme, toggleFortuneElement, type FortuneSelection } from '@/lib/fortuneSelection';
import { readLastTheme, saveLastTheme } from '@/lib/fortuneStorage';
import styles from './FortuneHome.module.css';

export default function HomePage() {
    const router = useRouter();
    const { data, isError, isFetching, refetch } = useQuery(fortuneOptionsQuery);
    const [selection, setSelection] = useState<FortuneSelection>(() => ({
        browsingThemeId: readLastTheme(),
        selectedElementIds: [],
    }));
    const [isLeaving, setIsLeaving] = useState(false);
    const submitting = useRef(false);
    const theme = data?.themes.find((item) => item.id === selection.browsingThemeId);
    const count = selection.selectedElementIds.length;
    const ready = canDrawFortune(selection, isLeaving);

    function handleThemeChange(id: ThemeId) {
        setSelection((current) => selectTheme(current, id));
        saveLastTheme(id);
    }

    function handleThemeKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        if (!data) return;
        const tabs = data.themes;
        let next = index;
        switch (event.key) {
            case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
            case 'ArrowRight': next = (index + 1) % tabs.length; break;
            case 'Home': next = 0; break;
            case 'End': next = tabs.length - 1; break;
            default: return;
        }
        event.preventDefault();
        handleThemeChange(tabs[next].id);
        event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }

    function handleCreate() {
        if (!ready || submitting.current) return;
        submitting.current = true;
        setIsLeaving(true);
        startFortuneDraw({ selectedElementIds: selection.selectedElementIds });
        transitionToPage(() => router.push('/loading'));
    }

    return (
        <main className={styles.home}>
            <div className={styles.shell}>
                <BrandHeader />
                <div className={styles.meta}>
                    <span>오늘의 이용자 <span role="img" aria-label="집계 준비 중">—</span></span>
                    <PageLink className={styles.book} href="/collection" aria-disabled={isLeaving}
                        tabIndex={isLeaving ? -1 : undefined}
                        onClick={(event) => { if (isLeaving) event.preventDefault(); }}>
                        행운 도감 <span aria-hidden="true">›</span>
                    </PageLink>
                </div>
                <section className={styles.guide} aria-labelledby="guide-title">
                    <h2 id="guide-title">이용 방법</h2>
                    <p>
                        로또 번호 주문진을 만들어주는 사이트입니다.<br />
                        원하는 요소 3가지를 넣어주시면<br />
                        쿵짝쿵짝~ 쨔잔! 하고 만들어드립니다.<br />
                        무료 배포라 로딩이 느리니 이해부탁드려요.
                    </p>
                    <p>각 테마에는 특별한 전설의 마법진이 숨어있어요.<br />다양한 행운 메시지와 뱃지를 모아보세요!</p>
                </section>

                <section className={styles.picker} aria-label="행운 요소 고르기">
                    <p className={styles.count} role="status" aria-atomic="true">선택한 요소 {count} / 3</p>
                    {data && theme ? (
                        <>
                            <div className={styles.themes} role="tablist" aria-label="행운 테마">
                                {data.themes.map((item, index) => (
                                    <button key={item.id} type="button" role="tab" id={`theme-${item.id}`}
                                        aria-selected={item.id === theme.id} aria-controls="fortune-elements"
                                        tabIndex={item.id === theme.id ? 0 : -1} disabled={isLeaving}
                                        onClick={() => handleThemeChange(item.id)} onKeyDown={(event) => handleThemeKey(event, index)}>
                                        {item.name}
                                    </button>
                                ))}
                            </div>
                            <div key={theme.id} id="fortune-elements" role="tabpanel" aria-labelledby={`theme-${theme.id}`} className={styles.elements}>
                                {theme.elements.map((item) => {
                                    const order = selection.selectedElementIds.indexOf(item.id);
                                    const selected = order >= 0;
                                    return (
                                        <button key={item.id} type="button" className={styles.tile}
                                            aria-pressed={selected} aria-label={selected ? `${item.name}, ${order + 1}번째 선택` : item.name}
                                            disabled={isLeaving || (count === 3 && !selected)}
                                            onClick={() => setSelection((current) => toggleFortuneElement(current, item.id))}>
                                            <span aria-hidden="true" className={styles.check}>{selected && order + 1}</span>
                                            <span aria-hidden="true" className={styles.emoji}>{item.emoji}</span>
                                            <span>{item.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className={styles.catalogStatus}>
                            {isError && !isFetching ? (
                                <>
                                    <p role="alert">선택 요소를 불러오지 못했어요.</p>
                                    <button type="button" onClick={() => void refetch()}>다시 불러오기</button>
                                </>
                            ) : <p role="status">선택 요소를 불러오는 중…</p>}
                        </div>
                    )}
                </section>
                <button type="button" className={styles.create} disabled={!ready} onClick={handleCreate} aria-label="쿵짝쿵짝 만들기">
                    {isLeaving ? '결과 생성 중…' : (
                        <span aria-hidden="true" className={styles.createArt} />
                    )}
                </button>

                <footer className={styles.footer}>오류제보_<br />e-mail : oddcoding64@gmail.com</footer>
            </div>
        </main>
    );
}
