import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

import { verifyFonts } from './scripts/fonts.cjs';

function getPublicHome() {
    // next build는 로컬과 Preview에서도 production 모드로 동작한다.
    if (process.env.VERCEL_ENV !== 'production' || process.env.NODE_ENV !== 'production') return '';

    const value = process.env.NEXT_PUBLIC_SITE_URL;
    if (!value || !URL.canParse(value)) throw new Error('운영 NEXT_PUBLIC_SITE_URL을 확인해 주세요.');
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.href !== url.origin + '/' ||
        !url.hostname.includes('.') || url.hostname.endsWith('.localhost') ||
        url.hostname.endsWith('.local') || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
        (url.hostname.endsWith('.vercel.app') && url.hostname !== process.env.VERCEL_PROJECT_PRODUCTION_URL)) {
        throw new Error('NEXT_PUBLIC_SITE_URL에는 운영 HTTPS 도메인만 지정해 주세요.');
    }
    return url.href;
}

const publicHome = getPublicHome();

// 정적 HTML의 Next 부트스트랩과 동적 애니메이션 스타일은 유지한다.
const development = process.env.NODE_ENV === 'development';
function pageHeaders(legacy = false) {
    const api = process.env.NEXT_PUBLIC_API_BASE_URL;
    const legacyOrigin = legacy && api && URL.canParse(api) && /^https?:/.test(api) ? new URL(api).origin : '';
    const policy = [
        "default-src 'self'",
        "base-uri 'none'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "frame-src 'none'",
        "form-action 'self'",
        "script-src 'self' 'unsafe-inline'" + (development ? " 'unsafe-eval'" : ''),
        "script-src-attr 'none'",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self' data: blob:",
        "connect-src 'self'" + (legacyOrigin ? ' ' + legacyOrigin : ''),
    ];
    return [
        { key: 'Content-Security-Policy', value: policy.join('; ') },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
    ];
}

const nextConfig: NextConfig = {
    poweredByHeader: false,
    env: {
        LOTTO_PUBLIC_HOME: publicHome,
        // 미확정 처리방침은 로컬 개발 및 명시적으로 지정한 로컬 검증 빌드에서만 연다.
        LOTTO_PRIVACY_REVIEW: !process.env.VERCEL && !process.env.VERCEL_ENV &&
            (development || process.env.PRIVACY_REVIEW === '1') ? '1' : '',
    },
    async headers() {
        return [
            {
                // 공식 TTF 원본은 그대로 두고 전송할 때만 Brotli 압축을 적용한다.
                source: '/fonts/:name.ttf.br',
                headers: [
                    { key: 'Content-Type', value: 'font/ttf' },
                    { key: 'Content-Encoding', value: 'br' },
                    { key: 'Cache-Control', value: 'public, max-age=86400, no-transform' },
                ],
            },
            {
                source: '/:path*',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'same-origin' },
                ],
            },
            { source: '/((?!api/|_next/|legacy$|.*\\..*).*)', headers: pageHeaders() },
            { source: '/legacy', headers: pageHeaders(true) },
            { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
            {
                source: publicHome ? '/api/:path*' : '/:path*',
                headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
            },
        ];
    },
};

export default function config(phase: string) {
    if (phase === PHASE_PRODUCTION_BUILD) verifyFonts();
    return nextConfig;
}
