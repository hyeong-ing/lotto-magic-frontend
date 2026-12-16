import type { Metadata, Viewport } from 'next';
import './globals.css';

import MswProvider from '@/components/providers/MswProvider';
import QueryProvider from '@/components/providers/QueryProvider';
import { PageStats } from '@/components/common/PageStats';
import { RouteCommit } from '@/components/common/PageLink';
import { MagicToaster } from '@/components/common/MagicToast';

const siteName = '로또 번호 생성 마법진';

export const metadata: Metadata = {
    title: { default: siteName, template: '%s | LottoMagic' },
    robots: { index: false },
    applicationName: siteName,
    authors: [{ name: 'OddCoding' }],
    creator: 'OddCoding',

    icons: {
        icon: '/favicon.ico',
        apple: '/apple-icon.png',
    },

    manifest: '/manifest.json',
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    themeColor: '#efefef',
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="ko">
        <body>
        <MswProvider>
            <QueryProvider>
                <RouteCommit />
                <PageStats />
                {children}
                <MagicToaster />
            </QueryProvider>
        </MswProvider>
        </body>
        </html>
    );
}

