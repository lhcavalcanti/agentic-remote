import { z } from 'zod'
import type { UserInputField, UserInputFieldOption, UserInputFieldValue, UserInputForm } from '../shared/contracts.js'
import { USER_INPUT_ARRAY_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, USER_INPUT_TEXT_LIMIT } from '../shared/contracts.js'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function recordValue(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function userInputFormat(value: unknown): UserInputField['format'] {
  return value === 'email' || value === 'uri' || value === 'date' || value === 'date-time' ? value : undefined
}

function userInputOptions(field: Record<string, unknown>): UserInputFieldOption[] | undefined {
  if (Array.isArray(field.enum)) {
    const names = Array.isArray(field.enumNames)
      ? field.enumNames.map((name) => typeof name === 'string' ? name.trim() : '')
      : []
    return field.enum.flatMap((value, index) =>
      typeof value === 'string' && value.trim()
        ? [{ value: value.trim(), label: names[index] || value.trim() }]
        : [],
    )
  }
  const labeled = Array.isArray(field.oneOf) ? field.oneOf : Array.isArray(field.anyOf) ? field.anyOf : undefined
  return labeled?.flatMap((value) => {
    const option = recordValue(value)
    const key = stringValue(option.const)
    const label = stringValue(option.title)
    return key && label ? [{ value: key, label }] : []
  })
}

export function userInputFormFromSchema(schemaValue: unknown): UserInputForm | undefined {
  const schema = recordValue(schemaValue)
  if ((schema.type !== undefined && schema.type !== 'object') || !isRecord(schema.properties)) return undefined

  const required = new Set(Array.isArray(schema.required)
    ? schema.required.flatMap((name) => typeof name === 'string' && name.trim() ? [name.trim()] : [])
    : [])
  const fields: UserInputField[] = []
  for (const [name, value] of Object.entries(schema.properties)) {
    const field = recordValue(value)
    const type = field.type
    const common = {
      name, title: stringValue(field.title) || name,
      description: stringValue(field.description),
      required: required.has(name),
    }
    if (type === 'string') {
      const options = userInputOptions(field)
      if ((Array.isArray(field.enum) || Array.isArray(field.oneOf)) && !options?.length) return undefined
      const format = userInputFormat(field.format)
      fields.push({
        ...common,
        type,
        ...(typeof field.default === 'string' ? { default: field.default } : {}),
        ...(options ? { options } : {}),
        ...(numberValue(field.minLength) !== undefined ? { minLength: numberValue(field.minLength) } : {}),
        ...(numberValue(field.maxLength) !== undefined ? { maxLength: numberValue(field.maxLength) } : {}),
        ...(format ? { format } : {}),
      })
    } else if (type === 'array') {
      const items = recordValue(field.items)
      const options = userInputOptions(items)
      if ((Array.isArray(items.enum) || Array.isArray(items.anyOf)) && !options?.length) return undefined
      const initial = Array.isArray(field.default) && field.default.every((entry) => typeof entry === 'string')
        ? field.default.map((entry) => entry.trim())
        : undefined
      fields.push({
        ...common,
        type,
        ...(initial ? { default: initial } : {}),
        ...(options ? { options } : {}),
        ...(numberValue(field.minItems) !== undefined ? { minItems: numberValue(field.minItems) } : {}),
        ...(numberValue(field.maxItems) !== undefined ? { maxItems: numberValue(field.maxItems) } : {}),
      })
    } else if (type === 'boolean') {
      fields.push({ ...common, type, ...(typeof field.default === 'boolean' ? { default: field.default } : {}) })
    } else if (type === 'number' || type === 'integer') {
      const initial = numberValue(field.default)
      fields.push({
        ...common,
        type,
        ...(initial !== undefined ? { default: initial } : {}),
        ...(numberValue(field.minimum) !== undefined ? { minimum: numberValue(field.minimum) } : {}),
        ...(numberValue(field.maximum) !== undefined ? { maximum: numberValue(field.maximum) } : {}),
      })
    } else {
      return undefined
    }
  }
  return { fields }
}

const fieldRules: Readonly<Record<UserInputField['type'], readonly string[]>> = {
  string: ['enum', 'enumNames', 'oneOf', 'anyOf', 'format', 'minLength', 'maxLength'],
  array: ['items', 'minItems', 'maxItems'],
  boolean: [],
  number: ['minimum', 'maximum'],
  integer: ['minimum', 'maximum'],
}

const metadata = ['title', 'description', '$comment']
const optionRules = ['enum', 'enumNames', 'oneOf', 'anyOf']

function hasOnlyKeys(record: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(record).every((key) => keys.includes(key))
}

function supportedOptions(raw: Record<string, unknown>, options: UserInputField['options']): boolean {
  const declared = ['enum', 'oneOf', 'anyOf'].filter((key) => Object.hasOwn(raw, key))
  if (declared.length === 0) return true
  if (declared.length !== 1 || !options?.length) return false
  const key = declared[0]
  const values = raw[key]
  if (!Array.isArray(values) || values.length !== options.length ||
      new Set(options.map(({ value }) => value)).size !== options.length) return false
  return values.every((entry, index) => key === 'enum'
    ? entry === options[index].value
    : isRecord(entry) && hasOnlyKeys(entry, ['const', ...metadata]) && entry.const === options[index].value)
}

function validMcpFormat(value: string, format: UserInputField['format']): boolean {
  if (format === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false
    const date = new Date(`${value}T00:00:00Z`)
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  }
  if (format === 'email') return value === value.trim() && z.regexes.html5Email.test(value)
  if (format === 'uri') return !/[\p{White_Space}\p{Cc}]/u.test(value) && URL.canParse(value)
  return true
}

function usableMcpText(field: UserInputField, value: string): boolean {
  if (value.length > USER_INPUT_TEXT_LIMIT || !validMcpFormat(value, field.format)) return false
  if (field.minLength === undefined && field.maxLength === undefined) return true
  const length = Array.from(value).length
  return length >= (field.minLength ?? 0) && length <= (field.maxLength ?? Infinity)
}

function minMcpTextLength(field: UserInputField): number {
  const formatLength = field.format === 'date' ? 10 : field.format === 'email' ? 3 : field.format === 'uri' ? 2 : 1
  return Math.max(field.minLength ?? 0, formatLength)
}

function minimumMcpValueBytes(field: UserInputField): number | undefined {
  if (field.type === 'boolean') return 4
  if (field.type === 'array') {
    const count = field.minItems ?? 0
    if (!count) return 2
    if (!field.required) return undefined
    const sizes = field.options!.map(({ value }) => Buffer.byteLength(JSON.stringify(value))).sort((a, b) => a - b)
    return 2 + count - 1 + sizes.slice(0, count).reduce((sum, size) => sum + size, 0)
  }
  if (!field.required) return undefined
  if (field.type === 'string') {
    if (field.options) return field.options.reduce(
      (min, { value }) => Math.min(min, Buffer.byteLength(JSON.stringify(value))), Infinity,
    )
    return 2 + minMcpTextLength(field)
  }
  return 1
}

function minimumMcpReplyFits(form: UserInputForm): boolean {
  let bytes = Buffer.byteLength(JSON.stringify({ answer: '', wasFreeform: false, values: {} }))
  let separatorBytes = 0
  for (const field of form.fields) {
    const valueBytes = minimumMcpValueBytes(field)
    if (valueBytes === undefined) continue
    bytes += separatorBytes + Buffer.byteLength(JSON.stringify(field.name)) + 1 + valueBytes
    if (bytes > USER_INPUT_REPLY_BODY_LIMIT) return false
    separatorBytes = 1
  }
  return true
}

/** Refuse MCP schemas whose constraints cannot be represented by the existing form. */
export function mcpUserInputFormFromSchema(schema: unknown): UserInputForm | undefined {
  if (!isRecord(schema) || !isRecord(schema.properties)) return undefined
  const properties = schema.properties
  if (
      !hasOnlyKeys(schema, ['type', '$schema', 'properties', 'required', 'additionalProperties', ...metadata]) ||
      (schema.additionalProperties !== undefined && typeof schema.additionalProperties !== 'boolean') ||
      (schema.required !== undefined && (!Array.isArray(schema.required) ||
        !schema.required.every((name) => typeof name === 'string' && name.trim() === name &&
          Object.hasOwn(properties, name))))) return undefined
  const form = userInputFormFromSchema(schema)
  if (!form) return undefined
  for (const field of form.fields) {
    const raw = recordValue(properties[field.name])
    if (!field.name || Object.hasOwn(Object.prototype, field.name) ||
        !hasOnlyKeys(raw, ['type', 'default', ...metadata, ...fieldRules[field.type]])) return undefined
    if (field.type === 'string' && (
      (field.required && field.maxLength === 0) ||
      (field.minLength ?? 0) > USER_INPUT_TEXT_LIMIT ||
      (raw.format !== undefined && (!field.format || field.format === 'date-time')) ||
      !supportedOptions(raw, field.options)
    )) return undefined
    if (field.type === 'array') {
      if (!field.options?.length || !isRecord(raw.items) ||
          (raw.items.type !== undefined && raw.items.type !== 'string') ||
          !hasOnlyKeys(raw.items, ['type', ...metadata, ...optionRules]) ||
          !supportedOptions(raw.items, field.options)) return undefined
    }
    for (const key of ['minLength', 'maxLength', 'minItems', 'maxItems', 'minimum', 'maximum'] as const) {
      if (raw[key] === undefined) continue
      const bound = field[key]
      if (bound === undefined || (key !== 'minimum' && key !== 'maximum' &&
          (!Number.isSafeInteger(bound) || bound < 0))) return undefined
    }
    if (field.options) {
      field.options = field.options.filter(({ value }) => usableMcpText(field, value))
      if (!field.options.length) return undefined
    } else if (field.type === 'string' && field.required && (
      minMcpTextLength(field) > (field.maxLength ?? Infinity) ||
      (field.format === 'date' && minMcpTextLength(field) > 10)
    )) {
      return undefined
    }
    const optionValues = field.options && new Set(field.options.map(({ value }) => value))
    const initial = field.default
    if (typeof initial === 'string' && (
      optionValues ? !optionValues.has(initial) : /[\r\n]/.test(initial) || !usableMcpText(field, initial)
    )) delete field.default
    if (field.type === 'array' && optionValues) {
      field.maxItems = Math.min(field.maxItems ?? USER_INPUT_ARRAY_LIMIT, USER_INPUT_ARRAY_LIMIT, optionValues.size)
      if ((field.minItems ?? 0) > field.maxItems) return undefined
      if (Array.isArray(initial)) {
        const selected = [...new Set(initial.filter((value) => optionValues.has(value)))]
        if (selected.length > 0 && selected.length <= field.maxItems) field.default = selected
        else delete field.default
      }
    }
  }
  return minimumMcpReplyFits(form) ? form : undefined
}

export function validateUserInputForm(
  form: UserInputForm,
  values: Record<string, UserInputFieldValue>,
  { mcp = false }: { mcp?: boolean } = {},
): void {
  const fields = new Map(form.fields.map((field) => [field.name, field]))
  for (const name of Object.keys(values)) {
    if (!fields.has(name)) throw new Error(`Unknown elicitation field: ${name}`)
  }

  for (const field of form.fields) {
    const value = values[field.name]
    if (value === undefined) {
      if (field.required) throw new Error(`Elicitation field is required: ${field.title}`)
      continue
    }
    const options = field.options ? new Set(field.options.map((option) => option.value)) : undefined
    const invalid = () => new Error(`Invalid value for elicitation field: ${field.title}`)
    if (field.type === 'string') {
      if (typeof value !== 'string' || (options && !options.has(value))) throw invalid()
      if (mcp && (value.length > USER_INPUT_TEXT_LIMIT || !validMcpFormat(value, field.format))) throw invalid()
      const length = mcp ? Array.from(value).length : value.length
      if (field.minLength !== undefined && length < field.minLength) throw new Error(`Elicitation field is too short: ${field.title}`)
      if (field.maxLength !== undefined && length > field.maxLength) throw new Error(`Elicitation field is too long: ${field.title}`)
    } else if (field.type === 'array') {
      if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string') ||
          (options && value.some((entry) => !options.has(entry)))) throw invalid()
      if (field.minItems !== undefined && value.length < field.minItems) throw new Error(`Elicitation field has too few values: ${field.title}`)
      if (field.maxItems !== undefined && value.length > field.maxItems) throw new Error(`Elicitation field has too many values: ${field.title}`)
    } else if (field.type === 'boolean') {
      if (typeof value !== 'boolean') throw invalid()
    } else {
      if (typeof value !== 'number' || !Number.isFinite(value) ||
          (field.type === 'integer' && !Number.isInteger(value))) throw invalid()
      if (field.minimum !== undefined && value < field.minimum) throw new Error(`Elicitation value is below minimum: ${field.title}`)
      if (field.maximum !== undefined && value > field.maximum) throw new Error(`Elicitation value is above maximum: ${field.title}`)
    }
  }
}
