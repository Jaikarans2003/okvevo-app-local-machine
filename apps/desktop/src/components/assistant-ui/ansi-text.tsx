import { memo, useMemo } from 'react'

import { ansiColorClass, hasAnsiCodes, parseAnsi } from '@/lib/ansi'
import { cn } from '@/lib/utils'
import { displayText } from '@/okvevo/display-text'

interface AnsiTextProps {
  text: string
  className?: string
}

/** Renders text with embedded ANSI SGR codes as colored / bold spans. Falls
 *  back to a plain string node when no codes are present so the parser cost
 *  is paid only when there's something to colorize. */
export const AnsiText = memo(({ className, text }: AnsiTextProps) => {
  // Paint-only sanitizer; callers that Copy must pass the original separately.
  const painted = useMemo(() => displayText(text), [text])
  const segments = useMemo(() => (hasAnsiCodes(painted) ? parseAnsi(painted) : null), [painted])

  if (!segments) {
    return (
      <span className={className} data-slot="ansi-text">
        {painted}
      </span>
    )
  }

  return (
    <span className={className} data-slot="ansi-text">
      {segments.map((segment, index) => (
        <span
          className={cn(segment.bold && 'font-semibold', segment.fg && ansiColorClass(segment.fg))}
          key={`ansi-${index}`}
        >
          {segment.text}
        </span>
      ))}
    </span>
  )
})
