import type { FortuneResult } from '@/lib/api/fortuneApi';

export type Grade = FortuneResult['grade'];
type Palette = {
    label: string;
    accent: string;
    ink: string;
    cornerWidth?: number;
};

export const palettes: Record<Grade, Palette> = {
    BASIC: { label: '초급', accent: '#ac9076', ink: '#67513e' },
    COMMON: { label: '일반', accent: '#999ea7', ink: '#535660', cornerWidth: 15 },
    ADVANCED: { label: '고급', accent: '#69a780', ink: '#315b41', cornerWidth: 25 },
    RARE: { label: '희귀', accent: '#528bcb', ink: '#345d8b', cornerWidth: 29 },
    HEROIC: { label: '영웅', accent: '#a06cd5', ink: '#69438b', cornerWidth: 32 },
    SUPREME: { label: '최고 행운', accent: '#df4853', ink: '#a02f3b', cornerWidth: 42 },
    LEGENDARY: { label: '전설', accent: '#ddb747', ink: '#775815', cornerWidth: 54 },
    HIDDEN: { label: '히든', accent: '#37323f', ink: '#37323f', cornerWidth: 20 },
};

export function artPath(name: string) {
    return '/figma/result/' + name + '.svg';
}

export function symbolPath({ grade, badgeId }: FortuneResult) {
    if (grade === 'LEGENDARY' && badgeId) return '/fortune/badges/' + badgeId.slice('legend-'.length) + '.webp';
    if (grade === 'SUPREME') return artPath('crown');
}

export const ballCenters = [
    [177, 77.88], [115.05, 152.22], [238.95, 152.22],
    [53.1, 226.56], [177, 226.56], [300.9, 226.56],
];
