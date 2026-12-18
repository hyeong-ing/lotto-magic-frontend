'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import Link from '@/components/common/PageLink';
import { BadgeThemeIdSchema, type BadgeThemeId } from '@/lib/api/fortuneApi';
import { fortuneMessages, legendMessages } from '@/lib/fortuneMessages';
import { readCollection, resetCollection, subscribeCollection } from '@/lib/fortuneCollection';
import CollectionDialog from './CollectionDialog';
import styles from './CollectionPage.module.css';

function SecretLetter({ title, text }: { title: string; text: string }) {
    const [open, setOpen] = useState(false);
    return (
        <button type="button" className={styles.secret} aria-expanded={open}
            aria-label={open ? undefined : '봉인된 비밀 편지 열기'}
            onPointerEnter={event => {
                if (event.pointerType === 'mouse') setOpen(true);
            }}
            onPointerLeave={event => {
                if (event.pointerType === 'mouse') setOpen(false);
            }}
            onClick={() => setOpen(value => !value)}
            onBlur={() => setOpen(false)}>
            <span className={styles.cover} aria-hidden="true">
                <span className={styles.envelope}>
                    <Image src="/fortune/hidden-envelope.webp" alt="" width={1635} height={962} unoptimized />
                </span>
                <span className={styles.invitation}>봉인된 편지<small>편지 열기  ›</small></span>
            </span>
            <span className={styles.paper} aria-hidden={!open}>
                <strong>{title}</strong>
                <span>{text}</span>
            </span>
        </button>
    );
}

const themeNames: Record<BadgeThemeId, string> = {
    space: '우주', luck: '행운', animal: '동물', love: '사랑', daily: '일상', nature: '자연',
};
const messageGroups = [
    ['BASIC', '초급', '#ac9076'], ['COMMON', '일반', '#999ea7'], ['ADVANCED', '고급', '#69a780'],
    ['RARE', '희귀', '#528bcb'], ['HEROIC', '영웅', '#a06cd5'], ['SUPREME', '최고 행운', '#df4853'],
] as const;
const messageTotal = Object.values(fortuneMessages).flat().length;
const badgeTotal = BadgeThemeIdSchema.options.length;
type Tab = 'messages' | 'badges';
type Dialog = { type: 'reset' } | { type: 'badge'; theme: BadgeThemeId };

function BadgeImage({ theme }: { theme: BadgeThemeId }) {
    return <Image src={'/fortune/badges/' + theme + '.webp'}
        width={66} height={66} alt="" unoptimized />;
}

export default function CollectionPage({ returnHref }: { returnHref: string }) {
    const [tab, setTab] = useState<Tab>('messages');
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const [resetFailed, setResetFailed] = useState(false);
    const resetting = useRef(false);
    const reduceMotion = useReducedMotion();
    const { data, refetch } = useQuery({
        queryKey: ['fortune-collection'], queryFn: readCollection, staleTime: 0,
    });

    useEffect(() => subscribeCollection(() => { void refetch(); }), [refetch]);

    const entries = data?.entries ?? {};
    const groups = messageGroups.map(([grade, label, color]) => ({
        grade, label, color, total: fortuneMessages[grade].length,
        owned: fortuneMessages[grade].filter(message => entries[message.id]),
    }));
    const ownedMessages = groups.reduce((total, group) => total + group.owned.length, 0);
    const hasBadge = (theme: BadgeThemeId) => Boolean(entries[legendMessages[theme].id]);
    const badges = [...BadgeThemeIdSchema.options].sort((a, b) => Number(hasBadge(b)) - Number(hasBadge(a)));
    const ownedBadges = badges.filter(hasBadge).length;
    const collected = ownedMessages + ownedBadges;
    const hidden = entries['fortune-046']?.hidden;
    const selectedBadge = dialog?.type === 'badge' && hasBadge(dialog.theme) ? dialog.theme : null;

    function handleTabKey(event: KeyboardEvent<HTMLButtonElement>) {
        const tabs: Tab[] = ['messages', 'badges'];
        let next: Tab;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = tab === 'messages' ? 'badges' : 'messages';
        else if (event.key === 'Home') next = tabs[0];
        else if (event.key === 'End') next = tabs[1];
        else return;
        event.preventDefault();
        setTab(next);
        document.getElementById('tab-' + next)?.focus();
    }

    async function handleReset(close: () => void) {
        if (resetting.current) return;
        resetting.current = true;
        const success = await resetCollection();
        setResetFailed(!success);
        close();
    }

    return (
        <main className={styles.page}>
            <div className={styles.book}>
                <header>
                    <Link href={returnHref} replace className={styles.back}>
                        ‹&nbsp; {returnHref === '/' ? '메인' : '결과'}
                    </Link>
                    <h1>행운 도감</h1>
                    <p className={styles.warning}>브라우저 데이터를 지우면 모은 기록도 사라져요.</p>
                    {(resetFailed || data?.unavailable) && <p role="alert" className={styles.warning}>
                        도감 저장 공간을 확인해 주세요. 기록을 읽거나 변경하지 못했어요.
                    </p>}
                    <div className={styles.count}><span>공개 수집</span>
                        <strong>{data ? collected : '–'} / {messageTotal + badgeTotal}</strong>
                    </div>
                    <progress className={styles.progress} aria-label="공개 수집" value={collected} max={messageTotal + badgeTotal} />
                    <div role="tablist" aria-label="도감 종류" className={styles.tabs}>
                        {(['messages', 'badges'] as const).map(key => (
                            <button key={key} id={'tab-' + key} role="tab" type="button"
                                aria-selected={tab === key} aria-controls={'panel-' + key}
                                tabIndex={tab === key ? 0 : -1}
                                onKeyDown={handleTabKey} onClick={() => setTab(key)}>
                                {key === 'messages' ? '행운 메시지' : '전설 뱃지'}
                                <small>{data ? (key === 'messages' ? ownedMessages : ownedBadges) : '–'} / {key === 'messages' ? messageTotal : badgeTotal}</small>
                            </button>
                        ))}
                    </div>
                </header>
                <div className={styles.content}>
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={tab} role="tabpanel" tabIndex={0} id={'panel-' + tab} aria-labelledby={'tab-' + tab}
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 5 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reduceMotion ? 0 : -3 }}
                            transition={{ duration: reduceMotion ? 0 : 0.14, ease: 'easeOut' }}>
                            {!data ? <p role="status">도감을 펼치고 있어요.</p> : tab === 'messages' ? <>
                                {ownedMessages === 0 && <p className={styles.firstMessage}>오늘의 행운을 뽑으면 여기에 첫 메시지가 담겨요.</p>}
                                {groups.map(group => (
                                    <section className={styles.group} key={group.grade} aria-labelledby={'grade-' + group.grade}>
                                        <div className={styles.groupTitle}>
                                            <h2 id={'grade-' + group.grade}><i style={{ backgroundColor: group.color }} />{group.label}</h2>
                                            <span>{group.owned.length} / {group.total}</span>
                                        </div>
                                        {group.owned.length > 0 && <ul className={styles.messages}>
                                            {group.owned.map(message => <li key={message.id}>{message.text}</li>)}
                                        </ul>}
                                        {group.owned.length < group.total && <div className={styles.lockGrid} aria-hidden="true">
                                            {Array.from({ length: group.total - group.owned.length }, (_, index) => <span key={index} />)}
                                        </div>}
                                    </section>
                                ))}
                            </> : <>
                                <div className={styles.badges}>
                                    {badges.map(theme => hasBadge(theme) ? (
                                        <button type="button" key={theme} aria-haspopup="dialog"
                                            onClick={() => setDialog({ type: 'badge', theme })}>
                                            <BadgeImage theme={theme} /><span>{themeNames[theme]}</span>
                                        </button>
                                    ) : (
                                        <div key={theme}>
                                            <Image src="/fortune/badges/lock.svg" alt="잠긴 전설 뱃지" width={28} height={32} unoptimized />
                                        </div>
                                    ))}
                                </div>
                                {hidden ? <SecretLetter title={hidden.title} text={hidden.text} /> :
                                    <p className={styles.question}>?</p>}
                            </>}
                        </motion.div>
                    </AnimatePresence>
                </div>
                <footer className={styles.footer}><button type="button" onClick={() => { resetting.current = false; setDialog({ type: 'reset' }); }}>기록 초기화</button></footer>
            </div>
            {(selectedBadge || dialog?.type === 'reset') &&
                <CollectionDialog onClose={() => setDialog(null)}>{close => selectedBadge ? <>
                    <div className={styles.badgeHeading}><span><BadgeImage theme={selectedBadge} /></span><div>
                        <p>전설 뱃지 &nbsp;·&nbsp; {themeNames[selectedBadge]}</p>
                        <h2 id="collection-dialog-title">{legendMessages[selectedBadge].title}</h2>
                    </div></div>
                    <p className={styles.detailText}>{legendMessages[selectedBadge].text}</p>
                </> : <>
                    <h2 id="collection-dialog-title" className={styles.resetTitle}>도감 기록을 지울까요?</h2>
                    <p className={styles.resetText}>
                        이 브라우저에 모은 메시지와 뱃지가 모두 사라져요.<br />
                        한 번 지우면 되돌릴 수 없어요.
                    </p>
                    <div className={styles.actions}><button type="button" onClick={close}>취소</button>
                        <button type="button" onClick={() => void handleReset(close)}>기록 지우기</button></div>
                </>}</CollectionDialog>}
        </main>
    );
}
