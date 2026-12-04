import type { Role, User } from '@/api/types';

export const roleLabels: Record<Role, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  viewer: 'Consulta',
};

export const roleDescriptions: Record<Role, string> = {
  admin: 'Acesso total, inclusive usuários e exclusão de produtos.',
  editor: 'Cadastra produtos, altera valores e movimenta estoque.',
  viewer: 'Apenas consulta produtos, valores e estoque.',
};

export const canEdit = (u: User | null | undefined) => u?.role === 'admin' || u?.role === 'editor';
export const isAdmin = (u: User | null | undefined) => u?.role === 'admin';
