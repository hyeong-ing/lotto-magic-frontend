import { gsap } from 'gsap';
import { loadBasic } from '@tsparticles/basic';
import { tsParticles, type Container } from '@tsparticles/engine';
import type { Grade } from './resultArt';

const particlesReady = loadBasic(tsParticles);

async function dust(element: HTMLElement, grade: Grade) {
    await particlesReady;
    if (!element.isConnected) return;
    const gold = grade === 'LEGENDARY';
    const colors = gold ? ['#fff4bb', '#ffd459'] : grade === 'HIDDEN' ? ['#959aff', '#dbb6ff'] : ['#ff6495', '#ffe3bb'];
    return tsParticles.load({
        element,
        options: {
            fullScreen: { enable: false }, detectRetina: false, fpsLimit: 40,
            particles: {
                number: { value: window.innerWidth <= 600 ? 48 : 100 },
                paint: { color: { value: colors } },
                size: { value: { min: .7, max: 2.3 } },
                opacity: { value: { min: .4, max: .95 } },
                move: { enable: true, direction: gold ? 'bottom' : 'inside', speed: gold ? 3 : 7,
                    center: { x: 50, y: 45 }, straight: true },
            },
        },
    });
}

type Timeline = gsap.core.Timeline;
const center = { svgOrigin: '0 0' };

function awaken(t: Timeline) {
    t.fromTo('[data-stars]', { scale: 2.2, ...center }, { scale: .01, rotation: 45, duration: .54, ease: 'power2.in' }, 0)
        .from('[data-core]', { scale: 0, duration: .5 }, 0)
        .from('[data-seal]', { ...center, scale: .04, duration: .63, ease: 'back.out(1.6)' }, .45)
        .from('[data-line]', { strokeDasharray: '1 1', strokeDashoffset: 1, duration: .42, stagger: .06 }, .48)
        .to('[data-rim]', { ...center, rotation: 135, duration: 1.9, ease: 'power2.out' }, .48)
        .to('[data-wheel]', { ...center, rotation: -195, duration: 1.95 }, .5)
        .from('[data-rays]', { opacity: 0, duration: .45 }, .63)
        .to('[data-core]', { scale: .52, duration: .55 }, .94)
        .from('[data-prize]', { scale: .55, opacity: 0, duration: .62 }, 1.12)
        .fromTo('[data-stars]', { scale: .23 }, { scale: 1.15, rotation: 96, duration: .83, immediateRender: false }, 1.78)
        .to('[data-seal]', { ...center, smoothOrigin: false, scale: 1.08, opacity: .64, duration: .28 }, 1.79);
    t.fromTo('[data-outline]', { opacity: 0 }, { opacity: 1, duration: .22, repeat: 1, yoyo: true }, 1.56)
        .fromTo('[data-crown]', { filter: 'brightness(.14)' }, { filter: 'brightness(1)', duration: .32 }, 1.78)
        .fromTo('[data-flash]', { opacity: 0 }, { opacity: 1, duration: .16, repeat: 1, yoyo: true }, 2.04)
        .fromTo('[data-polish]', { x: -55 }, { x: 245, duration: 1.02, ease: 'sine.inOut' }, 2.32);
    illuminate(t, 1.78, 1.94);
}

function summon(t: Timeline) {
    t.from('[data-stars]', { y: -340, duration: 1.65, ease: 'power1.out' }, 0)
        .from('[data-core]', { opacity: 0, scale: .35, duration: 1.1 }, 0)
        .from('[data-seal]', { ...center, scale: .45, opacity: 0, duration: .86 }, .49)
        .fromTo('[data-line]', { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .62, stagger: .105 }, .5)
        .from('[data-shard]', { opacity: 0, y: 38, duration: .25, stagger: .035 }, .73)
        .from('[data-wheel]', { ...center, scale: .4, rotation: -90, opacity: 0, duration: .85 }, .86)
        .to('[data-rim]', { ...center, rotation: -52, duration: 2.38, ease: 'sine.inOut' }, .6)
        .to('[data-wheel]', { rotation: 45, duration: 1.4 }, 1.71)
        .from('[data-rays]', { opacity: 0, duration: .9 }, 1.1)
        .from('[data-column]', { scaleY: 0, scaleX: .2, opacity: 0, duration: .48 }, 1.28)
        .from('[data-prize]', { yPercent: 61, scale: .66, opacity: 0, duration: .7, ease: 'power2.out' }, 1.38)
        .to('[data-prize]', { yPercent: -3, duration: .45, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.08)
        .to('[data-column]', { scaleX: 1.55, opacity: 0, duration: .64 }, 1.94)
        .from('[data-ornaments]', { ...center, scale: .48, rotation: -86, opacity: 0, duration: 1.48 }, 1.53)
        .from('[data-mote]', { y: 52, duration: .59, stagger: .037 }, 1.76)
        .to('[data-stars]', { ...center, scale: 1.5, rotation: 34, duration: 1.12 }, 1.93);
    t.fromTo('[data-prize]', { filter: 'brightness(0.12) drop-shadow(0 0 9px #ffda79)' },
            { filter: 'brightness(1.22) drop-shadow(0 0 16px #ffda79)', duration: .23 }, 1.98)
        .to('[data-prize]', { filter: 'brightness(1) drop-shadow(0 0 8px #ffda79)', duration: .23 }, 2.21)
        .fromTo('[data-glint]', { rotation: -90, opacity: 0 }, { rotation: 235, opacity: 1, duration: .67 }, 1.98)
        .to('[data-glint]', { opacity: 0, duration: .14 }, 2.65);
    illuminate(t, 1.98, 2.54);
}

function illuminate(t: Timeline, light: number, caption: number) {
    t.set('[data-wave]', { visibility: 'hidden' })
        .set('[data-wave]', { visibility: 'visible' }, light)
        .fromTo('[data-wave]', { ...center, scale: .47, opacity: 1 }, { scale: 3.5, opacity: 0, duration: .54 }, light)
        .from('[data-caption]', { y: 18, opacity: 0, duration: .21 }, caption);
}

function collapse(t: Timeline) {
    t.set('[data-wave]', { opacity: 0 })
        .from('[data-seal]', { ...center, scale: .36, opacity: 0, duration: .57 }, 0)
        .from('[data-line]', { strokeDasharray: '1 1', strokeDashoffset: 1, duration: .42, stagger: .06 }, 0)
        .to('[data-core]', { scale: .15, opacity: 0, duration: .9 }, .13)
        .to('[data-rim]', { ...center, rotation: 30, duration: .6, ease: 'none' }, 0)
        .to('[data-rim]', { rotation: 23, x: 6, duration: .15, yoyo: true, repeat: 2 }, .6)
        .to('[data-backdrop]', { '--light': '#ce94ff', '--night': '#07050b', '--aura': '#492175', duration: .55 }, .64)
        .to('[data-wheel]', { ...center, rotation: -63, skewX: 13, x: -8, duration: .38, ease: 'steps(5)' }, .73)
        .fromTo('[data-crack]', { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: .53, duration: .36, stagger: .045 }, .82)
        .fromTo('[data-spirals]', { ...center, scale: 1.6, opacity: 0 },
            { rotation: 187, scale: .3, strokeDashoffset: -1, opacity: .95, duration: 1.15, ease: 'power1.in' }, 1.08)
        .from('[data-well]', { ...center, scale: .01, opacity: 0, duration: .9, ease: 'power2.out' }, 1.17)
        .fromTo('[data-disk]', { ...center, scaleX: .2, skewX: 27 }, { scaleX: 1.23, skewX: -10, strokeDashoffset: -430, duration: 1.03 }, 1.21)
        .to('[data-stars]', { ...center, rotation: 310, scale: .01, duration: 1.19, ease: 'power2.in' }, 1.06)
        .to('[data-wheel]', { scaleY: .12, scaleX: .48, rotation: -310, duration: .83 }, 1.23)
        .to('[data-rim]', { rotation: 218, scaleY: .67, skewX: 19, duration: .99, ease: 'power2.in' }, 1.23)
        .to('[data-shard]', { y: 141, x: 29, duration: .27, stagger: .018, ease: 'power2.in' }, 1.85)
        .to('[data-crack]', { strokeDashoffset: 0, duration: .25 }, 1.99)
        .to('[data-disk]', { x: 12, duration: .06, repeat: 2, yoyo: true }, 2.05)
        .to('[data-seal],[data-well],[data-spirals]', { scale: 0, duration: .21, ease: 'power3.in' }, 2.2)
        .to('[data-fracture],[data-dust],[data-rays]', { opacity: 0, duration: .12 }, 2.29)
        .to('[data-backdrop]', { '--aura': '#07050b', duration: .18 }, 2.23)
        .set('[data-rim],[data-wheel],[data-shard]', { clearProps: 'transform' }, 2.54)
        .fromTo('[data-seal]', { rotation: -40 }, { scale: 1, rotation: 0, opacity: .52, duration: .47, immediateRender: false }, 2.59)
        .to('[data-fracture]', { opacity: .43, duration: .32 }, 2.64)
        .from('[data-caption]', { opacity: 0, x: -5, duration: .19, ease: 'steps(4)' }, 2.69);
}

export function playReveal(stage: HTMLElement, sheet: HTMLElement, grade: Grade, finish: () => void) {
    let disposed = false;
    let particles: Container | undefined;
    const ctx = gsap.context(() => {}, stage);
    const image = stage.querySelector('img');
    const symbol = sheet.querySelector<HTMLImageElement>('[data-symbol]');
    // 이미지 응답이 지연돼도 결과와 키보드 조작을 막지 않는다.
    const timeout = window.setTimeout(finish, 1200);

    async function start() {
        await image?.decode();
        if (disposed) return;
        window.clearTimeout(timeout);
        void dust(stage.querySelector('[data-dust]')!, grade).then(instance => {
            if (disposed) instance?.destroy();
            else particles = instance;
        }).catch(() => { /* SVG 연출은 캔버스 없이도 유지한다. */ });
        ctx.add(() => {
            stage.dataset.running = '';
            const t = gsap.timeline({ onComplete: finish });
            t.from('[data-backdrop]', { opacity: 0, duration: .29 }, 0);
            if (grade === 'SUPREME') awaken(t);
            else if (grade === 'LEGENDARY') summon(t);
            else collapse(t);

            const end = grade === 'HIDDEN' ? 3.5 : grade === 'SUPREME' ? 6 : 6.5;
            const fade = grade === 'SUPREME' ? .6 : .46;
            t.to(sheet, { opacity: 1, duration: fade * .74 }, end - fade)
                .to('[data-backdrop]', { opacity: 0, duration: fade, ease: 'sine.inOut' }, end - fade)
                .from(sheet.querySelectorAll('[data-ball]'), {
                    y: grade === 'LEGENDARY' ? -36 : 32, opacity: 0, duration: .31, stagger: .03, ease: 'back.out(1.5)',
                }, end - .46);
            if (symbol) {
                if (grade === 'LEGENDARY') t.to('[data-prize]', { yPercent: -4, duration: 1.5, repeat: 1, yoyo: true, ease: 'sine.inOut' }, end - fade - 3);
                t.to('[data-prize]', {
                    x: () => symbol.getBoundingClientRect().left + symbol.width / 2 - stage.clientWidth / 2,
                    y: () => symbol.getBoundingClientRect().top + symbol.height / 2 - stage.clientHeight * .45,
                    scale: () => symbol.width / stage.querySelector<HTMLElement>('[data-prize]')!.offsetWidth,
                    filter: 'brightness(1) drop-shadow(0 0 0px transparent)', duration: fade, ease: 'power2.inOut',
                }, end - fade);
            } else {
                t.from(sheet.querySelector('[data-lightning]'), { opacity: 0, duration: .24 }, end - .3);
            }
        });
    }

    void start().catch(finish);
    return () => {
        disposed = true;
        window.clearTimeout(timeout);
        ctx.revert();
        particles?.destroy();
    };
}
