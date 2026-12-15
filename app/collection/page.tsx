import CollectionPage from '@/components/collection/CollectionPage';

export default async function Page({ searchParams }: {
    searchParams: Promise<{ from?: string | string[] }>;
}) {
    const { from } = await searchParams;
    const returnHref = from === 'temporary-result' ? '/result?temporary=1' : from === 'result' ? '/result' : '/';
    return <CollectionPage returnHref={returnHref} />;
}
