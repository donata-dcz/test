import {
  ArrowLeft,
  ArrowRight,
  Braces,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleCheck,
  CirclePause,
  CircleX,
  Clock,
  Cloud,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GitBranch,
  Globe,
  History,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Monitor,
  Moon,
  Pencil,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Settings,
  SlidersHorizontal,
  Split,
  Sun,
  Timer,
  Trash2,
  TriangleAlert,
  User,
  Workflow,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { cx } from '@/utils/cx'
import type { IconName } from './iconNames'
import styles from './Icon.module.css'

const ICONS: Record<IconName, LucideIcon> = {
  'alert-triangle': TriangleAlert,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrows-split-2': Split,
  bolt: Zap,
  braces: Braces,
  'brand-discord': MessageSquare,
  'brand-github': GitBranch,
  'brand-google': Mail,
  'brand-notion': FileText,
  'brand-slack': MessageSquare,
  calendar: Calendar,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  circle: Circle,
  'circle-check': CircleCheck,
  'circle-pause': CirclePause,
  'circle-x': CircleX,
  clock: Clock,
  cloud: Cloud,
  dots: Ellipsis,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  'file-text': FileText,
  filter: Filter,
  'git-branch': GitBranch,
  globe: Globe,
  grid: LayoutGrid,
  history: History,
  lock: Lock,
  logout: LogOut,
  mail: Mail,
  'message-square': MessageSquare,
  monitor: Monitor,
  moon: Moon,
  pencil: Pencil,
  'player-play': Play,
  'plug-connected': Plug,
  plus: Plus,
  refresh: RefreshCw,
  rss: Rss,
  search: Search,
  settings: Settings,
  sliders: SlidersHorizontal,
  sun: Sun,
  timer: Timer,
  trash: Trash2,
  user: User,
  workflow: Workflow,
  x: X,
}

interface IconProps {
  name: IconName
  size?: number
  label?: string
  className?: string
}

export function Icon({ name, size = 24, label, className }: IconProps) {
  const Glyph = ICONS[name]
  return (
    <Glyph
      className={cx(styles.icon, className)}
      size={size}
      strokeWidth={1.75}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  )
}
