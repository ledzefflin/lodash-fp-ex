// 소비자(CommonJS, node16 해석) 관점
import fpEx = require('lodash-fp-ex');

declare const u: { p?: { n?: string | null } };

export const g1: string = fpEx.getOr('d', 'p.n', u);
export const ok: Promise<boolean> = fpEx.someAsync(async (v: number) => v > 1, [1, 2]);
