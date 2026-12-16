import type { CSSProperties, Ref } from 'react';

import type { FortuneResult } from '@/lib/api/fortuneApi';
import { artPath, ballCenters, palettes, motif, bolts, breach } from './resultArt';
import FortuneCircle from './FortuneCircle';
import styles from './FortuneResultView.module.css';

const ballColours = ['yellow', 'blue', 'red', 'gray', 'green'];
const dustBounds: Record<string, number[]> = {
    basic: [58.53, 29.26, 225.62, 54.99],
    common: [36.58, 15.58, 277.42, 146.20],
    advanced: [35.75, 15.22, 305.03, 256.77],
    heroic: [14.51, 14.51, 326.74, 283.55],
    supreme: [14.28, 14.28, 327.21, 284.03],
    rare: [14.76, 14.88, 326.27, 270.1],
    legendary: [9.2, 9.2, 332.52, 289.45],
};

const points = [[54, 91], [280, 54], [101, 44], [311, 136], [38, 157], [246, 94], [118, 200], [233, 201]];

// J2000 positions projected east-left; Cassiopeia rotated 20° to show the W.
const sky = [
    { name: 'cassiopeia', lines: 'M21 54L52 68 75 56 98 79 118 52',
        stars: [[21,54,2], [52,68,2.4], [75,56,3], [98,79,3.2], [118,52,3]] },
    { name: 'orion', lines: 'M257 25L295 30 286 64 281 68 275 71 257 25M275 71L267 110 308 103 286 64',
        stars: [[257,25,3.6], [295,30,2.9], [275,71,2.1], [281,68,2.3], [286,64,1.9], [267,110,2.6], [308,103,3.8]] },
];

function Constellations() {
    return sky.map(({ name, lines, stars }, i) => (
        <g key={name} data-sky={name} className={styles.constellation} opacity={i ? 0 : 1}>
            <path d={lines} fill="none" stroke="#8654ba" strokeWidth=".9" opacity=".54" />
            {stars.map(([x,y,r]) => <g key={x} transform={`translate(${x} ${y})`}>
                <circle r={r * 3.5} fill="url(#spark)" />
                <path d={motif('space', 0)} fill="#8150ba" opacity={.46 + r * .14} transform={`scale(${r / 4})`} />
                <circle fill="#fff3fc" r={r * .37} />
            </g>)}
        </g>
    ));
}

// Each group shares its side-strike time but varies the origin, angle and reach.
const storms = [
    { delay: 1, strikes: [[0, 179, 4, 1, .94], [1, 19, 29, .62, .58], [2, 324, 0, .45, .35]] },
    { delay: 6.4, strikes: [[3, 156, 0, .93, 1], [4, 86, 7, .56, .36], [5, 283, 38, .76, .71]] },
    { delay: 13, strikes: [[5, 199, 6, 1, .9], [2, 102, 12, .48, .48], [3, 315, 32, .72, .69]] },
];

function Storm() {
    return <g data-storm="" strokeLinejoin="round">
        {storms.map(({ delay, strikes }) => strikes.map(([index, x, y, width, height], i) => {
            const d = bolts[index];
            return <g key={x} transform={`translate(${x} ${y}) scale(${width} ${height})`}
                className={styles.strike} style={{ animationDelay: delay + (i ? .7 : 0) + 's' }}>
                <path d={d} fill="none" stroke="#c1abe2" strokeWidth="8" opacity=".26" filter="url(#fortune-halo)" />
                <path d={d} fill="#100c17" stroke="#c1abe2" strokeWidth=".85" />
            </g>;
        }))}
    </g>;
}

function Atmosphere({ grade, badgeId }: FortuneResult) {
    const { accent, light, intensity } = palettes[grade];
    const theme = badgeId?.slice(7) ?? '';
    const hidden = grade === 'HIDDEN';
    const gold = grade === 'LEGENDARY';
    const space = gold && theme === 'space';
    const ruby = grade === 'SUPREME';
    const hero = grade === 'HEROIC';
    const green = grade === 'ADVANCED';
    const tint = theme === 'love' ? '#dd8694' : gold || ruby ? '#d39a34' : accent;
    return <g aria-hidden="true">
        <defs>
            {space && <linearGradient id="starlight" x2=".4" y2="1">
                <stop stopColor="#e8cf91" /><stop offset=".42" stopColor="#fffdf5" />
                <stop offset=".6" stopColor="#e8cf91" /><stop offset="1" stopColor="#bc9450" />
            </linearGradient>}
            <radialGradient id="aura">
                <stop stopColor={light} stopOpacity={intensity * 1.8} />
                <stop offset=".54" stopColor={accent} stopOpacity={intensity * .63} />
                <stop offset="1" stopColor={accent} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="spark">
                <stop stopColor="#fffdf2" />
                <stop offset=".22" stopColor={green ? '#fbff9b' : light} stopOpacity=".8" />
                <stop offset="1" stopColor={green ? '#b9e746' : light} stopOpacity="0" />
            </radialGradient>
            {hidden && <>
                <radialGradient id="shadow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="186">
                    <stop offset=".54" stopColor="#414141" />
                    <stop offset="1" stopColor="white" />
                </radialGradient>
                <mask id="aura-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="354" height="337">
                    <rect width="354" height="337" fill="white" />
                    <path d={breach} transform="translate(177 256.06) scale(1 .32)" fill="url(#shadow)" />
                </mask>
            </>}
        </defs>
        <g mask={hidden ? 'url(#aura-cut)' : undefined} opacity={hidden ? .74 : .65}>
            <ellipse fill="url(#aura)" opacity={hidden ? .74 : 1} cx="177" cy={hidden ? 202 : 173} rx={gold ? 142 : 177} ry={gold ? 131 : 167} />
            <ellipse fill="url(#aura)" cx="177" cy="249" rx={gold ? 158 : 177} ry={gold ? 66 : 86} />
            {hidden && <ellipse className={styles.fog} fill="url(#aura)" cx="177" cy="218" rx="168" ry="125" opacity=".72" />}
        </g>
        {grade === 'RARE' && [0, 1].map(i => <g key={i} transform={i ? 'translate(354 48) scale(-1 1)' : undefined}>
            <path className={styles.wave} fill="url(#spark)" opacity=".78" d="M0 167Q77 83 177 136T354 98Q268 209 167 160T0 167" />
        </g>)}
        {hero && <Constellations />}
        {hidden && <Storm />}
        {(green || gold || grade === 'COMMON') && points.slice(0, gold ? 8 : 4).map(([x,y], i) =>
            <g key={x} transform={`translate(${x} ${y}) rotate(${i * 47})`}>
                <g className={styles.twinkle} style={{ animationDelay: -i * .7 + 's' }}>
                    <circle r="12" fill="url(#spark)" />
                    {space ? <g className={styles.spaceStar} style={{ animationDelay: -i * .81 + 's' }}>
                        <path fill="url(#starlight)" stroke="#ce9b42" strokeWidth=".85"
                            opacity={.76 + (i % 4) * .08} transform={`scale(${.79 + i % 3 * .13})`}
                            d="M-1-9Q0-11 1-9L3-3.6Q11-4 10-2L5 2Q8 11 5 8L0 5-5 8Q-7 9-5 2L-10-2Q-11-4-3-3.5Z" />
                    </g> : <path d={motif(green ? 'nature' : theme, green ? 1 : i)} fill={tint} stroke={tint}
                        strokeWidth=".85" opacity=".8" transform={gold ? undefined : 'scale(.78)'} />}
                    {gold && !space && <circle r="1.15" fill="#fffdf5" />}
                </g>
            </g>)}
        {Array.from({ length: hidden ? 0 : gold || ruby ? 24 : green ? 12 : hero ? 3 : 6 }, (_, i) =>
            <g key={i} transform={`translate(${24 + (i * 83) % 306} ${36 + (i * 47) % 225})`}>
                <g className={styles.grain} style={{ animationDelay: -i * .83 + 's', '--spread': (i % 2 ? 1 : -1) * (10 + i % 25) + 'px' } as CSSProperties}>
                    {green && <circle r="9" fill="url(#spark)" />}
                    <circle r={i % 3 * .45 + 1} fill={green ? '#faff90' : gold ? '#e8cf91' : ruby ? '#dfad4f' : accent} opacity=".85" />
                </g>
            </g>)}
    </g>;
}

// Each glint falls at a different time, behind the numbered balls.
const glints = [
    { x: 55, y: 193, drift: -14, delay: -.6 },
    { x: 288, y: 164, drift: 17, delay: -2.2 },
    { x: 126, y: 102, drift: -9, delay: -1.5 },
    { x: 223, y: 237, drift: 14, delay: -3.1 },
    { x: 89, y: 249, drift: -20, delay: -2.6 },
    { x: 245, y: 94, drift: 11, delay: -1 },
    { x: 175, y: 170, drift: 8, delay: -3.6 },
    { x: 318, y: 201, drift: 12, delay: -1.8 },
];
const glintCounts = { BASIC: 2, COMMON: 3, ADVANCED: 4, RARE: 5, HEROIC: 3, SUPREME: 7, LEGENDARY: 8, HIDDEN: 0 };

export default function FortuneScene({ result, sceneRef }: { result: FortuneResult; sceneRef: Ref<SVGSVGElement> }) {
    const artwork = result.grade.toLowerCase();
    const dust = dustBounds[artwork];

    return (
        <svg ref={sceneRef} className={styles.scene} viewBox="0 0 354 337" role="img"
             aria-label={'생성된 로또 번호 ' + result.numbers.join(', ')} xmlns="http://www.w3.org/2000/svg">
            <Atmosphere {...result} />
            <FortuneCircle grade={result.grade} />
            {dust && <g opacity={result.grade === 'HEROIC' ? .36 : 1}>
                <image className={styles.dust} href={artPath(artwork + '-dust')}
                       x={dust[0]} y={dust[1]} width={dust[2]} height={dust[3]} />
            </g>}
            <g className={styles.glints} display="none" aria-hidden="true">
                {glints.slice(0, glintCounts[result.grade]).map(({ x, y, drift, delay }) => (
                    <g key={x} transform={`translate(${x} ${y})`}>
                        <g className={styles.glint} style={{ '--drift': drift + 'px', animationDelay: delay + 's' } as CSSProperties}>
                            <path d={'M0 0 L' + (-drift * .23) + ' -23 L1 0Z'} opacity=".5" />
                            <path d="M0 -4 Q.6 -.8 3 0 Q.6 .8 0 4 Q-.6 .8 -3 0 Q-.6 -.8 0 -4Z" />
                        </g>
                    </g>
                ))}
            </g>
            {result.numbers.map((number, index) => {
                const [x, y] = ballCenters[index];
                const colour = ballColours[Math.floor((number - 1) / 10)];
                return (
                    <g key={number} data-ball="">
                        <g className={styles.ball} style={{ '--ball-index': index } as CSSProperties}>
                            <image href={artPath('ball-' + colour)} x={x - 41.69} y={y - 35.83} width="83.3741" height="83.3741" />
                            <image href={artPath('ball-shine')} x={x - 17.2} y={y - 23.5} width="12.38" height="5.54"
                                   transform={'rotate(-18 ' + (x - 11) + ' ' + (y - 20.73) + ')'} />
                            <text x={x} y={y + 1.4} fill="#29272d" textAnchor="middle" dominantBaseline="central" fontSize="27">{number}</text>
                        </g>
                    </g>
                );
            })}
        </svg>
    );
}
