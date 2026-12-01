import { describe, expectTypeOf, it } from 'vite-plus/test';
import fp from '../lib/index';

type User = { p?: { n?: string | null; list?: { id: number }[] }; age: number };
declare const u: User;
declare const maybe: User | null | undefined;

describe('getOr 타입 추론', () => {
  it('3인자: 점 경로의 값 타입(null/undefined 제외) | 기본값 타입', () => {
    expectTypeOf(fp.getOr('d', 'p.n', u)).toEqualTypeOf<string>();
    expectTypeOf(fp.getOr(0, 'age', u)).toEqualTypeOf<number>();
    expectTypeOf(fp.getOr(0, 'p.n', u)).toEqualTypeOf<string | number>();
  });

  it('bracket / 숫자 인덱스 경로', () => {
    expectTypeOf(fp.getOr(0, 'p.list[0].id', u)).toEqualTypeOf<number>();
    expectTypeOf(fp.getOr(0, 'p.list.0.id', u)).toEqualTypeOf<number>();
  });

  it('대상이 null / undefined 가 될 수 있어도 허용', () => {
    expectTypeOf(fp.getOr('d', 'p.n', maybe)).toEqualTypeOf<string>();
  });

  it('부분 적용 (커링) 도 컴파일되고 추론된다', () => {
    expectTypeOf(fp.getOr('d')('p.n')(u)).toEqualTypeOf<string>();
    expectTypeOf(fp.getOr('d')('p.n', u)).toEqualTypeOf<string>();
    expectTypeOf(fp.getOr('d', 'p.n')(u)).toEqualTypeOf<string>();
    expectTypeOf(fp.getOr(0, 'age')(u)).toEqualTypeOf<number>();
  });

  it('존재하지 않는 경로는 기본값 타입', () => {
    expectTypeOf(fp.getOr('d', 'x.y', u)).toEqualTypeOf<string>();
  });

  it('배열 경로는 any (호환 유지)', () => {
    expectTypeOf(fp.getOr('d', ['p', 'n'], u)).toBeAny();
  });
});
