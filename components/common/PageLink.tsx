'use client';

import { useLayoutEffect, type ComponentProps } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

let notifyCommit: (() => void) | undefined;
let running: ViewTransition | undefined;

export function transitionToPage(navigate: () => void) {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        navigate();
        return;
    }
    if (running) {
        running.skipTransition();
        notifyCommit?.();
    }
    document.documentElement.dataset.changingPage = '';
    const transition = document.startViewTransition(() => new Promise<void>(resolve => {
        // A cold route may take longer. Keep the old page interactive while Next loads it.
        const timeout = window.setTimeout(done, 450);
        function done() {
            window.clearTimeout(timeout);
            if (notifyCommit === done) notifyCommit = undefined;
            resolve();
        }
        notifyCommit = done;
        navigate();
    }));
    running = transition;
    void transition.ready.catch(() => { /* interrupted by a newer navigation */ });
    void transition.finished.finally(() => {
        if (running !== transition) return;
        running = undefined;
        delete document.documentElement.dataset.changingPage;
    });
}

export function RouteCommit() {
    const path = usePathname();
    useLayoutEffect(() => { notifyCommit?.(); }, [path]);
    return null;
}

export default function PageLink({ href, replace, scroll, onNavigate, ...props }: ComponentProps<typeof Link>) {
    const router = useRouter();
    return <Link {...props} href={href} replace={replace} scroll={scroll} onNavigate={event => {
        if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) {
            onNavigate?.(event);
            return;
        }
        let canceled = false;
        onNavigate?.({ preventDefault() { canceled = true; } });
        event.preventDefault();
        if (!canceled) transitionToPage(() => {
            if (replace) router.replace(href, { scroll });
            else router.push(href, { scroll });
        });
    }} />;
}
