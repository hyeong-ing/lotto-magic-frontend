import type { Metadata } from 'next';

import ResultErrorPage from '@/components/result-error/ResultErrorPage';

export const metadata: Metadata = {
    title: '결과를 불러올 수 없어요',
    description: '결과를 불러오지 못했어요. 메인 화면에서 다시 시도해 주세요.',
};

export default function Page() {
    return <ResultErrorPage />;
}
