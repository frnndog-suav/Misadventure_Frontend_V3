import { z } from 'zod'
import { durationSchema } from '../../api/effects'

export function initialValue(schema: z.ZodType): unknown {
  if (schema instanceof z.ZodLiteral) return schema.value
  if (schema instanceof z.ZodArray) return []
  if (schema instanceof z.ZodNumber) return 1
  if (schema instanceof z.ZodEnum) return schema.options[0]
  if (schema instanceof z.ZodObject)
    return Object.fromEntries(
      Object.entries<z.ZodType>(schema.shape).map(([key, field]) => [
        key,
        initialValue(field),
      ]),
    )
  if (schema instanceof z.ZodRecord) return {}
  if (schema instanceof z.ZodBoolean) return false
  if (schema instanceof z.ZodString) return ''
  if (schema instanceof z.ZodUnion) {
    if (schema.options.some((option) => option instanceof z.ZodNull))
      return null
    if (schema === durationSchema) return { kind: 'immediate' }
    if (schema.options[0] instanceof z.ZodNumber) return 0
  }
  return undefined
}
