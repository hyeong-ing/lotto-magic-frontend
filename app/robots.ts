import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    const home = process.env.LOTTO_PUBLIC_HOME;
    // 개인 화면도 검색 로봇이 noindex를 읽을 수 있도록 크롤링을 허용한다.
    return {
        rules: { userAgent: '*', allow: '/' },
        sitemap: home ? new URL('/sitemap.xml', home).href : undefined,
    };
}
