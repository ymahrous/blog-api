const { ZodError } = require('zod');

/**
 * Wraps a Zod schema into Express middleware.
 * `source` controls which part of the request gets validated/replaced
 * with the parsed (and possibly transformed/trimmed) data.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors,
        });
      }
      next(err);
    }
  };
}

module.exports = validate;
