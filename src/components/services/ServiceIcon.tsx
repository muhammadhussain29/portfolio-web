import { CodeXml, Languages, Layers, LayoutDashboard, PenTool, Plug, ShieldCheck, type LucideIcon } from "lucide-react";
import type { ServiceIcon as ServiceIconKind } from "@/types";

const ICONS: Record<ServiceIconKind, LucideIcon> = {
  frontend: CodeXml,
  fullstack: Layers,
  dashboard: LayoutDashboard,
  security: ShieldCheck,
  api: Plug,
  design: PenTool,
  language: Languages,
};

export function ServiceIcon({ icon, className }: { icon: ServiceIconKind; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon aria-hidden className={className} />;
}
