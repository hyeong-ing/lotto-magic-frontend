import type { Metadata } from 'next';

import CollectionPage from '@/components/collection/CollectionPage';

export const metadata: Metadata = {
    title: '행운 도감',
    description: '이 브라우저에서 모은 행운 메시지와 전설 뱃지를 확인하세요.',
};

export default async function Page({ searchParams }: {
    searchParams: Promise<{ from?: string | string[] }>;
}) {
    const { from } = await searchParams;
    const returnHref = from === 'temporary-result' ? '/result?temporary=1' : from === 'result' ? '/result' : '/';
    return <CollectionPage returnHref={returnHref} />;
}
