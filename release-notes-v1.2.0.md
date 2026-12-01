# v1.2.0

[한국어](#한국어) | [English](#english)

---

## 한국어

비동기 함수 5종 추가, 타입 추론 대폭 개선, 성능 최적화, 패키징을 Vite+로 교체한 릴리스입니다.

> ⚠️ **이 릴리스에는 호환되지 않는 변경이 포함되어 있습니다.** `^1.1.x`에서 업데이트하는 경우 아래 [업그레이드 가이드](#업그레이드-가이드)를 먼저 확인하세요.

### ✨ 새 기능

- **`pipeAsync`** — `pipe`의 비동기 버전. 동기/비동기 함수를 섞어 연결하고, 이전 단계의 Promise는 resolve된 값이 다음 함수로 전달됩니다 (최대 8단계까지 타입 추론)
- **`someAsync` / `everyAsync`** — 순차 실행, 결과가 정해지면 즉시 중단
- **`findIndexAsync` / `findKeyAsync`** — 순차 실행, 첫 일치에서 중단 (없으면 각각 `-1` / `undefined`)
- **README 재작성** — 한국어(기본) / 영어(`README.en.md`), 함수 스펙·유의사항·실전 유스케이스 추가

### 🧩 TypeScript

- 커리 함수 타입을 `ts-toolbelt` 없이 직접 구현해 **제네릭이 보존**됩니다 (콜백 인자/반환 타입 자동 추론, 부분 적용도 추론)
- 공개 타입에서 `unknown` / `never` 제거
- `findAsync`, `findKeyAsync`, `key`는 반환 타입에 **`| undefined`를 명시**
- **`getOr`가 문자열 경로로 값 타입을 추론**합니다 (`'a.b'`, `'a[0].b'`). 결과 타입은 `경로 값(null/undefined 제외) | 기본값 타입`이며, 부분 적용 형태(`getOr('d')('p.n')(obj)`, `getOr('d', 'p.n')(obj)`)도 컴파일됩니다. 배열 경로(`['a', 0, 'b']`)는 기존처럼 `any`를 반환합니다
- `ts-toolbelt` 의존성 제거

### ⚡ 성능

| 함수 | 개선 |
| --- | --- |
| `toCamelcase` 등 `transformObjectKey` 계열 (키 100개) | 1610µs → 143µs (약 11배, O(n²) 제거) |
| `mapAsync` / `filterAsync` (100개) | 약 96µs → 16µs (약 5배) |
| `mapWithKey` / `reduceWithKey` / `forEachWithKey` | 약 5µs → 0.3~0.7µs |
| `removeByIndex` / `removeLast` | 7.8µs / 4.3µs → 0.34µs / 0.16µs |
| `isFalsy`, `isNotEmpty`, `promisify` 등 | 약 3~30배 |

- `.convert({ cap: false })`를 모듈 로드 시 1회로 hoist, 호출마다 생성하던 `pipe`/`cond` 제거
- 벤치마크 스크립트 추가: `pnpm bench`, `pnpm bench:clone`

### 🐛 버그 수정

- `removeLast('abc')`가 문자열을 자르지 않고 원본을 반환하던 문제 수정 → `'ab'`
- `reduceAsync` 타입이 런타임 동작과 맞지 않던 문제 수정

### 🛠 빌드 / 개발 환경

- 패키징을 `tsc` + `babel`에서 **Vite+ (`vp pack`)** 로 교체 — ESM(`index.mjs`), CJS(`index.cjs`), 타입(`index.d.mts` / `index.d.cts`)을 `dist/`로 생성
- ESM 번들이 Node 네이티브 ESM에서 바로 동작하도록 `lodash/fp.js`를 명시적으로 import
- 테스트를 mocha/chai에서 **Vitest (`vp test`)** 로 이전, 단위 테스트 + 타입 테스트(`*.test-d.ts`) 114개
- 배포 결과물 검증 추가: `pnpm test:dist`가 빌드된 `dist/`를 실제 Node ESM / CJS 환경에서 실행하고, 공개 타입을 `node16` / `bundler` 해석으로 컴파일합니다. `prepublishOnly`가 이를 포함한 `pnpm verify`를 실행합니다
- 패키지 매니저를 **pnpm**으로 통일 (`packageManager`, `engines` 명시), pnpm 12로 업데이트

---

### 업그레이드 가이드

#### 1. `reduceAsync` — 콜백의 `acc`가 이제 resolve된 값입니다

```js
// before: acc 가 Promise 라서 매번 await 필요
fp.reduceAsync(async (accP, v) => [...(await accP), await f(v)], [], arr);

// after: lodash reduce 와 동일
fp.reduceAsync(async (acc, v) => [...acc, await f(v)], [], arr);
```

`await accP`를 하던 기존 코드는 그대로 동작합니다. 단, TypeScript에서 `acc`를 `Promise<T>`로 선언했다면 `T`로 바꿔야 합니다.

#### 2. `findAsync` — 순차 실행 + 에러 전파

- 이제 **순차 실행**되며 첫 일치에서 중단합니다 (이전에는 전체를 병렬 실행).
- 필터에서 던진 에러를 `undefined`로 삼키지 않고 **reject** 합니다. 이전 동작이 필요하면 `.catch`로 감싸세요.

#### 3. `findAsync` / `findKeyAsync` / `key` — 반환 타입에 `undefined`

일치 항목이 없을 수 있으므로 타입이 `... | undefined`가 되었습니다. 결과를 그대로 쓰던 TypeScript 코드는 `isNotNil` / `?.` 등으로 처리해야 컴파일됩니다.

#### 4. `removeByIndex` / `removeLast` — 구조 공유

깊은 복사 대신 **새 배열 + 요소 공유**로 바뀌었습니다. 원본 배열은 변경되지 않지만, 반환된 배열의 **요소 객체를 직접 수정하면 원본의 요소도 바뀝니다.** 요소를 고칠 때는 새 객체를 만드세요.

#### 5. 패키지 구조 — `exports` 추가

번들이 `dist/`로 이동하고 `exports`가 추가되어 `lodash-fp-ex/index` 같은 **깊은 경로 import는 더 이상 동작하지 않습니다.** 패키지 루트(`import fpEx from 'lodash-fp-ex'`)만 사용하세요. 타입 해석에는 `moduleResolution`이 `node16` / `nodenext` / `bundler`인 환경을 권장합니다.

#### 6. `getOr` — 문자열 경로의 반환 타입이 구체화됨

이전에는 문자열 경로의 결과가 사실상 `any`였지만, 이제 객체 타입에서 추론한 값 타입이 됩니다. 결과를 다른 타입으로 다루던 TypeScript 코드는 컴파일 오류가 날 수 있습니다. 런타임 동작은 같습니다.

```ts
const u = { p: { n: 'kim' as string | null } };
fpEx.getOr('d', 'p.n', u); // string (이전: any)
fpEx.getOr(0, 'p.n', u);   // string | number
```

#### 7. 동작 요구사항

- Node.js `^22.18 || ^24.11 || >=26` (개발/테스트 기준)

---

## English

This release adds 5 async functions, greatly improves type inference, optimizes performance, and replaces the packaging toolchain with Vite+.

> ⚠️ **This release contains breaking changes.** If you are upgrading from `^1.1.x`, read the [Upgrade Guide](#upgrade-guide) first.

### ✨ New features

- **`pipeAsync`** — the async version of `pipe`. Mix sync and async functions; a Promise from a step is resolved before the next function receives it (types inferred for up to 8 steps)
- **`someAsync` / `everyAsync`** — sequential, stop as soon as the result is known
- **`findIndexAsync` / `findKeyAsync`** — sequential, stop at the first match (`-1` / `undefined` when nothing matches)
- **README rewrite** — Korean (default) and English (`README.en.md`) with function specs, caveats, and real-world use cases

### 🧩 TypeScript

- Curried function types are now hand-written (no `ts-toolbelt`), so **generics are preserved** (callback parameter/return types are inferred, including partial application)
- `unknown` / `never` removed from the public types
- `findAsync`, `findKeyAsync`, and `key` now spell out **`| undefined`** in their return types
- **`getOr` infers the value type from a string path** (`'a.b'`, `'a[0].b'`). The result type is `path value (without null/undefined) | default value type`, and partially applied forms (`getOr('d')('p.n')(obj)`, `getOr('d', 'p.n')(obj)`) now compile. Array paths (`['a', 0, 'b']`) still return `any`
- `ts-toolbelt` dependency removed

### ⚡ Performance

| Function | Improvement |
| --- | --- |
| `transformObjectKey` family, e.g. `toCamelcase` (100 keys) | 1610µs → 143µs (~11x, O(n²) removed) |
| `mapAsync` / `filterAsync` (100 items) | ~96µs → 16µs (~5x) |
| `mapWithKey` / `reduceWithKey` / `forEachWithKey` | ~5µs → 0.3–0.7µs |
| `removeByIndex` / `removeLast` | 7.8µs / 4.3µs → 0.34µs / 0.16µs |
| `isFalsy`, `isNotEmpty`, `promisify`, etc. | ~3–30x |

- `.convert({ cap: false })` is hoisted to module load; per-call `pipe` / `cond` creation removed
- Benchmark scripts added: `pnpm bench`, `pnpm bench:clone`

### 🐛 Bug fixes

- `removeLast('abc')` returned the original string instead of truncating it → now `'ab'`
- Fixed the `reduceAsync` type not matching its runtime behavior

### 🛠 Build / development

- Packaging moved from `tsc` + `babel` to **Vite+ (`vp pack`)** — emits ESM (`index.mjs`), CJS (`index.cjs`), and types (`index.d.mts` / `index.d.cts`) into `dist/`
- The ESM bundle imports `lodash/fp.js` explicitly so it runs directly under Node native ESM
- Tests moved from mocha/chai to **Vitest (`vp test`)**: 114 unit + type tests (`*.test-d.ts`)
- Published-output checks added: `pnpm test:dist` runs the built `dist/` under real Node ESM / CJS and compiles the public types with `node16` / `bundler` resolution. `prepublishOnly` runs `pnpm verify`, which includes it
- Standardized on **pnpm** (`packageManager`, `engines`), now on pnpm 12

---

### Upgrade Guide

#### 1. `reduceAsync` — the callback's `acc` is now a resolved value

```js
// before: acc was a Promise, so you had to await it every time
fp.reduceAsync(async (accP, v) => [...(await accP), await f(v)], [], arr);

// after: same as lodash reduce
fp.reduceAsync(async (acc, v) => [...acc, await f(v)], [], arr);
```

Existing code that did `await accP` keeps working. In TypeScript, however, change `acc: Promise<T>` to `acc: T`.

#### 2. `findAsync` — sequential execution + error propagation

- It now **runs sequentially** and stops at the first match (previously all predicates ran in parallel).
- An error thrown by the predicate is no longer swallowed into `undefined`; the result **rejects**. Wrap it with `.catch` if you need the old behavior.

#### 3. `findAsync` / `findKeyAsync` / `key` — `undefined` in return types

Since nothing may match, the return types are now `... | undefined`. TypeScript code that used the result directly must handle it (`isNotNil`, `?.`, …) to compile.

#### 4. `removeByIndex` / `removeLast` — structural sharing

Changed from deep cloning to **a new array with shared elements**. The original array is not mutated, but **mutating an element object of the returned array also changes the original element.** Create new objects when modifying elements.

#### 5. Package layout — `exports` added

Bundles moved to `dist/` and `exports` was added, so **deep imports such as `lodash-fp-ex/index` no longer work.** Import from the package root only (`import fpEx from 'lodash-fp-ex'`). For type resolution, a `moduleResolution` of `node16` / `nodenext` / `bundler` is recommended.

#### 6. `getOr` — narrower return types for string paths

With a string path the result used to be effectively `any`; it is now the value type inferred from the object type. TypeScript code that treated the result as some other type may stop compiling. Runtime behavior is unchanged.

```ts
const u = { p: { n: 'kim' as string | null } };
fpEx.getOr('d', 'p.n', u); // string (before: any)
fpEx.getOr(0, 'p.n', u);   // string | number
```

#### 7. Requirements

- Node.js `^22.18 || ^24.11 || >=26` (development/testing baseline)
