// 소비자(ESM, node16 해석) 관점에서 배포된 타입이 올바른지 검사한다. (dist 빌드 필요)
import fpEx from 'lodash-fp-ex';

declare const u: { p?: { n?: string | null }; age: number };

export const names: Promise<string[]> = fpEx.mapAsync(async (id: number) => `u${id}`, [1, 2]);
export const found: Promise<number | undefined> = fpEx.findAsync(async (v: number) => v > 1, [1, 2]);
export const idx: Promise<number> = fpEx.findIndexAsync(async (v: number) => v > 1, [1, 2]);
export const run: (a: number, b: number) => Promise<string> = fpEx.pipeAsync(
  (a: number, b: number) => a + b,
  async (n: number) => String(n),
);

// getOr: 3인자 / 부분 적용 / 점 경로
export const g1: string = fpEx.getOr('d', 'p.n', u);
export const g2: string = fpEx.getOr('d')('p.n')(u);
export const g3: string = fpEx.getOr('d', 'p.n')(u);
export const g4: number = fpEx.getOr(0, 'age', u);
