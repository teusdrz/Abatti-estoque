import { LayoutDashboard, Package, ReceiptText, Tags, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Painel', shortLabel: 'Painel', icon: LayoutDashboard, end: true },
  { to: '/produtos', label: 'Produtos', shortLabel: 'Produtos', icon: Package },
  { to: '/valores', label: 'Tabela de valores', shortLabel: 'Valores', icon: ReceiptText },
  { to: '/categorias', label: 'Categorias', shortLabel: 'Categorias', icon: Tags },
  { to: '/usuarios', label: 'Usuários', shortLabel: 'Usuários', icon: Users, adminOnly: true },
];
