import { Icon } from "@astryxdesign/core/Icon";
import type { DefinedTheme } from "@astryxdesign/core/theme";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Baseline,
  Bold,
  Bookmark,
  BookmarkMinus,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleMinus,
  CirclePlus,
  CircleX,
  CircleUser,
  Code,
  Columns3,
  Copy,
  Download,
  Ellipsis,
  Eye,
  EyeOff,
  File,
  FolderOpen,
  Filter,
  Highlighter,
  History,
  Image,
  Inbox,
  Italic,
  KeyRound,
  Languages,
  LayoutDashboard,
  Link,
  List,
  ListOrdered,
  Lock,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Pencil,
  Plus,
  Quote,
  RefreshCw,
  RemoveFormatting,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Strikethrough,
  Sun,
  Trash2,
  Underline,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { createElement, type ComponentType } from "react";

/** react-admin 기본 아이콘 자리(D5). Admin이 테마에 `ra:<키>`로 더한다(withRaIcons). */
export const raIcons: Record<string, ComponentType<{ size?: string; "aria-hidden"?: boolean }>> = {
  create: Plus,
  edit: Pencil,
  show: Eye,
  delete: Trash2,
  save: Save,
  search: Search,
  list: List,
  export: Download,
  refresh: RefreshCw,
  clone: Copy,
  update: Check,
  add: CirclePlus,
  remove: CircleMinus,
  clear: CircleX,
  up: ArrowUp,
  down: ArrowDown,
  sort: ArrowUpDown,
  lightMode: Sun,
  darkMode: Moon,
  language: Languages,
  user: CircleUser,
  logout: LogOut,
  dashboard: LayoutDashboard,
  menu: Menu,
  more: Ellipsis,
  lock: Lock,
  expand: ChevronRight,
  collapse: ChevronDown,
  columns: Columns3,
  configure: Settings,
  savedQuery: Bookmark,
  // react-admin FilterButton 메뉴의 BookmarkAdd·BookmarkRemove
  savedQueryAdd: BookmarkPlus,
  savedQueryRemove: BookmarkMinus,
  filter: Filter,
  close: X,
  prev: ChevronLeft,
  next: ChevronRight,
  file: File,
  true: Check,
  false: X,
  visibility: Eye,
  visibilityOff: EyeOff,
  inbox: Inbox,
  // ra-input-rich-text 툴바(M2 Task 11)
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strike: Strikethrough,
  code: Code,
  alignLeft: AlignLeft,
  alignCenter: AlignCenter,
  alignRight: AlignRight,
  alignJustify: AlignJustify,
  bulletList: List,
  orderedList: ListOrdered,
  link: Link,
  image: Image,
  quote: Quote,
  clearFormat: RemoveFormatting,
  color: Baseline,
  highlight: Highlighter,
};

// neutral 테마의 lucide 아이콘과 같은 props다.
const raIconNodes = Object.fromEntries(
  Object.entries(raIcons).map(([name, icon]) => [
    `ra:${name}`,
    createElement(icon, { size: "1em", "aria-hidden": true }),
  ]),
);

/**
 * 테마에 ra 아이콘을 더한다. 전역 registerIcons 대신 Astryx가 권하는 테마 범위 등록이다.
 * 테마가 같은 키를 주면 테마가 이긴다. 빌드 표시(__built)를 그대로 두어 CSS를 다시 넣지 않는다.
 */
export function withRaIcons(theme: DefinedTheme): DefinedTheme {
  return {
    ...theme,
    icons: { ...raIconNodes, ...theme.icons },
    // 함수 항목이 있는 테마는 Icon이 __icons만 읽는다.
    ...(theme.__icons ? { __icons: { ...raIconNodes, ...theme.__icons } } : {}),
  };
}

const resourceIcon = (svg: LucideIcon) =>
  function ResourceIcon() {
    return <Icon icon={svg} />;
  };

/**
 * react-admin에 없는 이름이다. 리소스 선언의 `icon`(사이드바 메뉴 아이콘)으로 넘긴다.
 * 화면은 Astryx·lucide를 직접 가져오지 않으므로 그림 이름으로 골라 쓴다. 새 그림은 여기에 더한다.
 */
export const resourceIcons = {
  newspaper: resourceIcon(Newspaper),
  folder: resourceIcon(FolderOpen),
  users: resourceIcon(Users),
  shield: resourceIcon(ShieldCheck),
  key: resourceIcon(KeyRound),
  history: resourceIcon(History),
};
