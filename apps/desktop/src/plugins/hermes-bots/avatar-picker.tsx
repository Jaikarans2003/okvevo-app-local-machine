/**
 * The avatar editor shared by Edit Profile and New Bot.
 *
 * OkVevo Layout v3 F10 — KEEP-PATCH: ship OkVevo catalog×token picker
 * (no Generate / Upload / Pet). Helpers that still import from this path
 * should use `@/okvevo/avatar-picker` or the BotFace module instead.
 */

// eslint-disable-next-line no-restricted-imports -- OkVevo AvatarPicker lives outside the plugin SDK surface
export { AvatarPicker } from '@/okvevo/avatar-picker'
