const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { brotliCompressSync, brotliDecompressSync, constants } = require('node:zlib');

const fonts = [
    ['YoonChildfundkoreaManSeh', '886807cf83258052f734ab5f42614b21e99987b465d10ad0d7fc7b958d88735f'],
    ['Ownglyph_ParkDaHyun', 'fbcc7e2e16abd0c9192aff6561871ab95c369bc58284879e813055bde7c5568f'],
];

function checkHash(original, hash, name) {
    if (createHash('sha256').update(original).digest('hex') !== hash) {
        throw new Error(name + ': 공식 TTF 원본 SHA-256과 일치하지 않습니다.');
    }
}

function verifyFonts(root = process.cwd()) {
    for (const [name, hash] of fonts) {
        let original;
        try {
            original = brotliDecompressSync(readFileSync(resolve(root, 'public/fonts', name + '.ttf.br')));
        } catch {
            throw new Error(name + ': 배포용 글꼴이 없거나 손상됐습니다. public/fonts/NOTICE.txt의 공식 TTF 준비 명령을 실행하세요.');
        }
        checkHash(original, hash, name);
    }
}

module.exports = { verifyFonts };

if (require.main === module) {
    const sources = process.argv.slice(2);
    if (sources.length && sources.length !== fonts.length) {
        throw new Error('사용법: node scripts/fonts.cjs [만세 원본 TTF 경로 박다현 원본 TTF 경로]');
    }
    if (sources.length) {
        const originals = fonts.map(([name, hash], index) => {
            const original = readFileSync(sources[index]);
            checkHash(original, hash, name);
            return original;
        });
        for (const [index, [name]] of fonts.entries()) {
            writeFileSync(resolve('public/fonts', name + '.ttf.br'), brotliCompressSync(originals[index], {
                params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
            }));
        }
    }
    verifyFonts();
    console.log('공식 TTF 두 종의 무결성 확인 완료');
}
