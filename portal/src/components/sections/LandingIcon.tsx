import {
  Award,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Building2,
  ClipboardList,
  Cloud,
  Code2,
  Cog,
  Compass,
  Factory,
  FileCheck2,
  FileText,
  Globe2,
  GraduationCap,
  Handshake,
  Landmark,
  Layers,
  Lightbulb,
  LineChart,
  Mail,
  MapPin,
  MessageSquareQuote,
  Network,
  Phone,
  Presentation,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react"
import type { LandingIconKey } from "@/data/landing"

const ICON_MAP: Record<LandingIconKey, LucideIcon> = {
  trophy: Trophy,
  "trending-up": TrendingUp,
  building: Building2,
  "graduation-cap": GraduationCap,
  globe: Globe2,
  "clipboard-list": ClipboardList,
  target: Target,
  "file-check": FileCheck2,
  handshake: Handshake,
  brain: Brain,
  code: Code2,
  "message-square": MessageSquareQuote,
  users: Users,
  factory: Factory,
  bot: Bot,
  cloud: Cloud,
  shield: ShieldCheck,
  layers: Layers,
  rocket: Rocket,
  "line-chart": LineChart,
  briefcase: Briefcase,
  cog: Cog,
  landmark: Landmark,
  compass: Compass,
  network: Network,
  "book-open": BookOpen,
  award: Award,
  lightbulb: Lightbulb,
  "file-text": FileText,
  mail: Mail,
  phone: Phone,
  "map-pin": MapPin,
  sparkles: Sparkles,
  "user-check": UserCheck,
  presentation: Presentation,
}

interface LandingIconProps {
  name: LandingIconKey
  className?: string
  strokeWidth?: number
}

export function LandingIcon({ name, className, strokeWidth = 1.9 }: LandingIconProps) {
  const Icon = ICON_MAP[name] ?? Sparkles
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}
