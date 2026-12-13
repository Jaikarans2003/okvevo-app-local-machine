import { describe, expectTypeOf, it } from 'vitest'

import type { AssertOverrideContract, CompatibleExport, ExpectTrue } from './override-contract'

describe('override-contract', () => {
  it('accepts matching function exports (wider optional props on override)', () => {
    type Up = { Widget: (props: { label: string }) => string }
    type Ov = { Widget: (props: { label: string; tone?: 'quiet' }) => string }
    type Ok = AssertOverrideContract<Up, Ov>
    expectTypeOf<Ok>().toEqualTypeOf<true>()
    type _keep = ExpectTrue<Ok>
  })

  it('rejects a missing upstream export on the override', () => {
    type Up = { A: 1; B: 2 }
    type Ov = { A: 1 }
    type Bad = AssertOverrideContract<Up, Ov>
    expectTypeOf<Bad>().toEqualTypeOf<false>()
  })

  it('rejects incompatible function parameters', () => {
    type Up = (props: { id: number }) => void
    type Ov = (props: { id: string }) => void
    type Bad = CompatibleExport<Up, Ov>
    expectTypeOf<Bad>().toEqualTypeOf<false>()
  })

  it('allows extra override-only exports', () => {
    type Up = { core: number }
    type Ov = { core: number; debug?: boolean }
    expectTypeOf<AssertOverrideContract<Up, Ov>>().toEqualTypeOf<true>()
  })
})
