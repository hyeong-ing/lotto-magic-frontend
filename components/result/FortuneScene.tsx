import type { CSSProperties, Ref } from 'react';

import type { FortuneResult } from '@/lib/api/fortuneApi';
import { artPath, ballCenters } from './resultArt';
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

const lightning = [
    { name: 'echo', x: 143, y: 47, w: 121.54, h: 194.43 },
    { name: 'upper', x: 230.3, y: 42.4, w: 98.8, h: 81.37 },
    { name: 'middle', x: 192.53, y: 107.67, w: 114.09, h: 64.97 },
    { name: 'main', x: 111.4, y: 31.2, w: 143.33, h: 246.32 },
    { name: 'splinter', x: 139.6, y: 132.3, w: 36.13, h: 47.22 },
];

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
const glintCounts = { BASIC: 2, COMMON: 3, ADVANCED: 4, RARE: 5, HEROIC: 6, SUPREME: 7, LEGENDARY: 8, HIDDEN: 2 };

export default function FortuneScene({ result, sceneRef }: { result: FortuneResult; sceneRef: Ref<SVGSVGElement> }) {
    const artwork = result.grade.toLowerCase();
    const dust = dustBounds[artwork];

    return (
        <svg ref={sceneRef} className={styles.scene} viewBox="0 0 354 337" role="img"
             aria-label={'생성된 로또 번호 ' + result.numbers.join(', ')} xmlns="http://www.w3.org/2000/svg">
            <FortuneCircle grade={result.grade} />
            {dust && <image className={styles.dust} href={artPath(artwork + '-dust')}
                            x={dust[0]} y={dust[1]} width={dust[2]} height={dust[3]} />}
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
            {result.grade === 'HIDDEN' && <g data-lightning="">
                {lightning.map(part => <image key={part.name} href={artPath('strike-' + part.name)}
                    x={part.x} y={part.y} width={part.w} height={part.h} />)}
            </g>}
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
