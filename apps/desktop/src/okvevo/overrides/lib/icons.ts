import {
  ArrowBendDownLeft,
  ArrowLineDown,
  ArrowLineUp,
  ArrowsClockwise,
  ArrowsOut,
  ArrowSquareOut,
  At,
  BookmarkSimple,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  ChartBar,
  ChartScatter,
  ChatCircle,
  ChatCircleText,
  ChatTeardropText,
  CheckCircle,
  Circle,
  CircleNotch,
  CodeBlock,
  Cube,
  DotsThree,
  DotsThreeVertical,
  DownloadSimple,
  EarSlash,
  EjectSimple,
  Envelope,
  EyeSlash,
  FloppyDisk,
  Gear,
  GearSix,
  Graph,
  type IconProps,
  Key,
  Lightning,
  LockSimple,
  LockSimpleOpen,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Microphone,
  MicrophoneSlash,
  Notebook,
  PaperPlaneTilt,
  PencilSimple,
  AppWindow as PhAppWindow,
  Archive as PhArchive,
  ArrowUp as PhArrowUp,
  ArrowUpRight as PhArrowUpRight,
  Bell as PhBell,
  Book as PhBook,
  Brain as PhBrain,
  Bug as PhBug,
  Check as PhCheck,
  Clipboard as PhClipboard,
  Clock as PhClock,
  Cloud as PhCloud,
  Command as PhCommand,
  Copy as PhCopy,
  Cpu as PhCpu,
  CreditCard as PhCreditCard,
  Ear as PhEar,
  Egg as PhEgg,
  Eye as PhEye,
  FileImage as PhFileImage,
  FileText as PhFileText,
  FolderOpen as PhFolderOpen,
  GitBranch as PhGitBranch,
  GitFork as PhGitFork,
  Globe as PhGlobe,
  Hash as PhHash,
  Image as PhImage,
  Info as PhInfo,
  Keyboard as PhKeyboard,
  Link as PhLink,
  Monitor as PhMonitor,
  MonitorPlay as PhMonitorPlay,
  Moon as PhMoon,
  Network as PhNetwork,
  type Icon as PhosphorIcon,
  Package as PhPackage,
  Palette as PhPalette,
  Pause as PhPause,
  PawPrint as PhPawPrint,
  Play as PhPlay,
  Plug as PhPlug,
  Plus as PhPlus,
  Power as PhPower,
  QrCode as PhQrCode,
  SlidersHorizontal as PhSlidersHorizontal,
  Square as PhSquare,
  SteeringWheel as PhSteeringWheel,
  Sun as PhSun,
  Terminal as PhTerminal,
  Users as PhUsers,
  Wrench as PhWrench,
  X as PhX,
  Pulse,
  PushPin,
  Question,
  RowsPlusBottom,
  RowsPlusTop,
  ShieldCheck,
  Sidebar,
  SignIn,
  Smiley,
  SpeakerHigh,
  SpeakerSlash,
  Stack,
  Stop,
  TextAa,
  Trash,
  UploadSimple,
  Warning,
  WarningCircle,
  WaveSine
} from '@phosphor-icons/react'
import type * as UpstreamIcons from '@upstream/lib/icons'
/**
 * OkVevo shadow of `src/lib/icons.ts` — same export names and `iconSize` scale,
 * Phosphor glyphs (regular; fill weight for *Filled aliases).
 *
 * File must stay `icons.ts` (same relative path as upstream) for the Vite override plugin.
 */
import { type ComponentType, createElement } from 'react'

type UpstreamIcon = UpstreamIcons.IconComponent

/** Cast Phosphor → the exact upstream export type for contract + callers. */
function asIcon<K extends keyof typeof UpstreamIcons>(
  Icon: PhosphorIcon,
  _name: K
): (typeof UpstreamIcons)[K] {
  return Icon as unknown as (typeof UpstreamIcons)[K]
}

function filled<K extends keyof typeof UpstreamIcons>(
  Icon: PhosphorIcon,
  name: K
): (typeof UpstreamIcons)[K] {
  const Filled = (props: IconProps) =>
    createElement(Icon as ComponentType<IconProps>, { weight: 'fill', ...props })

  return asIcon(Filled as unknown as PhosphorIcon, name)
}

export type IconComponent = UpstreamIcon

export const Activity = asIcon(Pulse, 'Activity')
export const AlertCircle = asIcon(WarningCircle, 'AlertCircle')
export const AlertTriangle = asIcon(Warning, 'AlertTriangle')
export const AppWindow = asIcon(PhAppWindow, 'AppWindow')
export const Archive = asIcon(PhArchive, 'Archive')
// ponytail: Phosphor has no archive-off slash; same glyph until a custom mark
export const ArchiveOff = asIcon(PhArchive, 'ArchiveOff')
export const ArrowBarToDown = asIcon(ArrowLineDown, 'ArrowBarToDown')
export const ArrowBarToUp = asIcon(ArrowLineUp, 'ArrowBarToUp')
export const ArrowUp = asIcon(PhArrowUp, 'ArrowUp')
export const ArrowUpRight = asIcon(PhArrowUpRight, 'ArrowUpRight')
export const AtSign = asIcon(At, 'AtSign')
export const AudioLines = asIcon(WaveSine, 'AudioLines')
export const BarChart3 = asIcon(ChartBar, 'BarChart3')
export const Bell = asIcon(PhBell, 'Bell')
export const Book = asIcon(PhBook, 'Book')
export const Bookmark = asIcon(BookmarkSimple, 'Bookmark')
export const BookmarkFilled = filled(BookmarkSimple, 'BookmarkFilled')
export const Box = asIcon(Cube, 'Box')
export const Brain = asIcon(PhBrain, 'Brain')
export const Bug = asIcon(PhBug, 'Bug')
export const Check = asIcon(PhCheck, 'Check')
export const CheckCircle2 = asIcon(CheckCircle, 'CheckCircle2')
export const CheckIcon = asIcon(PhCheck, 'CheckIcon')
export const ChevronDown = asIcon(CaretDown, 'ChevronDown')
export const ChevronDownIcon = asIcon(CaretDown, 'ChevronDownIcon')
export const ChevronLeft = asIcon(CaretLeft, 'ChevronLeft')
export const ChevronLeftIcon = asIcon(CaretLeft, 'ChevronLeftIcon')
export const ChevronRight = asIcon(CaretRight, 'ChevronRight')
export const ChevronRightIcon = asIcon(CaretRight, 'ChevronRightIcon')
export const ChevronUp = asIcon(CaretUp, 'ChevronUp')
export const CircleIcon = asIcon(Circle, 'CircleIcon')
export const CircleLetterA = asIcon(TextAa, 'CircleLetterA')
export const Clipboard = asIcon(PhClipboard, 'Clipboard')
export const Clock = asIcon(PhClock, 'Clock')
export const Cloud = asIcon(PhCloud, 'Cloud')
export const Command = asIcon(PhCommand, 'Command')
export const Copy = asIcon(PhCopy, 'Copy')
export const CopyIcon = asIcon(PhCopy, 'CopyIcon')
export const CornerDownLeft = asIcon(ArrowBendDownLeft, 'CornerDownLeft')
export const Cpu = asIcon(PhCpu, 'Cpu')
export const CreditCard = asIcon(PhCreditCard, 'CreditCard')
export const Download = asIcon(DownloadSimple, 'Download')
export const Ear = asIcon(PhEar, 'Ear')
export const EarOff = asIcon(EarSlash, 'EarOff')
export const Egg = asIcon(PhEgg, 'Egg')
export const Eject = filled(EjectSimple, 'Eject')
export const ExternalLink = asIcon(ArrowSquareOut, 'ExternalLink')
export const Eye = asIcon(PhEye, 'Eye')
export const EyeOff = asIcon(EyeSlash, 'EyeOff')
export const FileImage = asIcon(PhFileImage, 'FileImage')
export const FileText = asIcon(PhFileText, 'FileText')
export const FolderOpen = asIcon(PhFolderOpen, 'FolderOpen')
export const GitBranch = asIcon(PhGitBranch, 'GitBranch')
export const GitBranchIcon = asIcon(PhGitBranch, 'GitBranchIcon')
export const GitFork = asIcon(PhGitFork, 'GitFork')
export const GitForkIcon = asIcon(PhGitFork, 'GitForkIcon')
export const Globe = asIcon(PhGlobe, 'Globe')
export const Hash = asIcon(PhHash, 'Hash')
export const HelpCircle = asIcon(Question, 'HelpCircle')
export const ImageIcon = asIcon(PhImage, 'ImageIcon')
export const Info = asIcon(PhInfo, 'Info')
export const Keyboard = asIcon(PhKeyboard, 'Keyboard')
export const KeyRound = asIcon(Key, 'KeyRound')
export const Layers3 = asIcon(Stack, 'Layers3')
export const LayoutDashboard = asIcon(Graph, 'LayoutDashboard')
export const Link = asIcon(PhLink, 'Link')
export const Link2 = asIcon(PhLink, 'Link2')
export const LinkIcon = asIcon(PhLink, 'LinkIcon')
export const Loader2 = asIcon(CircleNotch, 'Loader2')
export const Loader2Icon = asIcon(CircleNotch, 'Loader2Icon')
export const Lock = asIcon(LockSimple, 'Lock')
export const LockOpen = asIcon(LockSimpleOpen, 'LockOpen')
export const LogIn = asIcon(SignIn, 'LogIn')
export const Mail = asIcon(Envelope, 'Mail')
export const Maximize = asIcon(ArrowsOut, 'Maximize')
export const MessageCircle = asIcon(ChatCircle, 'MessageCircle')
export const MessageCode = asIcon(CodeBlock, 'MessageCode')
export const MessageQuestion = asIcon(ChatCircleText, 'MessageQuestion')
export const MessageSquareText = asIcon(ChatTeardropText, 'MessageSquareText')
export const Mic = asIcon(Microphone, 'Mic')
export const MicOff = asIcon(MicrophoneSlash, 'MicOff')
export const Monitor = asIcon(PhMonitor, 'Monitor')
export const MonitorPlay = asIcon(PhMonitorPlay, 'MonitorPlay')
export const Moon = asIcon(PhMoon, 'Moon')
export const MoreHorizontal = asIcon(DotsThree, 'MoreHorizontal')
export const MoreHorizontalIcon = asIcon(DotsThree, 'MoreHorizontalIcon')
export const MoreVertical = asIcon(DotsThreeVertical, 'MoreVertical')
export const Network = asIcon(PhNetwork, 'Network')
export const NotebookTabs = asIcon(Notebook, 'NotebookTabs')
export const Package = asIcon(PhPackage, 'Package')
export const Palette = asIcon(PhPalette, 'Palette')
export const PanelBottom = asIcon(RowsPlusBottom, 'PanelBottom')
export const PanelLeftIcon = asIcon(Sidebar, 'PanelLeftIcon')
export const PanelTop = asIcon(RowsPlusTop, 'PanelTop')
export const Pause = asIcon(PhPause, 'Pause')
export const PawPrint = asIcon(PhPawPrint, 'PawPrint')
export const Pencil = asIcon(PencilSimple, 'Pencil')
export const PencilIcon = asIcon(PencilSimple, 'PencilIcon')
export const PencilLine = asIcon(PencilSimple, 'PencilLine')
export const Pin = asIcon(PushPin, 'Pin')
export const Play = asIcon(PhPlay, 'Play')
export const Plug = asIcon(PhPlug, 'Plug')
export const Plus = asIcon(PhPlus, 'Plus')
export const Power = asIcon(PhPower, 'Power')
export const QrCode = asIcon(PhQrCode, 'QrCode')
export const RefreshCw = asIcon(ArrowsClockwise, 'RefreshCw')
export const RefreshCwIcon = asIcon(ArrowsClockwise, 'RefreshCwIcon')
export const Save = asIcon(FloppyDisk, 'Save')
export const Search = asIcon(MagnifyingGlass, 'Search')
export const SearchIcon = asIcon(MagnifyingGlass, 'SearchIcon')
export const Send = asIcon(PaperPlaneTilt, 'Send')
export const Settings = asIcon(Gear, 'Settings')
export const Settings2 = asIcon(GearSix, 'Settings2')
export const ShieldLock = asIcon(ShieldCheck, 'ShieldLock')
export const SlidersHorizontal = asIcon(PhSlidersHorizontal, 'SlidersHorizontal')
export const SmilePlusIcon = asIcon(Smiley, 'SmilePlusIcon')
export const Square = asIcon(PhSquare, 'Square')
export const Starmap = asIcon(ChartScatter, 'Starmap')
export const SteeringWheel = asIcon(PhSteeringWheel, 'SteeringWheel')
export const StopFilled = filled(Stop, 'StopFilled')
export const Sun = asIcon(PhSun, 'Sun')
export const Terminal = asIcon(PhTerminal, 'Terminal')
export const Trash2 = asIcon(Trash, 'Trash2')
export const Upload = asIcon(UploadSimple, 'Upload')
export const Users = asIcon(PhUsers, 'Users')
export const Volume2 = asIcon(SpeakerHigh, 'Volume2')
export const Volume2Icon = asIcon(SpeakerHigh, 'Volume2Icon')
export const VolumeX = asIcon(SpeakerSlash, 'VolumeX')
export const VolumeXIcon = asIcon(SpeakerSlash, 'VolumeXIcon')
export const Wrench = asIcon(PhWrench, 'Wrench')
export const X = asIcon(PhX, 'X')
export const XIcon = asIcon(PhX, 'XIcon')
export const Zap = asIcon(Lightning, 'Zap')
export const ZapFilled = filled(Lightning, 'ZapFilled')
export const ZoomIn = asIcon(MagnifyingGlassPlus, 'ZoomIn')
export const ZoomOut = asIcon(MagnifyingGlassMinus, 'ZoomOut')

/** Named icon-size scale — identical to upstream `lib/icons.ts`. */
export const iconSize = {
  xs: 'size-3', // 12px
  sm: 'size-3.5', // 14px
  md: 'size-4', // 16px
  lg: 'size-5', // 20px
  xl: 'size-6' // 24px
} as const

export type IconSize = keyof typeof iconSize
