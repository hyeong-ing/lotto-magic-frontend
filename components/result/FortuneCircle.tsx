import { useEffect, useRef, type CSSProperties } from 'react';
import { breach, fissures, fragments, type Grade } from './resultArt';
import styles from './FortuneResultView.module.css';

// Each light follows the perspective of its own ring in the original SVG.
const lights = [
    { id: 'rim', radius: 160, phase: 0, width: 79 },
    { id: 'marks', radius: 134, phase: -.46, width: 45 },
    { id: 'seal', radius: 95, phase: -1.05, width: 73 },
    { id: 'inner', radius: 68, phase: -1.68, width: 52 },
];

export function BrokenSeal({ reveal = false }: { reveal?: boolean }) {
    const id = reveal ? 'impact' : 'floor';
    const href = reveal ? '#reveal-seal' : '#broken-seal';
    const spread = reveal ? 'url(#spread)' : undefined;
    return <g data-remnant="" visibility={reveal ? 'hidden' : undefined} fill="none">
        <defs>
            {reveal && <clipPath id="spread"><circle data-spread="" r="240" /></clipPath>}
            <mask id={id} maskUnits="userSpaceOnUse" x="-200" y="-200" width="400" height="400">
                <rect x="-200" y="-200" width="400" height="400" fill="white" />
                <g fill="black" clipPath={spread}>
                    <path d={breach} />
                    {fissures.map(d => <path key={d} d={d} />)}
                </g>
            </mask>
            {fragments.map(({ cut }, i) => <clipPath key={cut} id={id + i}><path d={cut} /></clipPath>)}
        </defs>
        <g mask={'url(#' + id + ')'}><use href={href} /></g>
        {fragments.map(({ cut, move }, i) => (
            <g key={cut} data-fragment="" transform={reveal ? 'translate(0 0) rotate(0 0 0)' : move}>
                <g clipPath={spread}>
                    <g clipPath={'url(#' + id + i + ')'}><use href={href} /></g>
                </g>
            </g>
        ))}
    </g>;
}

const flows = {
    BASIC:     { colors: ['#AC9076', '#C99571', '#D5A583', '#E6C0A1', '#F2DBC6'], fill: '#EDE3D6', duration: 6, glow: .60, lag: .84 },
    COMMON:    { colors: ['#89919F', '#AFBBCB', '#BAC8DB', '#D1DCE8', '#E5EAF3'], fill: '#E4E5E9', duration: 5.9, glow: .65, lag: .92 },
    ADVANCED:  { colors: ['#429B65', '#58B581', '#79C5A1', '#A4D5A2', '#D3DF88'], fill: '#DDEBE1', duration: 5.7, glow: .78, lag: 1 },
    RARE:      { colors: ['#528BCB', '#569FD8', '#65C5DB', '#91D5E5', '#BADCEB'], fill: '#E0EAF6', duration: 5.4, glow: .88, lag: 1.12 },
    HEROIC:    { colors: ['#A06CD5', '#AE7BE0', '#C67BC8', '#CBABE9', '#DDD0FA'], fill: '#EDE1F6', duration: 5.5, glow: .97, lag: 1.21 },
    SUPREME:   { colors: ['#B9234C', '#E13E65', '#F17D96', '#F69C85', '#F4D39B'], fill: '#F9DFDF', duration: 5.6, glow: 1, lag: 1 },
    LEGENDARY: { colors: ['#C6A66A', '#CEAC70', '#E8CF91', '#F6E5B8', '#FFFDF5'], fill: '#FFF5DA', duration: 5.8, glow: .78, lag: 1.32 },
    HIDDEN:    { colors: ['#785299', '#9767C1', '#B289E5', '#A98AE4', '#D3B9F5'], fill: '#30253f', duration: 6, glow: .84, lag: 1.42 },
};

export default function FortuneCircle({ grade }: { grade: Grade }) {
    const { colors, fill, duration, glow, lag } = flows[grade];
    const [base, warm, mid, bright, highlight] = colors;
    const hidden = grade === 'HIDDEN';
    const circle = useRef<SVGGElement>(null);

    useEffect(() => {
        const root = circle.current;
        if (!root) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let disposed = false;
        let animation: gsap.core.Tween | undefined;

        const gradients = root.querySelectorAll('radialGradient[data-orbit]');
        let revision = 0;
        async function updateMotion() {
            const current = ++revision;
            animation?.kill();
            if (motion.matches) return;
            const library = await import('gsap').catch(() => null);
            if (!library || disposed || current !== revision || motion.matches) return;
            const { gsap } = library;
            const cycle = { angle: 0 };
            animation = gsap.to(cycle, {
                angle: Math.PI * 2, duration, ease: 'none', repeat: -1,
                onUpdate() {
                    gradients.forEach((gradient, index) => {
                        const { radius, phase } = lights[index];
                        // Whole harmonics keep the hidden surge continuous at the loop boundary.
                        const surge = hidden ? .23 * Math.sin(3 * cycle.angle + phase) + .09 * Math.sin(5 * cycle.angle) : 0;
                        const angle = cycle.angle + phase * lag + surge;
                        const x = 177 + radius * Math.cos(angle);
                        const y = 61.36 + radius * .32 * Math.sin(angle);
                        gradient.setAttribute('gradientTransform', 'translate(' + x + ' ' + y + ') scale(1 .37)');
                    });
                },
            });
        }

        void updateMotion();
        motion.addEventListener('change', updateMotion);
        return () => {
            disposed = true;
            animation?.kill();
            motion.removeEventListener('change', updateMotion);
        };
    }, [duration, hidden, lag]);

    const seal = <g>
        <path fill={fill} opacity=".56" d="M177 118C267.586 118 341.02 93.698 341.02 63.72C341.02 33.742 267.586 9.44 177 9.44C86.4143 9.44 12.98 33.742 12.98 63.72C12.98 93.698 86.4143 118 177 118Z" />
        <ellipse className={styles.heart} cx="177" cy="61.36" rx="78" ry="26" fill="url(#fortune-heart)" opacity=".46" />
        <g id="fortune-lines">
            <g stroke="url(#fortune-rim)">
                <path strokeWidth="3.1" d="M337.48 61.36C337.48 90.0346 265.631 113.28 177 113.28C88.3693 113.28 16.52 90.0346 16.52 61.36C16.52 32.6854 88.3693 9.44 177 9.44C265.631 9.44 337.48 32.6854 337.48 61.36Z" />
                <path strokeWidth="1.1" d="M330.4 61.36C330.4 88.0795 261.72 109.74 177 109.74C92.2795 109.74 23.6 88.0795 23.6 61.36C23.6 34.6405 92.2795 12.98 177 12.98C261.72 12.98 330.4 34.6405 330.4 61.36Z" />
            </g>
            <g stroke="url(#fortune-marks)">
                <path strokeWidth="1.1" d="M312.7 61.36L317.42 58.764L322.14 61.36L317.42 63.956L312.7 61.36ZM271.572 92.2323L276.292 89.6363L281.012 92.2323L276.292 94.8283L271.572 92.2323ZM172.28 105.02L177 102.424L181.72 105.02L177 107.616L172.28 105.02ZM72.9881 92.2323L77.7081 89.6363L82.4281 92.2323L77.7081 94.8283L72.9881 92.2323ZM31.86 61.36L36.58 58.764L41.3 61.36L36.58 63.956L31.86 61.36ZM72.9881 30.4877L77.7081 27.8917L82.4281 30.4877L77.7081 33.0837L72.9881 30.4877ZM172.28 17.7L177 15.104L181.72 17.7L177 20.296L172.28 17.7ZM271.572 30.4877L276.292 27.8917L281.012 30.4877L276.292 33.0837L271.572 30.4877Z" />
                <path strokeWidth="1.1" d="M282.02 61.36H295M285.619 66.3632L293.796 66.7408M282.291 71.2484L290.221 71.9918M276.828 75.9448L284.345 77.0422M265.347 79.532L276.262 81.774M259.93 84.3582L266.173 86.0928M248.862 87.8982L254.266 89.8924M236.33 90.9072L240.791 93.1256M220.625 91.9338L226.017 95.7098M207.916 95.049L210.241 97.586M192.623 96.1228L193.803 98.7424M177 96.4768V99.12M162.049 94.6242L160.197 98.7306M146.084 95.049L143.759 97.586M131.417 93.3026L127.983 95.7098M117.67 90.9072L113.209 93.1256M108.23 86.7536L99.7336 89.8924M94.0696 84.3582L87.8274 86.0928M84.6768 80.3462L77.7266 81.774M77.172 75.9448L69.6554 77.0422M76.2398 70.8236L63.7908 71.9918M68.381 66.3632L60.2036 66.7408M67.26 61.36H59M68.381 56.3568L60.2036 55.9792M76.2398 51.8964L63.7908 50.7282M77.172 46.7752L69.6554 45.6778M84.6768 42.3738L77.7266 40.946M94.0696 38.3618L87.8274 36.6272M108.23 35.9664L99.7336 32.8276M117.67 31.8128L113.209 29.5944M131.417 29.4174L127.983 27.0102M146.084 27.671L143.759 25.134M162.049 28.0958L160.197 23.9894M177 26.2432V23.6M192.623 26.5972L193.803 23.9776M207.916 27.671L210.241 25.134M220.625 30.7862L226.017 27.0102M236.33 31.8128L240.791 29.5944M248.862 34.8218L254.266 32.8276M259.93 38.3618L266.173 36.6272M265.347 43.188L276.262 40.946M276.828 46.7752L284.345 45.6778M282.291 51.4716L290.221 50.7282M285.619 56.3568L293.796 55.9792" />
            </g>
            <g stroke="url(#fortune-seal)">
                <path strokeWidth="1.1" d="M305.62 61.36C305.62 83.8435 248.035 102.07 177 102.07C105.965 102.07 48.38 83.8435 48.38 61.36C48.38 38.8765 105.965 20.65 177 20.65C248.035 20.65 305.62 38.8765 305.62 61.36Z" />
                <path strokeWidth="1.1" d="M280.84 61.36C280.84 79.6075 234.349 94.4 177 94.4C119.651 94.4 73.16 79.6075 73.16 61.36C73.16 43.1125 119.651 28.32 177 28.32C234.349 28.32 280.84 43.1125 280.84 61.36Z" />
                <path strokeWidth="1.35" d="M177 21.358L285.324 81.42H68.676L177 21.358Z" />
                <path strokeWidth="1.35" d="M285.324 41.3L177 101.362L68.676 41.3H285.324Z" />
            </g>
            <g stroke="url(#fortune-inner)">
                <path strokeWidth="1.1" d="M236 61.36C236 71.5916 209.585 79.886 177 79.886C144.415 79.886 118 71.5916 118 61.36C118 51.1284 144.415 42.834 177 42.834C209.585 42.834 236 51.1284 236 61.36Z" />
                <path strokeWidth="1.35" d="M257.24 61.36C257.24 75.6973 221.315 87.32 177 87.32C132.685 87.32 96.76 75.6973 96.76 61.36C96.76 47.0227 132.685 35.4 177 35.4C221.315 35.4 257.24 47.0227 257.24 61.36Z" />
            </g>
            <path stroke={warm} strokeWidth="1.35" d="M158.12 61.36L177 54.28L195.88 61.36L177 68.44L158.12 61.36Z" />
        </g>
    </g>;

    return <g transform="translate(0 194.7)" fill="none" ref={circle}
        style={{ '--cycle': duration + 's', '--glow': glow } as CSSProperties}>
        <defs>
            {lights.map(({ id, width }) => (
                <radialGradient key={id} id={'fortune-' + id} data-orbit="" gradientUnits="userSpaceOnUse"
                    cx="0" cy="0" r={width} gradientTransform="translate(300 94) scale(1 .37)">
                    {(id === 'marks' || (grade === 'LEGENDARY' && id === 'rim')) && <stop stopColor={highlight} />}
                    <stop offset=".16" stopColor={bright} />
                    <stop offset=".44" stopColor={mid} />
                    <stop offset=".74" stopColor={warm} />
                    <stop offset="1" stopColor={base} />
                </radialGradient>
            ))}
            <radialGradient id="fortune-heart">
                <stop stopColor={bright} /><stop offset=".45" stopColor={mid} />
                <stop offset="1" stopColor={warm} stopOpacity="0" />
            </radialGradient>
            <filter id="fortune-halo" x="-20%" y="-30%" width="140%" height="160%">
                <feGaussianBlur stdDeviation="3.2" />
            </filter>
        </defs>
        <g className={styles.circle}>
            {hidden ? <>
                <defs>
                    <g id="broken-seal" transform="scale(1 3.125) translate(-177 -61.36)">{seal}</g>
                </defs>
                <g transform="translate(177 61.36) scale(1 .32)"><BrokenSeal /></g>
            </> : <>
                {seal}
                <use href="#fortune-lines" className={styles.halo} filter="url(#fortune-halo)" opacity=".55" />
            </>}
        </g>
    </g>;
}
