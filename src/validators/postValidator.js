const { z } = require('zod');

const createPostSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title cannot be empty')
    .max(255, 'Title must be at most 255 characters long'),
  content: z
    .string({ required_error: 'Content is required' })
    .trim()
    .min(1, 'Content cannot be empty'),
});

// Same rules for update; kept as a separate schema so the two can
// diverge later (e.g. partial updates) without touching create logic.
const updatePostSchema = createPostSchema;

const postIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, 'Post id must be a positive integer')
    .transform(Number),
});

module.exports = { createPostSchema, updatePostSchema, postIdParamSchema };
