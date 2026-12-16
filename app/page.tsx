import type { Metadata } from 'next';

import HomePage from '@/components/home/HomePage';

const home = process.env.LOTTO_PUBLIC_HOME;
const siteName = 'LottoMagic';
const title = '무료 로또 번호 생성기 – 행운의 마법진 · LottoMagic';
const description = '120개 요소 중 마음에 드는 3개를 골라 무료로 로또 번호를 만들어 보세요. 마법진에서 오늘의 행운 점수를 확인하고 행운 메시지와 전설 뱃지를 모아 보세요.';
const origin = home || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
const image = {
    url: new URL('/og-image.png', origin),
    width: 1200,
    height: 600,
    alt: '외계인이 마법진 위에 앉아 있는 나만의 로또 마법진',
};

export const metadata: Metadata = {
    title: { absolute: title },
    description,
    robots: { index: Boolean(home), follow: true },
    alternates: home ? { canonical: home } : undefined,
    openGraph: {
        type: 'website',
        locale: 'ko_KR',
        siteName,
        url: home || undefined,
        title,
        description,
        images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export default function Page() {
    const website = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteName,
        alternateName: '로또 번호 생성 마법진',
        url: home,
    };

    return (
        <>
            {home && (
                <script type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, '\\u003c') }} />
            )}
            <HomePage />
        </>
    );
}
