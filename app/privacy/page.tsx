import { privacySections } from '@/components/home/privacySections';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import PageLink from '@/components/common/PageLink';
import styles from './page.module.css';

export const metadata: Metadata = {
    title: '개인정보 처리방침',
    description: 'LottoMagic의 이용 통계와 브라우저 저장소, 행운 도감 삭제 방법을 안내해요.',
};

export default function PrivacyPage() {
    if (!process.env.LOTTO_PRIVACY_REVIEW) notFound();

    return (
        <main className={`${styles.policy} route-surface`}>
            <PageLink href="/">‹ 처음으로</PageLink>
            <h1>개인정보 처리방침</h1>
            <p className={styles.review}>공개 전 검토본 · 운영 통계 활성화 보류</p>
            {privacySections.map((section, index) => <section key={index}>{section}</section>)}
            <PageLink href="/">‹ 처음으로</PageLink>
        </main>
    );
}
