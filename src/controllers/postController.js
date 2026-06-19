const postModel = require('../models/postModel');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

/**
 * GET /posts
 * Public route. Supports basic pagination via ?page=&limit=
 */
const getAllPosts = catchAsync(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const offset = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    postModel.getAllPosts({ limit, offset }),
    postModel.countPosts(),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      posts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * GET /posts/:id
 * Public route — fetch a single post by id.
 */
const getPostById = catchAsync(async (req, res) => {
  const post = await postModel.getPostById(req.params.id);
  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }
  res.status(200).json({ status: 'success', data: { post } });
});

/**
 * POST /posts
 * Protected route — creates a post linked to the authenticated user.
 */
const createPost = catchAsync(async (req, res) => {
  const { title, content } = req.body;
  const post = await postModel.createPost({
    title,
    content,
    authorId: req.user.id,
  });
  res.status(201).json({
    status: 'success',
    message: 'Post created successfully.',
    data: { post },
  });
});

/**
 * PUT /posts/:id
 * Protected route — only the post's author may update it.
 */
const updatePost = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;

  const existingPost = await postModel.getPostById(id);
  if (!existingPost) {
    throw new ApiError(404, 'Post not found.');
  }

  if (existingPost.author_id !== req.user.id) {
    throw new ApiError(403, 'You are not allowed to update a post that is not yours.');
  }

  const updated = await postModel.updatePost(id, { title, content });

  res.status(200).json({
    status: 'success',
    message: 'Post updated successfully.',
    data: { post: updated },
  });
});

/**
 * DELETE /posts/:id
 * Protected route — only the post's author may delete it.
 */
const deletePost = catchAsync(async (req, res) => {
  const { id } = req.params;

  const existingPost = await postModel.getPostById(id);
  if (!existingPost) {
    throw new ApiError(404, 'Post not found.');
  }

  if (existingPost.author_id !== req.user.id) {
    throw new ApiError(403, 'You are not allowed to delete a post that is not yours.');
  }

  await postModel.deletePost(id);

  res.status(200).json({
    status: 'success',
    message: 'Post deleted successfully.',
  });
});

module.exports = {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
};
