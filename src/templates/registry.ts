import type { DmTemplate } from './types'
import { weeklyDealTemplate } from './weekly-deal'

const templates: Record<string, DmTemplate> = {
  [weeklyDealTemplate.id]: weeklyDealTemplate
}

export function getTemplate(templateId: string): DmTemplate {
  return templates[templateId] ?? weeklyDealTemplate
}

export function listTemplates(): DmTemplate[] {
  return Object.values(templates)
}
