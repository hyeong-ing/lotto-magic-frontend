import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { contactEmail } from './contact';
import { privacySections } from './privacySections';
import CollectionDialog from '@/components/collection/CollectionDialog';
import styles from './FortuneHome.module.css';

const pages = [
    '마음에 드는 요소 3가지를 골라주세요.\n 쿵짝쿵짝~ 짜잔!\n 나만의 로또 번호 마법진이 완성돼요.',
    '여섯 전설의 마법진이 숨어 있어요.\n 히든 마법진도 찾아보고\n 행운 메시지와 뱃지를 모아보세요!',
    '1인 개발 사이트예요.\n 오류를 발견하셨다면 \n아래 ‘문의하기’로 알려주세요.',
];

export function UsageGuide() {
    const [index, setIndex] = useState(0);
    const reduced = useReducedMotion();
    const [direction, setDirection] = useState(0);

    function move(step: number) {
        setDirection(Math.sign(step));
        setIndex(current => (current + step + pages.length) % pages.length);
    }

    return (
        <section className={styles.guide} aria-labelledby="guide-title">
            <h2 id="guide-title">이용 방법</h2>
            <div className={styles.slides}>
                <button type="button" aria-label="이전 안내" onClick={() => move(-1)}>‹</button>
                <div className={styles.copy} aria-live="polite" aria-atomic="true">
                    {pages.map((page, i) => (
                        <motion.p key={i === index ? "active-" + i : page} aria-hidden={i !== index}
                            initial={reduced || !direction || i !== index ? false : { opacity: 0, x: direction * 14 }}
                            animate={{ opacity: i === index ? 1 : 0, x: 0 }}
                            transition={{ duration: reduced ? 0 : 0.22 }}>
                            {page}
                        </motion.p>
                    ))}
                </div>
                <button type="button" aria-label="다음 안내" onClick={() => move(1)}>›</button>
            </div>
            <div className={styles.dots}>
                {pages.map((page, i) => (
                    <button key={page} type="button" aria-label={`이용 방법 ${i + 1}페이지`}
                        aria-current={index === i ? 'page' : undefined} onClick={() => move(i - index)} />
                ))}
            </div>
        </section>
    );
}

const noticeKey = 'lottomagic:v2:notice:hidden-date';
let dismissed = false;

function today() {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

export function HomeHelp() {
    const [panel, setPanel] = useState<'notice' | 'contact' | 'privacy' | null>(null);

    useEffect(() => {
        if (dismissed) return;
        const frame = requestAnimationFrame(() => {
            try {
                if (localStorage.getItem(noticeKey) === today()) return;
            } catch {
                // 저장소를 사용할 수 없는 환경에서도 주의사항은 안내한다.
            }
            setPanel('notice');
        });
        return () => cancelAnimationFrame(frame);
    }, []);

    function hideToday(close: () => void) {
        try {
            localStorage.setItem(noticeKey, today());
        } catch {
            // 저장이 차단돼도 현재 화면에서는 닫을 수 있다.
        }
        close();
    }

    return (
        <footer className={styles.footer}>
            <nav className={styles.links} aria-label="개인정보와 문의">
                {process.env.LOTTO_PRIVACY_REVIEW &&
                    <button className={styles.contact} type="button" onClick={() => setPanel('privacy')}>개인정보 처리방침</button>}
                <button className={styles.contact} type="button" onClick={() => setPanel('contact')}>문의하기</button>
            </nav>
            {panel && <CollectionDialog onClose={() => {
                if (panel === 'notice') dismissed = true;
                setPanel(null);
            }}>{close => (
                <div className={styles.help} data-panel={panel}>
                    {panel === 'notice' ? <>
                        <h2 id="collection-dialog-title" tabIndex={-1}> 🍀 행운 도감, 꼭 기억해 주세요!</h2>
                        <p>모은 메시지와 뱃지는 지금 쓰는 기기의 이 브라우저에만 저장돼요.</p>
                        <p>사이트 데이터를 지우거나 기록을 초기화하면 <strong>도감을 복구할 수 없어요.</strong> 시크릿 창을 모두 닫으면 그 안에서 모은 기록도 사라집니다.</p>
                        <div>
                            <button type="button" onClick={() => hideToday(close)}>오늘 하루 보지 않기</button>
                            <button type="button" onClick={close}>확인했어요</button>
                        </div>
                    </> : panel === 'privacy' ? <PrivacyGuide /> : <>
                        <h2 id="collection-dialog-title">📬 문의하기</h2>
                        <p>어떤 화면에서 무슨 일이 있었나요?</p>
                        <p>사용한 기기와 브라우저를 함께 알려주시면 오류를 찾는 데 도움이 돼요.</p>
                        <p>단! 행운 도감은 브라우저에만 저장돼요.</p>
                        <p><strong>개발자도 삭제된 기록을 복구할 수 없어요.😿</strong></p>
                        <a href={'mailto:' + contactEmail + '?subject=' + encodeURIComponent('LottoMagic 문의')}>메일 보내기 ↗</a>
                    </>}
                </div>
            )}</CollectionDialog>}
        </footer>
    );
}

function PrivacyGuide() {
    const [index, setIndex] = useState(0);
    const [direction, setDirection] = useState(1);
    const reduced = useReducedMotion();
    const count = privacySections.length;

    function move(step: number) {
        setDirection(step);
        setIndex(current => (current + step + count) % count);
    }

    return <>
        <h2 id="collection-dialog-title">개인정보 처리방침</h2>
        <motion.article key={index} className={styles.policy} tabIndex={0}
            initial={reduced ? false : { opacity: 0, x: direction * 12 }}
            animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
            {privacySections[index]}
        </motion.article>
        <nav className={styles.pager} aria-label="개인정보 처리방침 페이지">
            <button type="button" aria-label="이전 항목" onClick={() => move(-1)}>‹</button>
            <span aria-live="polite" aria-atomic="true">{index + 1} / {count}</span>
            <button type="button" aria-label="다음 항목" onClick={() => move(1)}>›</button>
        </nav>
    </>;
}
