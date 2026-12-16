import type { Metadata } from 'next';

import LoadingPage from '@/components/loading/LoadingPage';

export const metadata: Metadata = {
    title: '마법진 준비 중',
    description: '선택한 요소로 나만의 로또 번호 마법진을 만들고 있어요.',
};

export default function Page() {
    return <LoadingPage />;
}
