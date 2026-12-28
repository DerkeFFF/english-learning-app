import {
  Apple,
  Briefcase,
  Clock,
  Globe2,
  GraduationCap,
  Heart,
  Home,
  Layers,
  Link2,
  MapPin,
  MessageCircle,
  Mic,
  Microscope,
  PenLine,
  Plane,
  Sparkles,
  Sun,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const MODULE_ICONS: Record<string, LucideIcon> = {
  Sparkles,
  Users,
  Apple,
  Home,
  MapPin,
  Zap,
  Clock,
  Sun,
  Briefcase,
  Plane,
  Heart,
  Layers,
  MessageCircle,
  Globe2,
  GraduationCap,
  Microscope,
  PenLine,
  Mic,
  Link2,
  Target,
};

export function ModuleIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = MODULE_ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} />;
}
