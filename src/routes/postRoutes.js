const express = require('express');
const postController = require('../controllers/postController');
const authenticate = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validate');
const {
  createPostSchema,
  updatePostSchema,
  postIdParamSchema,
} = require('../validators/postValidator');

const router = express.Router();

// Public routes
router.get('/', postController.getAllPosts);
router.get('/:id', validate(postIdParamSchema, 'params'), postController.getPostById);

// Protected routes — require a valid JWT
router.post('/', authenticate, validate(createPostSchema), postController.createPost);
router.put(
  '/:id',
  authenticate,
  validate(postIdParamSchema, 'params'),
  validate(updatePostSchema),
  postController.updatePost
);
router.delete(
  '/:id',
  authenticate,
  validate(postIdParamSchema, 'params'),
  postController.deletePost
);

module.exports = router;
