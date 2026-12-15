import Image from 'next/image';
import { createPortal } from 'react-dom';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { FortuneResult } from '@/lib/api/fortuneApi';
import type { FortuneMessage } from '@/lib/fortuneMessages';
import { bolts, motif, symbolPath } from './resultArt';
import { BrokenSeal } from './FortuneCircle';
import { playReveal } from './revealMotion';
import styles from './SpecialReveal.module.css';

const twelve = Array.from({ length: 12 }, (_, i) => i);
const star = 'M0 -16 Q1 -1 10 0 Q1 1 0 16 Q-1 1 -10 0 Q-1 -1 0 -16';
function Seal({ hidden }: { hidden: boolean }) {
    return <>
        <defs>
            <radialGradient id="pulse">
                <stop stopColor="#fff1d1" stopOpacity=".7" />
                <stop offset=".54" stopColor="#f2d4a1" stopOpacity=".3" />
                <stop offset="1" stopColor="#ce4259" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="foil" x2=".7" y2="1">
                <stop stopColor="currentColor" /><stop offset=".35" stopColor={hidden ? '#e8eeff' : '#fffce8'} />
                <stop offset=".6" stopColor="currentColor" /><stop offset=".87" stopColor={hidden ? '#e8eeff' : '#fff6d4'} />
                <stop offset="1" stopColor="currentColor" />
            </linearGradient>
            <g id="rune" strokeWidth="1.2">
                <path d="M-36 -135 Q0 -157 36 -135 L0 -99Z M-30 -134 Q0 -150 30 -134 L0 -108Z" />
                <path d="M0 -183 L8 -157 0 -145 -8 -157Z M-5 -152 L-19 -159 M5 -152 L19 -159" />
                <path d={star} transform="translate(0,-130) scale(.58)" fill="currentColor" />
                <circle cy="-158" r="2.8" fill={hidden ? '#e8eeff' : '#fff9cb'} />
            </g>
        </defs>
        <g id="reveal-seal" data-seal="" fill="none" stroke="url(#foil)">
            <g data-rim="">
                <circle r="165" strokeWidth="2" pathLength="1" data-line="" />
                <circle r="151" pathLength="1" data-line="" />
                <circle r="160" strokeDasharray="1 6.85" strokeWidth="4" />
                <circle r="144" strokeWidth=".6" />
                {twelve.map(i => <g key={i} transform={'rotate(' + i * 30 + ')'}><use data-shard="" href="#rune" /></g>)}
            </g>
            <g data-wheel="">
                <path d="M0 -135 117 67.5H-117Z M0 135 -117 -67.5H117Z" pathLength="1" data-line="" strokeWidth="1.7" />
                <path d="M0 -116 116 0 0 116 -116 0Z M-82 -82H82V82H-82Z" pathLength="1" data-line="" />
                <circle r="95" strokeWidth="2" /><circle r="90" strokeDasharray="2 6" />
                <circle r="73" />
            </g>
        </g>
    </>;
}

function Crown() {
    // The crest spans y=22…161. Centre its bounds in the original 200-unit square.
    const body = 'M20 58Q77 134 100 30Q123 134 180 58L161 141Q100 129 39 141Z';
    const band = 'M38 143Q100 131 162 143L158 161Q100 151 42 161Z';
    return <svg viewBox="0 -8.5 200 200" fill="url(#gold)" stroke="#fff0b5" strokeWidth="2" strokeLinejoin="round">
        <defs>
            <linearGradient id="gold" x2=".96" y2=".22">
                <stop stopColor="#a95520" /><stop offset=".17" stopColor="#f3b351" />
                <stop offset=".31" stopColor="#fff1be" /><stop offset=".5" stopColor="#d68a34" />
                <stop offset=".72" stopColor="#ffdf8b" /><stop offset=".81" stopColor="#fff3cb" />
                <stop offset="1" stopColor="#b66022" />
            </linearGradient>
            <linearGradient id="crown-edge" x2="0" y2="1">
                <stop stopColor="#fff2c9" /><stop offset=".42" stopColor="#e2a045" />
                <stop offset=".68" stopColor="#ffd787" /><stop offset="1" stopColor="#af6025" />
            </linearGradient>
            <radialGradient id="ruby" cx=".35" cy=".25" r=".78">
                <stop stopColor="#ff9a99" /><stop offset=".45" stopColor="#ed214c" /><stop offset="1" stopColor="#790c30" />
            </radialGradient>
            <linearGradient id="polish">
                <stop stopColor="white" stopOpacity="0" /><stop offset=".52" stopColor="#fffde4" stopOpacity=".68" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <clipPath id="crown-face"><path d={body} /><path d={band} /></clipPath>
        </defs>
        <g data-crown="">
            <path d="M22 65Q100 98 178 65L159 137H41Z" fill="url(#ruby)" />
            <path d={body} />
            <path d={band} fill="url(#crown-edge)" />
            <g fill="none" strokeWidth="1.4">
                <path d="M41 147Q100 136 159 147M43 158Q100 148 157 158" stroke="#ad6026" />
                <path d="M41 149Q100 138 159 149M43 156Q100 146 157 156" />
            </g>
            {[false, true].map(reverse => <g key={String(reverse)} transform={reverse ? 'translate(200) scale(-1 1)' : undefined}>
                <path d="M27 72 50 129 76 124Q55 119 27 72" fill="#a75320" opacity=".54" stroke="none" />
                <path d="M44 100Q54 126 72 119C83 114 70 102 68 113" fill="none" strokeWidth="1.5" />
                <path d="M59 97 68 108 59 119 50 108Z" fill="url(#ruby)" />
                <g stroke="none">
                    <path d="M59 99 52 108 59 105 66 108Z" fill="#ffbeb1" />
                    <path d="M52 108 59 112 66 108 59 117Z" fill="#800e30" />
                    <path d="M59 105 66 108 59 112Z" fill="#ff6972" />
                </g>
                <circle cx="72" cy="149" r="2.5" fill="#fff9e3" stroke="#c28746" strokeWidth="1" />
            </g>)}
            <path d="M100 60 121 101 100 130 79 101Z" stroke="#b56527" />
            <path d="M100 65 117 101 100 125 83 101Z" fill="url(#ruby)" />
            <g stroke="none">
                <path d="M100 69 86 101 100 90 114 101Z" fill="#ffb6ac" />
                <path d="M86 101 100 110 114 101 100 123Z" fill="#92062b" />
                <path d="M100 90 114 101 100 110Z" fill="#ff5260" />
                <path d="M100 69 100 90 114 101Z" fill="#f85662" />
                <path d="M100 110 114 101 100 123Z" fill="#c61940" />
                <path d="M98 77 90 96 94 92Z" fill="#fff4e7" />
                <path d="M100 144 104 148 100 152 96 148Z" fill="#fffbea" />
            </g>
            {[[20,58],[100,30],[180,58]].map(([x,y]) => <g key={x}>
                <circle cx={x} cy={y} r="8" fill="url(#ruby)" />
                <circle cx={x-2} cy={y-3} r="1.8" fill="#ffe3c9" stroke="none" />
            </g>)}
        </g>
        <path data-outline="" d={body + band} fill="none" stroke="#ffe6a1" />
        <g clipPath="url(#crown-face)" stroke="none">
            <path data-polish="" d="M0 18H48L-4 168H-52Z" fill="url(#polish)" />
        </g>
        <path data-flash="" d={star} transform="translate(96 86)" fill="white" stroke="none" />
    </svg>;
}

function Ornaments({ badge }: { badge: NonNullable<FortuneResult['badgeId']> }) {
    const theme = badge.slice('legend-'.length);
    const glints = ['#fff0c8', '#f9d994', '#ffefb2'];
    const tones = theme === 'nature' ? ['#ffcccf', '#d9eda3', '#ffb072', '#e2faff']
        : theme === 'love' ? ['#ffd5db', '#ffa0b5'] : glints;
    return <g data-ornaments="">
        {theme === 'space' && <g transform="rotate(-28)" fill="#fff3f8">
            {Array.from({ length: 52 }, (_, i) => (
                <circle key={i} cx={Math.cos(i * .79) * (175 + i % 9 * 8)}
                    cy={Math.sin(i * .79) * (36 + i % 5 * 5)} r={.45 + i % 4 * .28} />
            ))}
        </g>}
        {twelve.map(i => {
            const angle = (i * 30 + 15) * Math.PI / 180;
            const radius = i % 2 ? 176 : 199;
            return <g key={i} transform={`translate(${Math.cos(angle) * radius} ${Math.sin(angle) * radius})`}>
                <path data-mote="" stroke={tones[i % tones.length]} strokeWidth=".8" fill={tones[i % tones.length]} d={motif(theme, i)} />
            </g>;
        })}
    </g>;
}

function BlackLightning() {
    return <svg className={styles.bolt} viewBox="-180 0 360 260" preserveAspectRatio="none">
        {['', 'translate(-156 21) scale(.72 .77)', 'translate(125 -36) scale(.52 .71)'].map((transform, i) =>
            <g key={i} transform={transform} data-bolt={i === 0 ? 'main' : 'side'}>
                <path d={bolts[i]} stroke="#a58ddb" strokeWidth="9" opacity=".26" />
                <path d={bolts[i]} fill="#100c17" stroke="#c1abe2" strokeWidth=".85" strokeLinejoin="bevel" />
            </g>)}
    </svg>;
}

type Props = {
    result: FortuneResult;
    message: FortuneMessage;
    sheet: RefObject<HTMLDivElement | null>;
    onFinish: () => void;
};

export default function SpecialReveal({ result, message, sheet, onFinish }: Props) {
    const stage = useRef<HTMLDivElement>(null);
    const { grade, badgeId } = result;
    const hidden = grade === 'HIDDEN';
    const supreme = grade === 'SUPREME';
    const symbol = symbolPath(result);

    useLayoutEffect(() => {
        if (!stage.current || !sheet.current) return;
        return playReveal(stage.current, sheet.current, grade, onFinish);
    }, [grade, onFinish, sheet]);

    return createPortal(<div ref={stage} className={styles.stage} data-reveal={grade} data-badge={badgeId} aria-hidden="true">
        <div data-backdrop="" className={styles.backdrop}>
            <div data-dust="" className={styles.dust} />
            <div data-rays="" className={styles.rays} />
            <svg className={styles.sky} viewBox="-200 -200 400 400">
                <defs><path id="star" d={star} /></defs>
                <g data-stars="" fill={hidden ? '#d8defe' : '#fffbe0'} opacity={hidden ? .28 : 1}>
                    {twelve.map(i => <g transform={'rotate(' + i * 30 + ')'} key={i}>
                        <use data-spark="" href="#star" y={-179 - (i * 71 % 165)} />
                        <circle data-speck="" cx="33" cy={-135 - (i * 47 % 220)} r="2.4" />
                    </g>)}
                </g>
                {hidden ? <g data-whole=""><Seal hidden /></g> : <Seal hidden={false} />}
                {supreme && <circle data-wave="" r="117" fill="url(#pulse)" />}
                {badgeId && <Ornaments badge={badgeId} />}
                {hidden && <BrokenSeal reveal />}
            </svg>
            <div data-core="" className={styles.core} />
            {hidden && <BlackLightning />}
            {badgeId && <div data-column="" className={styles.column} />}
            <div data-caption="" className={styles.caption}>
                <strong>{hidden ? 'ERROR' : supreme ? '최고 행운 · 100점' : '전설 · 100점'}</strong>
                {!hidden && message.title && <span>{message.title}</span>}
            </div>
        </div>
        {!hidden && <div data-prize="" className={styles.prize}>
            {supreme ? <Crown /> : symbol && <Image unoptimized loading="eager" src={symbol} alt="" width={330} height={330} />}
            {!supreme && <i data-glint="" />}
        </div>}
    </div>, document.body);
}
