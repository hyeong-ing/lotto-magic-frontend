import Image from 'next/image';
import { createPortal } from 'react-dom';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { FortuneResult } from '@/lib/api/fortuneApi';
import type { FortuneMessage } from '@/lib/fortuneMessages';
import { symbolPath } from './resultArt';
import { playReveal } from './revealMotion';
import styles from './SpecialReveal.module.css';

const themes = {
    'legend-space': ['star', 'planet', 'star'],
    'legend-luck': ['clover', 'star'],
    'legend-animal': ['paw', 'leaf'],
    'legend-love': ['heart', 'petal'],
    'legend-daily': ['sun', 'star'],
    'legend-nature': ['petal', 'leaf', 'maple', 'snow'],
};
const twelve = Array.from({ length: 12 }, (_, i) => i);
const star = 'M0 -16 Q1 -1 10 0 Q1 1 0 16 Q-1 1 -10 0 Q-1 -1 0 -16';
const spiral = 'M-76 170 C-115 116 127 143 118 83 S-150 64 -141 4 S137 -18 126 -75 S-56 -111 -35 -179';

function Seal() {
    return <>
        <defs>
            <linearGradient id="foil" x2=".7" y2="1">
                <stop stopColor="currentColor" /><stop offset=".35" stopColor="#fffce8" />
                <stop offset=".6" stopColor="currentColor" /><stop offset=".87" stopColor="#fff6d4" />
                <stop offset="1" stopColor="currentColor" />
            </linearGradient>
            <g id="rune" strokeWidth="1.2">
                <path d="M-36 -135 Q0 -157 36 -135 L0 -99Z M-30 -134 Q0 -150 30 -134 L0 -108Z" />
                <path d="M0 -183 L8 -157 0 -145 -8 -157Z M-5 -152 L-19 -159 M5 -152 L19 -159" />
                <path d={star} transform="translate(0,-130) scale(.58)" fill="currentColor" />
                <circle cy="-158" r="2.8" fill="#fff9cb" />
            </g>
        </defs>
        <g data-seal="" fill="none" stroke="url(#foil)">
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
    const marks = themes[badge];
    return <g data-ornaments="" fill="currentColor">
        <defs>
            <path id="heart" d="M0 10C-24 -6 -6 -15 0 -6C6 -15 24 -6 0 10" fill="#ff91a7" />
            <path id="petal" d="M-9 8Q-12 -5 0 -10L3 -6L8 -9Q13 6 -9 8" fill="#ffc2c7" />
            <path id="leaf" d="M-9 9Q-14 -7 11 -10Q10 6 -7 9L4 -3Z" fill="#acf390" />
            <path id="maple" d="M0 -13 4 -4 9 -8 7 0 12 1 3 6 0 12 -1 6 -12 1 -7 0 -9 -8 -4 -4Z" fill="#ff824c" />
            <path id="snow" d="M0 -11V11M-10 -5 10 5M10 -5 -10 5M-4 -9 0 -6 4 -9M-4 9 0 6 4 9" stroke="#dbfcff" strokeWidth="2" fill="none" />
            <g id="paw"><ellipse cy="4" rx="7" ry="5" /><circle cx="-8" cy="-3" r="3" /><circle cy="-8" r="3" /><circle cx="8" cy="-3" r="3" /></g>
            <g id="clover" fill="#c4ffa1">{[0,90,180,270].map(a => <path key={a} transform={'rotate('+a+')'} d="M0 0Q-11 -11 0 -10Q11 -11 0 0" />)}</g>
            <g id="planet" transform="rotate(-30)"><circle r="7" /><ellipse rx="14" ry="3" fill="none" stroke="#f2e0ff" strokeWidth="2" /></g>
            <g id="sun"><circle r="6" /><circle r="10" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="2 3.24" /></g>
        </defs>
        {badge === 'legend-space' && <g transform="rotate(-25)" stroke="#efdbff" fill="none">
            <ellipse rx="234" ry="51" /><ellipse rx="250" ry="55" strokeDasharray="1 7" strokeWidth="3" />
        </g>}
        {badge === 'legend-love' && <path d={spiral} fill="none" stroke="#ff92b6" strokeWidth="4" />}
        {twelve.map(i => <g key={i} transform={'rotate(' + (i * 30 + 15) + ')'}>
            <use data-mote="" href={'#' + marks[i % marks.length]} y={i % 2 ? -167 : -192} />
        </g>)}
    </g>;
}

function Collapse() {
    return <>
        <g fill="none" stroke="#d5aaff" data-fracture="">
            {twelve.slice(0, 7).map(i => <g key={i} transform={'rotate(' + (i * 51 + 9) + ') scale(' + (i % 2 ? -1 : 1) + ' 1)'}>
                <path data-crack="" pathLength="1" d="M-12 -72 -30 -118 -19 -114 -35 -174 5 -214 -2 -231 32 -316 17 -306 42 -490 M-33 -172 -72 -197 -65 -206 -86 -237" />
            </g>)}
        </g>
        <g data-spirals="" fill="none" stroke="url(#foil)">
            {[0, 75, 171, 247].map(angle => <path key={angle} transform={'rotate(' + angle + ')'}
                d="M-260 -128C-90 -305 241 -70 78 60S-88 -54 0 -40" pathLength="1" strokeDasharray=".42 .02 .08 .48" strokeWidth="2" />)}
        </g>
        <g data-well="" transform="rotate(-18)">
            <circle r="71" fill="#030107" stroke="#f5dbff" strokeWidth="2" />
            <circle r="77" fill="none" stroke="#b66aff" strokeWidth="9" opacity=".55" />
            <g data-disk="" fill="none" stroke="url(#foil)">
                <path d="M-208 7Q-124 11 -99 -16C-57 -119 60 -119 99 -16Q118 9 208 7C154 28 -154 28 -208 7Z" strokeWidth="3" />
                <path d="M-235 6C-65 45 134 20 235 6Q145 50 0 32T-235 6" fill="#9a55f6" opacity=".7" />
                <ellipse cy="10" rx="182" ry="5" strokeWidth="3" /><ellipse cy="12" rx="205" ry="31" strokeDasharray="125 43 11 31" />
            </g>
        </g>
    </>;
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
                <g data-stars="" fill="#fffbe0">
                    {twelve.map(i => <g transform={'rotate(' + i * 30 + ')'} key={i}>
                        <use data-spark="" href="#star" y={-179 - (i * 71 % 165)} />
                        <circle data-speck="" cx="33" cy={-135 - (i * 47 % 220)} r="2.4" />
                    </g>)}
                </g>
                <Seal />
                <circle data-wave="" r="117" fill="none" stroke="#fff5c9" strokeWidth="2" />
                {badgeId && <Ornaments badge={badgeId} />}
                {hidden && <Collapse />}
            </svg>
            <div data-core="" className={styles.core} />
            {badgeId && <div data-column="" className={styles.column} />}
            <div data-caption="" className={styles.caption}>
                <strong>{hidden ? 'ERROR' : supreme ? '최고 행운 · 100점' : '전설 · 100점'}</strong>
                {message.title && <span>{message.title}</span>}
                {hidden && <small>{message.text}</small>}
            </div>
        </div>
        {!hidden && <div data-prize="" className={styles.prize}>
            {supreme ? <Crown /> : symbol && <Image unoptimized loading="eager" src={symbol} alt="" width={330} height={330} />}
            {!supreme && <i data-glint="" />}
        </div>}
    </div>, document.body);
}
