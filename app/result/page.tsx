import type { Metadata } from 'next';

import ResultPage from '@/components/result/ResultPage';

export const metadata: Metadata = {
    title: '오늘의 행운 결과',
    description: '생성된 로또 번호와 오늘의 행운 점수, 행운 메시지를 확인하세요.',
};

export default function Page() {
    return <ResultPage />;
}
