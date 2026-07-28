/**
 * Zod validation middleware factory.
 * @param {import('zod').ZodSchema} schema
 * @param {'body'|'query'|'params'} source
 */
function validateZod(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error?.issues || [];
      console.error(`[Zod Validation] ${req.method} ${req.originalUrl}`, JSON.stringify(issues, null, 2));
      const formattedErrors = issues.map(err => ({
        field: err.path.join('.'),
        message: err.message,
        value: err.path.length > 0 ? err.path.reduce((obj, key) => obj?.[key], req[source]) : undefined,
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formattedErrors,
      });
    }
    req[source] = result.data;
    next();
  };
}

module.exports = { validateZod };
