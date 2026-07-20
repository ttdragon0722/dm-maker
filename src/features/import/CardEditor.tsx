import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDmStore } from '@/store/dm-store'
import type { Property, PropertyCardBlock } from '@/domain/types'

interface FieldDef {
  key: keyof Pick<Property, 'name' | 'address' | 'code' | 'propertyType' | 'displayNo'>
  label: string
}

const TEXT_FIELDS: FieldDef[] = [
  { key: 'displayNo', label: '編號' },
  { key: 'code', label: '物件編號' },
  { key: 'name', label: '物件名稱' },
  { key: 'address', label: '地址' },
  { key: 'propertyType', label: '型態' }
]

interface NumberFieldDef {
  key: keyof Pick<Property, 'priceOld' | 'priceNew' | 'sizePing'>
  label: string
}

const NUMBER_FIELDS: NumberFieldDef[] = [
  { key: 'priceOld', label: '原開價（萬）' },
  { key: 'priceNew', label: '新開價（萬）' },
  { key: 'sizePing', label: '坪數' }
]

export function CardEditor({ block }: { block: PropertyCardBlock }) {
  const updateCard = useDmStore((s) => s.updateCard)

  return (
    <div className="flex flex-col gap-2.5">
      {TEXT_FIELDS.map((field) => (
        <div key={field.key} className="flex flex-col gap-1">
          <Label htmlFor={`${block.id}-${field.key}`} className="text-xs text-muted-foreground">
            {field.label}
          </Label>
          <Input
            id={`${block.id}-${field.key}`}
            className="h-8"
            value={block.property[field.key]}
            onChange={(e) => updateCard(block.id, { [field.key]: e.target.value })}
          />
        </div>
      ))}
      <div className="grid grid-cols-3 gap-1.5">
        {NUMBER_FIELDS.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <Label htmlFor={`${block.id}-${field.key}`} className="text-xs text-muted-foreground">
              {field.label}
            </Label>
            <Input
              id={`${block.id}-${field.key}`}
              className="h-8"
              type="number"
              step="any"
              value={block.property[field.key]}
              onChange={(e) => {
                const value = Number(e.target.value)
                if (!Number.isNaN(value)) updateCard(block.id, { [field.key]: value })
              }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
