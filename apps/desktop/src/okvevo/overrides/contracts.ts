/**
 * Override ↔ upstream type contracts.
 *
 * Add one `ExpectTrue<AssertOverrideContract<…>>` line per file under this
 * folder (mirror path). Visual upstream modules use `@/` (not `@upstream/`,
 * which the import gate forbids for `.tsx`); tsc resolves `@/` to the real file.
 */
import type * as UpstreamIcons from '@upstream/lib/icons'
import type * as UpstreamRemarkSoftBreaks from '@upstream/lib/remark-soft-breaks'

import type * as UpstreamComposerControls from '@/app/chat/composer/control-classes'
import type * as UpstreamRowGeometry from '@/app/chat/sidebar/row-geometry'
import type * as UpstreamLayoutConstants from '@/app/layout-constants'
import type * as UpstreamOverlaySplit from '@/app/overlays/overlay-split-layout'
import type * as UpstreamOverlayView from '@/app/overlays/overlay-view'
import type * as UpstreamPanel from '@/app/overlays/panel'
import type * as UpstreamCombobox from '@/app/settings/combobox-input'
import type * as UpstreamPrimitives from '@/app/settings/primitives'
import type * as UpstreamTitlebar from '@/app/shell/titlebar'
import type * as UpstreamTitlebarIcon from '@/app/shell/titlebar-icon'
import type * as UpstreamWslg from '@/app/shell/wslg-window-controls'
import type * as UpstreamComposerDock from '@/components/chat/composer-dock'
import type * as UpstreamWordmark from '@/components/chat/wordmark'
import type * as UpstreamActionStatus from '@/components/ui/action-status'
import type * as UpstreamActionsMenu from '@/components/ui/actions-menu'
import type * as UpstreamBadge from '@/components/ui/badge'
import type * as UpstreamButton from '@/components/ui/button'
import type * as UpstreamCardStack from '@/components/ui/card-stack'
import type * as UpstreamCodicon from '@/components/ui/codicon'
import type * as UpstreamCommand from '@/components/ui/command'
import type * as UpstreamConfirmDialog from '@/components/ui/confirm-dialog'
import type * as UpstreamContextMenu from '@/components/ui/context-menu'
import type * as UpstreamControl from '@/components/ui/control'
import type * as UpstreamDialog from '@/components/ui/dialog'
import type * as UpstreamPortal from '@/components/ui/dialog-portal-context'
import type * as UpstreamDisclosureCaret from '@/components/ui/disclosure-caret'
import type * as UpstreamDropdownMenu from '@/components/ui/dropdown-menu'
import type * as UpstreamEmptyState from '@/components/ui/empty-state'
import type * as UpstreamErrorState from '@/components/ui/error-state'
import type * as UpstreamInput from '@/components/ui/input'
import type * as UpstreamKeyboardFirst from '@/components/ui/keyboard-first'
import type * as UpstreamLoader from '@/components/ui/loader'
import type * as UpstreamLogView from '@/components/ui/log-view'
import type * as UpstreamMenu from '@/components/ui/menu'
import type * as UpstreamPopover from '@/components/ui/popover'
import type * as UpstreamRowButton from '@/components/ui/row-button'
import type * as UpstreamSearchField from '@/components/ui/search-field'
import type * as UpstreamSegmented from '@/components/ui/segmented-control'
import type * as UpstreamSelect from '@/components/ui/select'
import type * as UpstreamSkeleton from '@/components/ui/skeleton'
import type * as UpstreamSwitch from '@/components/ui/switch'
import type * as UpstreamTabDropdown from '@/components/ui/tab-dropdown'
import type * as UpstreamTextTab from '@/components/ui/text-tab'
import type * as UpstreamTextarea from '@/components/ui/textarea'
import type * as UpstreamTooltip from '@/components/ui/tooltip'
import type * as UpstreamTooltipPlacement from '@/components/ui/tooltip-placement'

import type { AssertOverrideContract, ExpectTrue } from '../override-contract'

import type * as OverrideComposerControls from './app/chat/composer/control-classes'
import type * as OverrideRowGeometry from './app/chat/sidebar/row-geometry'
import type * as OverrideLayoutConstants from './app/layout-constants'
import type * as OverrideOverlaySplit from './app/overlays/overlay-split-layout'
import type * as OverrideOverlayView from './app/overlays/overlay-view'
import type * as OverridePanel from './app/overlays/panel'
import type * as OverrideCombobox from './app/settings/combobox-input'
import type * as OverridePrimitives from './app/settings/primitives'
import type * as OverrideTitlebar from './app/shell/titlebar'
import type * as OverrideTitlebarIcon from './app/shell/titlebar-icon'
import type * as OverrideWslg from './app/shell/wslg-window-controls'
import type * as OverrideComposerDock from './components/chat/composer-dock'
import type * as OverrideWordmark from './components/chat/wordmark'
import type * as OverrideActionStatus from './components/ui/action-status'
import type * as OverrideActionsMenu from './components/ui/actions-menu'
import type * as OverrideBadge from './components/ui/badge'
import type * as OverrideButton from './components/ui/button'
import type * as OverrideCardStack from './components/ui/card-stack'
import type * as OverrideCodicon from './components/ui/codicon'
import type * as OverrideCommand from './components/ui/command'
import type * as OverrideConfirmDialog from './components/ui/confirm-dialog'
import type * as OverrideContextMenu from './components/ui/context-menu'
import type * as OverrideControl from './components/ui/control'
import type * as OverrideDialog from './components/ui/dialog'
import type * as OverridePortal from './components/ui/dialog-portal-context'
import type * as OverrideDisclosureCaret from './components/ui/disclosure-caret'
import type * as OverrideDropdownMenu from './components/ui/dropdown-menu'
import type * as OverrideEmptyState from './components/ui/empty-state'
import type * as OverrideErrorState from './components/ui/error-state'
import type * as OverrideInput from './components/ui/input'
import type * as OverrideKeyboardFirst from './components/ui/keyboard-first'
import type * as OverrideLoader from './components/ui/loader'
import type * as OverrideLogView from './components/ui/log-view'
import type * as OverrideMenu from './components/ui/menu'
import type * as OverridePopover from './components/ui/popover'
import type * as OverrideRowButton from './components/ui/row-button'
import type * as OverrideSearchField from './components/ui/search-field'
import type * as OverrideSegmented from './components/ui/segmented-control'
import type * as OverrideSelect from './components/ui/select'
import type * as OverrideSkeleton from './components/ui/skeleton'
import type * as OverrideSwitch from './components/ui/switch'
import type * as OverrideTabDropdown from './components/ui/tab-dropdown'
import type * as OverrideTextTab from './components/ui/text-tab'
import type * as OverrideTextarea from './components/ui/textarea'
import type * as OverrideTooltip from './components/ui/tooltip'
import type * as OverrideTooltipPlacement from './components/ui/tooltip-placement'
import type * as OverrideIcons from './lib/icons'
import type * as OverrideRemarkSoftBreaks from './lib/remark-soft-breaks'

type _layoutConstants = ExpectTrue<
  AssertOverrideContract<typeof UpstreamLayoutConstants, typeof OverrideLayoutConstants>
>
type _remarkSoftBreaks = ExpectTrue<
  AssertOverrideContract<typeof UpstreamRemarkSoftBreaks, typeof OverrideRemarkSoftBreaks>
>
type _icons = ExpectTrue<AssertOverrideContract<typeof UpstreamIcons, typeof OverrideIcons>>
type _codicon = ExpectTrue<AssertOverrideContract<typeof UpstreamCodicon, typeof OverrideCodicon>>
type _loader = ExpectTrue<AssertOverrideContract<typeof UpstreamLoader, typeof OverrideLoader>>
type _cardStack = ExpectTrue<AssertOverrideContract<typeof UpstreamCardStack, typeof OverrideCardStack>>
type _button = ExpectTrue<AssertOverrideContract<typeof UpstreamButton, typeof OverrideButton>>
type _badge = ExpectTrue<AssertOverrideContract<typeof UpstreamBadge, typeof OverrideBadge>>
type _control = ExpectTrue<AssertOverrideContract<typeof UpstreamControl, typeof OverrideControl>>
type _input = ExpectTrue<AssertOverrideContract<typeof UpstreamInput, typeof OverrideInput>>
type _textarea = ExpectTrue<AssertOverrideContract<typeof UpstreamTextarea, typeof OverrideTextarea>>
type _select = ExpectTrue<AssertOverrideContract<typeof UpstreamSelect, typeof OverrideSelect>>
type _switch = ExpectTrue<AssertOverrideContract<typeof UpstreamSwitch, typeof OverrideSwitch>>
type _segmented = ExpectTrue<AssertOverrideContract<typeof UpstreamSegmented, typeof OverrideSegmented>>
type _search = ExpectTrue<AssertOverrideContract<typeof UpstreamSearchField, typeof OverrideSearchField>>
type _portal = ExpectTrue<AssertOverrideContract<typeof UpstreamPortal, typeof OverridePortal>>
type _combobox = ExpectTrue<AssertOverrideContract<typeof UpstreamCombobox, typeof OverrideCombobox>>
type _menu = ExpectTrue<AssertOverrideContract<typeof UpstreamMenu, typeof OverrideMenu>>
type _dialog = ExpectTrue<AssertOverrideContract<typeof UpstreamDialog, typeof OverrideDialog>>
type _confirm = ExpectTrue<AssertOverrideContract<typeof UpstreamConfirmDialog, typeof OverrideConfirmDialog>>
type _dropdown = ExpectTrue<AssertOverrideContract<typeof UpstreamDropdownMenu, typeof OverrideDropdownMenu>>
type _popover = ExpectTrue<AssertOverrideContract<typeof UpstreamPopover, typeof OverridePopover>>
type _command = ExpectTrue<AssertOverrideContract<typeof UpstreamCommand, typeof OverrideCommand>>
type _tooltip = ExpectTrue<AssertOverrideContract<typeof UpstreamTooltip, typeof OverrideTooltip>>
type _tooltipPlacement = ExpectTrue<
  AssertOverrideContract<typeof UpstreamTooltipPlacement, typeof OverrideTooltipPlacement>
>
type _actionStatus = ExpectTrue<AssertOverrideContract<typeof UpstreamActionStatus, typeof OverrideActionStatus>>
type _keyboardFirst = ExpectTrue<
  AssertOverrideContract<typeof UpstreamKeyboardFirst, typeof OverrideKeyboardFirst>
>
type _emptyState = ExpectTrue<AssertOverrideContract<typeof UpstreamEmptyState, typeof OverrideEmptyState>>
type _errorState = ExpectTrue<AssertOverrideContract<typeof UpstreamErrorState, typeof OverrideErrorState>>
type _logView = ExpectTrue<AssertOverrideContract<typeof UpstreamLogView, typeof OverrideLogView>>
type _actionsMenu = ExpectTrue<AssertOverrideContract<typeof UpstreamActionsMenu, typeof OverrideActionsMenu>>
type _contextMenu = ExpectTrue<AssertOverrideContract<typeof UpstreamContextMenu, typeof OverrideContextMenu>>
type _disclosureCaret = ExpectTrue<
  AssertOverrideContract<typeof UpstreamDisclosureCaret, typeof OverrideDisclosureCaret>
>
type _rowButton = ExpectTrue<AssertOverrideContract<typeof UpstreamRowButton, typeof OverrideRowButton>>
type _skeleton = ExpectTrue<AssertOverrideContract<typeof UpstreamSkeleton, typeof OverrideSkeleton>>
type _tabDropdown = ExpectTrue<AssertOverrideContract<typeof UpstreamTabDropdown, typeof OverrideTabDropdown>>
type _textTab = ExpectTrue<AssertOverrideContract<typeof UpstreamTextTab, typeof OverrideTextTab>>
type _panel = ExpectTrue<AssertOverrideContract<typeof UpstreamPanel, typeof OverridePanel>>
type _overlayView = ExpectTrue<AssertOverrideContract<typeof UpstreamOverlayView, typeof OverrideOverlayView>>
type _overlaySplit = ExpectTrue<
  AssertOverrideContract<typeof UpstreamOverlaySplit, typeof OverrideOverlaySplit>
>
type _primitives = ExpectTrue<AssertOverrideContract<typeof UpstreamPrimitives, typeof OverridePrimitives>>
type _titlebar = ExpectTrue<AssertOverrideContract<typeof UpstreamTitlebar, typeof OverrideTitlebar>>
type _titlebarIcon = ExpectTrue<AssertOverrideContract<typeof UpstreamTitlebarIcon, typeof OverrideTitlebarIcon>>
type _wslg = ExpectTrue<AssertOverrideContract<typeof UpstreamWslg, typeof OverrideWslg>>
type _rowGeometry = ExpectTrue<AssertOverrideContract<typeof UpstreamRowGeometry, typeof OverrideRowGeometry>>
type _composerDock = ExpectTrue<AssertOverrideContract<typeof UpstreamComposerDock, typeof OverrideComposerDock>>
type _composerControls = ExpectTrue<
  AssertOverrideContract<typeof UpstreamComposerControls, typeof OverrideComposerControls>
>
type _wordmark = ExpectTrue<AssertOverrideContract<typeof UpstreamWordmark, typeof OverrideWordmark>>

/** Keeps this module in the `tsc` graph. */
export type OverrideContractsReady =
  | _layoutConstants
  | _remarkSoftBreaks
  | _icons
  | _codicon
  | _loader
  | _cardStack
  | _button
  | _badge
  | _control
  | _input
  | _textarea
  | _select
  | _switch
  | _segmented
  | _search
  | _portal
  | _combobox
  | _menu
  | _dialog
  | _confirm
  | _dropdown
  | _popover
  | _command
  | _tooltip
  | _tooltipPlacement
  | _actionStatus
  | _keyboardFirst
  | _emptyState
  | _errorState
  | _logView
  | _actionsMenu
  | _contextMenu
  | _disclosureCaret
  | _rowButton
  | _skeleton
  | _tabDropdown
  | _textTab
  | _panel
  | _overlayView
  | _overlaySplit
  | _primitives
  | _titlebar
  | _titlebarIcon
  | _wslg
  | _rowGeometry
  | _composerDock
  | _composerControls
  | _wordmark
