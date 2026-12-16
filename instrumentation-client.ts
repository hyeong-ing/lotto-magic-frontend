import { config } from 'zod/v4/core';

// 스키마 생성 전 브라우저에서만 동적 함수 생성을 끈다. CSP의 eval 예외는 필요 없다.
config({ jitless: true });
