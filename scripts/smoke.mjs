// 빌드 결과물(dist)을 "패키지 이름"으로 실제 Node 에서 import 해 검증한다.
// - Node 네이티브 ESM / CommonJS 양쪽에서 로드되는지 (lodash/fp 디렉터리 import 회귀 방지)
// - 모든 export 가 함수인지, 대표 함수가 동작하는지, mixin 이 되는지
import { execFileSync } from 'node:child_process';

const check = `
  const names = Object.keys(fpEx);
  if (names.length < 40) throw new Error('export 수가 너무 적음: ' + names.length);
  const notFn = names.filter((n) => typeof fpEx[n] !== 'function');
  if (notFn.length) throw new Error('함수가 아닌 export: ' + notFn);

  const assert = (cond, msg) => { if (!cond) throw new Error('assert 실패: ' + msg); };
  (async () => {
    assert((await fpEx.mapAsync(async (v) => v * 2, [1, 2])).join() === '2,4', 'mapAsync');
    assert((await fpEx.pipeAsync((a, b) => a + b, async (n) => n * 2)(1, 2)) === 6, 'pipeAsync');
    assert((await fpEx.findAsync(async (v) => v > 1, [1, 2, 3])) === 2, 'findAsync');
    assert(fpEx.getOr('d', 'a.b', { a: { b: null } }) === 'd', 'getOr');
    assert(fpEx.toCamelcase({ a_b: 1 }).aB === 1, 'toCamelcase');
    assert(fpEx.removeLast('abc') === 'ab', 'removeLast');
    console.log('ok', names.length, 'exports');
  })().catch((e) => { console.error(e); process.exit(1); });
`;

const cases = [
  {
    name: 'ESM (node --input-type=module)',
    args: ['--input-type=module', '-e', `import fpEx from 'lodash-fp-ex';\n${check}`],
  },
  {
    name: 'ESM + lodash/fp.js mixin',
    args: [
      '--input-type=module',
      '-e',
      `import fpEx from 'lodash-fp-ex';
       import fp from 'lodash/fp.js';
       fp.mixin(fpEx);
       if (typeof fp.pipeAsync !== 'function') throw new Error('mixin 실패');
       console.log('ok mixin');`,
    ],
  },
  {
    name: 'CJS (node -e require)',
    args: ['-e', `const fpEx = require('lodash-fp-ex');\n${check}`],
  },
];

let failed = false;
for (const { name, args } of cases) {
  try {
    const out = execFileSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    console.log(`✔ ${name}: ${out.trim()}`);
  } catch (e) {
    failed = true;
    console.error(`✘ ${name}\n${e.stderr || e.message}`);
  }
}
process.exit(failed ? 1 : 0);
