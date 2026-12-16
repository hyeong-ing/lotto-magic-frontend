import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
    const home = process.env.LOTTO_PUBLIC_HOME;
    return home ? [{ url: home }] : [];
}
