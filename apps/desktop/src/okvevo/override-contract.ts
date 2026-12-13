/**
 * Type-level contract for OkVevo Vite overrides (`src/okvevo/overrides/`).
 *
 * Each override module must export every upstream name with a compatible type so
 * the runtime shadow stays a drop-in. Wire checks in `overrides/contracts.ts`:
 *
 *   import type * as Upstream from '@upstream/components/ui/button'
 *   import type * as Override from './components/ui/button'
 *   type _button = ExpectTrue<AssertOverrideContract<typeof Upstream, typeof Override>>
 *
 * `tsc` fails when upstream renames/removes an export or breaks prop compatibility.
 */

/** Force a compile error unless `T` is exactly `true`. */
export type ExpectTrue<T extends true> = T

/**
 * Function: override must accept every upstream argument list and return a type
 * assignable to upstream's return (React props = contravariant-friendly check).
 * Non-functions: override value assignable to upstream value.
 */
export type CompatibleExport<Upstream, Override> = Upstream extends (...args: infer UA) => infer UR
  ? Override extends (...args: infer OA) => infer OR
    ? UA extends OA
      ? OR extends UR
        ? true
        : false
      : false
    : false
  : Override extends Upstream
    ? true
    : false

type KeyOk<Upstream, Override, K extends keyof Upstream> = K extends keyof Override
  ? CompatibleExport<Upstream[K], Override[K]>
  : false

/**
 * `true` when Override covers every Upstream export with CompatibleExport.
 * Extra override-only exports are allowed.
 */
export type AssertOverrideContract<Upstream, Override> =
  keyof Upstream extends keyof Override
    ? { [K in keyof Upstream]-?: KeyOk<Upstream, Override, K> }[keyof Upstream] extends true
      ? true
      : false
    : false
