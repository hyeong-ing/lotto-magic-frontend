import type { Metadata } from 'next';

import LegacyHomePage from '@/components/home/LegacyHomePage';

export const metadata: Metadata = {
    title: '이전 버전',
    description: '이전 버전의 로또 번호 생성 화면입니다.',
};

export default function Page() {
    return <LegacyHomePage />;
}
