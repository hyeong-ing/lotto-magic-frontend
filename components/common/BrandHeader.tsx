import Image from 'next/image';
import PageLink from './PageLink';
import styles from './BrandHeader.module.css';

export default function BrandHeader() {
    return (
        <header className={styles.brand}>
            <PageLink href="/" aria-label="로또 번호 생성 마법진을 만들어주는 사이트 홈">
                <h1><Image src="/figma/title.svg" alt="로또 번호 생성 마법진" width={203} height={27} priority /></h1>
                <div className={styles.subtitle}>
                    <Image src="/figma/subtitle.svg" alt="을 만들어주는 사이트" width={105} height={14} />
                </div>
            </PageLink>
        </header>
    );
}
