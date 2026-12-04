import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass className="size-5" />}
      title="Página não encontrada"
      description="O endereço pode ter mudado ou o item foi removido."
      action={<Link to="/produtos"><Button variant="secondary">Ir para produtos</Button></Link>}
    />
  );
}
