import type { FortuneResult } from '@/lib/api/fortuneApi';

export type Grade = FortuneResult['grade'];
type Palette = {
    label: string;
    accent: string;
    light: string;
    intensity: number;
    ink: string;
    cornerWidth?: number;
};

export const palettes: Record<Grade, Palette> = {
    BASIC: { label: '초급', accent: '#ac9076', light: '#E8D9C6', intensity: 0.15, ink: '#67513e' },
    COMMON: { label: '일반', accent: '#999ea7', light: '#DCE4ED', intensity: 0.23, ink: '#535660', cornerWidth: 15 },
    ADVANCED: { label: '고급', accent: '#69a780', light: '#DCE9B5', intensity: 0.31, ink: '#315b41', cornerWidth: 25 },
    RARE: { label: '희귀', accent: '#528bcb', light: '#A6DCE4', intensity: 0.35, ink: '#345d8b', cornerWidth: 29 },
    HEROIC: { label: '영웅', accent: '#a06cd5', light: '#D8B1D9', intensity: 0.38, ink: '#69438b', cornerWidth: 32 },
    SUPREME: { label: '최고 행운', accent: '#ce4259', light: '#F2D4A1', intensity: 0.42, ink: '#a02f3b', cornerWidth: 42 },
    LEGENDARY: { label: '전설', accent: '#C6A66A', light: '#FFFAEF', intensity: 0.36, ink: '#735A36', cornerWidth: 54 },
    HIDDEN: { label: '히든', accent: '#9476bb', light: '#C1ABE2', intensity: 0.54, ink: '#e0caff' },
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

export const paper = '#fcfbfa';
export const night = '#1e1929';
// Both views cut the same face-on disc (radius 165). Only the result projects it onto the floor.
export const breach = 'M-54 190L-39 144 -20 135 -28 119 -9 108 -14 94 14 76 9 61 36 43 31 28 64 14 57 3 93-19 109-12 138-38 146-32 200-64V200H-54Z';
export const fissures = [
    'M-3-4L28 11 25 16 61 26 41 43 18 20 22 13Z',
    'M29 40L-12 44 -24 61 -58 56 -91 81 -59 60 -22 67 -9 51 36 47Z',
    'M59 16L42-20 57-36 49-71 69-103 45-72 51-38 33-21 48 21Z',
    'M37-21L12-38 7-55 8-36 37-14Z',
    'M-8 102L-42 94 -63 112 -95 110 -62 116 -40 100 -10 111Z',
];
export const fragments = [
    { cut: 'M-27 120L5 95 22 102 40 76 61 107 48 126 61 146 33 178 -35 175 -18 136Z', move: 'translate(4 14) rotate(7 18 134)' },
    { cut: 'M66 21L98-12 111-6 137-29 145-22 179-43 182 26 146 20 124 43 117 29 95 45Z', move: 'translate(12 2) rotate(-9 125 11)' },
    { cut: 'M70 108L85 79 103 87 112 62 147 70 158 86 106 152 98 131Z', move: 'translate(16 25) rotate(16 110 108)' },
];

// Local coordinates start at the cloud and taper to the impact point.
export const bolts = [
    'M-5 0L10 39 3 36 17 66 5 91 10 89 -9 131 0 127 -17 156 -11 153 -26 192 -14 187 -19 209 2 260 -17 208 -10 183 -23 188 -6 149 -12 151 6 122 -3 125 16 84 10 86 22 66 10 43 17 46 2 0Z M-5 127L-31 142 -30 151 -45 169 -28 152 -28 144 1 129Z M15 67L31 80 29 87 45 104 31 86 33 79 19 65Z',
    'M-5 0L7 64 -2 60 6 84 41 115 30 119 63 151 62 174 88 201 78 202 98 260 82 205 92 204 66 172 67 149 39 121 51 118 12 80 9 69 14 72 2 0Z M7 81L-19 93 -21 118 -36 126 -19 120 -16 95 13 83Z M63 153L88 161 95 177 90 159 63 149Z',
    'M-4 0L-29 46 -21 44 -54 102 -39 95 -47 131 -78 168 -75 180 -106 210 -94 205 -119 260 -89 201 -101 205 -72 181 -74 168 -42 134 -32 87 -45 94 -11 37 -18 39 4 0Z M-46 131L-29 144 -28 138 -5 162 -30 133 -32 140 -44 126Z M-23 45L-44 55 -54 74 -42 57 -21 50Z',
    'M2 0L-21 48 -9 44 -18 85 7 113 -3 110 21 168 12 166 18 203 -4 260 21 204 16 171 26 173 4 116 14 120 -13 84 -2 38 -13 41 9 0Z M8 113L27 105 29 93 44 80 27 92 25 103 4 111Z M17 168L-9 192 -7 199 -22 226 -5 199 -6 193 19 172Z',
    'M-5 0L12 77 -3 98 6 96 -19 151 -5 177 -11 175 9 222 7 260 11 222 -6 180 0 183 -15 151 12 91 4 93 17 78 2 0Z M12 77L33 105 28 126 45 151 30 126 36 105 16 75Z',
    'M-2 0L-26 63 -18 59 -21 101 11 152 3 151 23 192 11 215 18 260 14 215 26 192 9 155 16 156 -16 100 -12 52 -18 55 5 0Z M-18 102L-37 136 -33 147 -43 176 -31 147 -34 136 -15 105Z',
];

const star = 'M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8Z';
const leaf = 'M-6 5Q-7-5 7-6Q7 5-4 6L3-2Z';
const petal = 'M-4 6C-10-2-2-10 1-6Q10-6 4 2Z';
const snow = 'M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5M-2-5L0-3 2-5M-2 5L0 3 2 5';
const sun = 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M0-5V-8M0 5V8M5 0H8M-5 0H-8M4 4L6 6M-4-4L-6-6M4-4L6-6M-4 4L-6 6';

export function motif(theme: string, index: number) {
    switch (theme) {
        case 'nature': return [petal, leaf, 'M0 7V3L-6 1-4 0-7-4-2-3 0-8 2-3 7-4 4 0 6 1 1 3Z', snow][index % 4];
        case 'love': return petal;
        case 'daily': return sun;
        case 'animal': return 'M-5 4Q0-5 5 4Q6 7 0 6Q-6 7-5 4M-7 0a1.4 2 0 1 0 2.8 0a1.4 2 0 1 0-2.8 0M4 0a1.4 2 0 1 0 2.8 0a1.4 2 0 1 0-2.8 0M-4-4a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0M1-4a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0';
        case 'luck': return 'M0 0C-9-1-8-8-3-7Q0-7 0-1C1-9 8-8 7-3Q7 0 1 0C9 1 8 8 3 7Q0 7 0 1C-1 9-8 8-7 3Q-7 0 0 0';
        default: return star;
    }
}
