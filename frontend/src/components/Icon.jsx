import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  LockKeyhole,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  SearchX,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";

const icons = {
  arrow: ArrowRight,
  check: Check,
  code: Code2,
  copy: Copy,
  external: ExternalLink,
  github: GitBranch,
  lock: LockKeyhole,
  logout: LogOut,
  mail: Mail,
  message: MessageCircle,
  refresh: RefreshCw,
  save: Save,
  search: Search,
  "search-x": SearchX,
  spark: Sparkles,
  trash: Trash2,
  upload: Upload,
  user: UserRound,
};

export default function Icon({ name, className = "" }) {
  const IconComponent = icons[name];
  if (!IconComponent) return null;

  return (
    <IconComponent
      className={`icon ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
      strokeWidth={1.7}
    />
  );
}
