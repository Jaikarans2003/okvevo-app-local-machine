import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  dropdownMenuRow,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { triggerHaptic } from '@/lib/haptics'
import { AudioLines, iconSize, Loader2, Square, Volume2, VolumeX } from '@/lib/icons'
import { cn } from '@/lib/utils'

import { ACTIVE_ICON_BTN, GHOST_ICON_BTN } from './control-classes'
import type { ChatBarState, VoiceStatus } from './types'
import { VoiceEngineRows } from './voice-engine-rows'

export interface VoiceMenuProps {
  autoSpeak: boolean
  disabled: boolean
  state: ChatBarState
  voiceStatus: VoiceStatus
  onDictate: () => void
  onStartConversation: () => void
  onToggleAutoSpeak: () => void
}

/**
 * OkVevo: wake-word row removed from the folded voice menu.
 */
export function VoiceMenu({
  autoSpeak,
  disabled,
  state,
  voiceStatus,
  onDictate,
  onStartConversation,
  onToggleAutoSpeak
}: VoiceMenuProps) {
  const { t } = useI18n()
  const c = t.composer

  const dictating = state.voice.active || voiceStatus !== 'idle'
  const active = dictating || autoSpeak

  const dictationLabel =
    voiceStatus === 'recording'
      ? c.stopDictation
      : voiceStatus === 'transcribing'
        ? c.transcribingDictation
        : c.voiceDictation

  const triggerLabel = dictating ? dictationLabel : c.voiceControls

  return (
    <DropdownMenu>
      <Tip label={triggerLabel} placement="control">
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={triggerLabel}
            className={cn(GHOST_ICON_BTN, 'p-0', active && ACTIVE_ICON_BTN)}
            disabled={disabled}
            size="icon"
            type="button"
            variant="ghost"
          >
            {voiceStatus === 'recording' ? (
              <Square className={cn('fill-current', iconSize.xs)} />
            ) : voiceStatus === 'transcribing' ? (
              <Loader2 className={cn('animate-spin', iconSize.sm)} />
            ) : (
              <Codicon name="mic" size="0.875rem" />
            )}
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem
          className={dropdownMenuRow}
          disabled={disabled}
          onSelect={() => {
            triggerHaptic('open')
            onStartConversation()
          }}
        >
          <AudioLines className={iconSize.sm} />
          {c.startVoice}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <VoiceEngineRows disabled={disabled} />
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={dictating}
          className={dropdownMenuRow}
          disabled={disabled || !state.voice.enabled || voiceStatus === 'transcribing'}
          onSelect={event => {
            event.preventDefault()
            triggerHaptic(dictating ? 'close' : 'open')
            onDictate()
          }}
        >
          {dictationLabel}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={autoSpeak}
          className={dropdownMenuRow}
          disabled={disabled}
          onSelect={event => {
            event.preventDefault()
            triggerHaptic(autoSpeak ? 'close' : 'open')
            onToggleAutoSpeak()
          }}
        >
          {autoSpeak ? <Volume2 className={iconSize.sm} /> : <VolumeX className={iconSize.sm} />}
          {autoSpeak ? c.stopSpeakingReplies : c.speakReplies}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
