import { Badge } from '@/components/ui/badge'

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Activo', className: 'bg-green-100 text-green-800 border-green-200' },
  PAUSED: { label: 'Pausado', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  DELETED: { label: 'Eliminado', className: 'bg-red-100 text-red-800 border-red-200' },
  ARCHIVED: { label: 'Archivado', className: 'bg-gray-100 text-gray-600 border-gray-200' },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status] || { label: status, className: '' }
  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  )
}
