/**
 * Validador mínimo de JSON Schema para os testes (type, enum, pattern, minLength,
 * required, properties, additionalProperties, items, minItems, maxItems, $ref local).
 * Cobre só o que contracts/content.schema.json usa, para não adicionar dependência.
 */

const typeOf = value => (Array.isArray(value) ? "array" : value === null ? "null" : typeof value);

export const validate = (schema, value, root = schema, path = "$") => {
  if (schema.$ref) return validate(root.$defs[schema.$ref.replace("#/$defs/", "")], value, root, path);
  const errors = [];
  const fail = message => errors.push(`${path}: ${message}`);
  if (schema.type && typeOf(value) !== schema.type) return [`${path}: esperado ${schema.type}, veio ${typeOf(value)}`];
  if (schema.enum && !schema.enum.includes(value)) fail(`valor fora de ${JSON.stringify(schema.enum)}`);
  if (typeof value === "string") {
    if (schema.minLength && value.length < schema.minLength) fail("texto vazio");
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail(`não bate com ${schema.pattern}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems && value.length < schema.minItems) fail(`menos de ${schema.minItems} itens`);
    if (schema.maxItems && value.length > schema.maxItems) fail(`mais de ${schema.maxItems} itens`);
    if (schema.items) value.forEach((item, index) => errors.push(...validate(schema.items, item, root, `${path}[${index}]`)));
  }
  if (typeOf(value) === "object") {
    for (const key of schema.required || []) if (!(key in value)) fail(`falta "${key}"`);
    for (const [key, child] of Object.entries(value)) {
      const rule = schema.properties && schema.properties[key];
      if (rule) errors.push(...validate(rule, child, root, `${path}.${key}`));
      else if (schema.additionalProperties === false) fail(`campo desconhecido "${key}"`);
    }
  }
  return errors;
};
