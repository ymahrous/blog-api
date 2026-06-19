const bcrypt = require('bcryptjs');
const { createUser, findUserByEmail } = require('../models/userModel');
const { signToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

const SALT_ROUNDS = 12;

/**
 * POST /auth/register
 * Creates a new user with a bcrypt-hashed password and returns a JWT
 * so the client can be logged in immediately after signup.
 */
const register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await createUser({ name, email, hashedPassword });

  const token = signToken({ id: user.id, email: user.email });

  res.status(201).json({
    status: 'success',
    message: 'User registered successfully.',
    data: { user, token },
  });
});

/**
 * POST /auth/login
 * Verifies credentials and returns a fresh JWT on success.
 */
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await findUserByEmail(email);
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken({ id: user.id, email: user.email });

  // Strip the password hash before sending the user back
  const { password: _omit, ...safeUser } = user;

  res.status(200).json({
    status: 'success',
    message: 'Logged in successfully.',
    data: { user: safeUser, token },
  });
});

module.exports = { register, login };
