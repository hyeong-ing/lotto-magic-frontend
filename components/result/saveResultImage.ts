import type { FortuneResult } from '@/lib/api/fortuneApi';
import type { FortuneMessage } from '@/lib/fortuneMessages';
import { artPath, ballCenters, night, paper, palettes, symbolPath } from './resultArt';

const handFont = 'YoonChoWooSan, "Apple SD Gothic Neo", sans-serif';
const scoreFont = 'OngleipParkDahyeon, "Apple SD Gothic Neo", sans-serif';

function publicSiteHost() {
    const defaultHost = 'lotto-magic-frontend.vercel.app';
    try {
        const site = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '');
        if (['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(site.hostname)) return defaultHost;
        return site.host || defaultHost;
    } catch {
        return defaultHost;
    }
}

async function loadImage(url: string) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
}

function asDataUrl(blob: Blob) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

// SVG-as-image cannot resolve relative references. Embed only our same-origin art before export.
async function paintScene(ctx: CanvasRenderingContext2D, copy: SVGSVGElement, result: FortuneResult, top: number) {
    copy.querySelector('[data-storm]')?.remove();
    copy.setAttribute('width', '354');
    copy.setAttribute('height', '337');
    copy.querySelectorAll('text').forEach(label => label.remove());
    const images = [...copy.querySelectorAll('image')];
    const sources = new Set(images.map(image => image.getAttribute('href')!));
    const embedded = new Map(await Promise.all([...sources].map(async path => {
        const response = await fetch(path);
        if (!response.ok) throw new Error('그림을 불러오지 못했어요.');
        return [path, await asDataUrl(await response.blob())] as const;
    })));
    for (const image of images) {
        image.setAttribute('href', embedded.get(image.getAttribute('href')!)!);
    }
    const data = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml;charset=utf-8' });
    const image = await loadImage(await asDataUrl(data));
    const scale = 310 / 354;
    ctx.save();
    ctx.translate(115, top);
    ctx.scale(scale, scale);
    ctx.drawImage(image, 0, 0, 354, 337);
    ctx.fillStyle = '#29272d';
    ctx.font = '27px ' + scoreFont;
    ctx.textBaseline = 'middle';
    result.numbers.forEach((number, index) => {
        const [x, y] = ballCenters[index];
        ctx.fillText(String(number), x, y + 1.4);
    });
    ctx.restore();
}

function wrappedLines(ctx: CanvasRenderingContext2D, text: string, max: number) {
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
        let current = '';
        for (const letter of paragraph) {
            if (current && ctx.measureText(current + letter).width > max) {
                const space = current.lastIndexOf(' ');
                if (space > current.length / 2) {
                    lines.push(current.slice(0, space));
                    current = current.slice(space + 1);
                } else {
                    lines.push(current);
                    current = '';
                }
            }
            current += letter;
        }
        lines.push(current.trim());
    }
    return lines;
}

export async function saveResultImage(scene: SVGSVGElement, result: FortuneResult, message: FortuneMessage) {
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('이미지를 만들 수 없어요.');

    const palette = palettes[result.grade];
    const dark = result.grade === 'HIDDEN';
    let fontSize = 18;
    ctx.font = fontSize + 'px ' + handFont;
    let lines = wrappedLines(ctx, message.text, 426);
    while (lines.length * fontSize * 1.28 > 120 && fontSize > 12) {
        ctx.font = --fontSize + 'px ' + handFont;
        lines = wrappedLines(ctx, message.text, 426);
    }
    const lineHeight = fontSize * 1.28;
    const boxHeight = 96 + lines.length * lineHeight + (message.title ? 23 : 0);
    const boxTop = 70;
    const extra = Math.max(0, Math.ceil(boxHeight - 226));
    canvas.height = (675 + extra) * 2;
    ctx.scale(2, 2);
    ctx.fillStyle = dark ? night : paper;
    ctx.fillRect(0, 0, 540, 675 + extra);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? palette.light : '#5558a2';
    ctx.font = '24px ' + handFont;
    ctx.fillText('LottoMagic', 270, 44);
    ctx.beginPath();
    ctx.roundRect(31, boxTop, 478, boxHeight, result.grade === 'HIDDEN' ? 11 : 18);
    ctx.fillStyle = dark ? '#292334' : result.grade === 'LEGENDARY' ? '#fffcf4' : palette.accent + '13';
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = palette.cornerWidth && palette.cornerWidth >= 32 ? 2.1 : 1.4;
    if (dark) ctx.setLineDash([132, 3, 83, 2]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (palette.cornerWidth) {
        const image = await loadImage(artPath(result.grade.toLowerCase() + '-corner'));
        for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            ctx.save();
            ctx.translate(sx === 1 ? 39 : 501, sy === 1 ? boxTop + 7 : boxTop + boxHeight - 7);
            ctx.scale(sx, sy);
            ctx.drawImage(image, 0, 0, palette.cornerWidth, 18);
            ctx.restore();
        }
    }
    const symbol = symbolPath(result);
    if (symbol) ctx.drawImage(await loadImage(symbol), 181, 111, 37, 37);
    ctx.font = '18px ' + scoreFont;
    ctx.fillStyle = palette.ink;
    ctx.fillText((result.grade === 'HIDDEN' ? '특별 기록 발견' : '오늘의 행운') + '  ·  ' + palette.label, 270, 96);
    ctx.font = '35px ' + scoreFont;
    ctx.fillText(result.grade === 'HIDDEN' ? 'ERROR' : result.score + '점', 270, 130);
    ctx.font = fontSize + 'px ' + handFont;
    ctx.fillStyle = dark ? '#faf5ff' : '#37323b';
    lines.forEach((line, i) => ctx.fillText(line, 270, 165 + i * lineHeight));
    if (message.title) {
        ctx.font = '15px ' + handFont;
        ctx.fillStyle = palette.ink;
        ctx.fillText(message.title, 270, boxTop + boxHeight - 16);
    }
    const sceneHeight = 310 * 337 / 354;
    const sceneTop = boxTop + boxHeight + (597 + extra - boxTop - boxHeight - sceneHeight) / 2;
    await paintScene(ctx, scene, result, sceneTop);
    ctx.font = '15px ' + handFont;
    ctx.fillStyle = dark ? palette.light : '#58576a';
    ctx.fillText(publicSiteHost(), 270, 619 + extra);
    ctx.font = '14px ' + handFont;
    ctx.fillText('행운 점수는 실제 로또 당첨 확률과 무관합니다.', 270, 648 + extra);

    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('이미지를 저장하지 못했어요.'));
    }, 'image/png'));
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'LottoMagic-' + result.date + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
