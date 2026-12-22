import { MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Theme } from '@/useTheme'

interface Props {
  mode: Theme
  onChange: (mode: Theme) => void
}

export function ThemeSwitch({ mode, onChange }: Props) {
  const next: Theme = mode === 'dark' ? 'light' : 'dark'
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => onChange(next)}
      aria-label={next === 'dark' ? 'Включить тёмную тему' : 'Включить светлую тему'}
    >
      {mode === 'dark' ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
