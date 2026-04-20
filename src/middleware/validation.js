import validator from 'validator';

const RESERVED_USERNAMES = [
  'admin', 'administrator', 'root', 'superuser', 'sysadmin', 'system',
  'mod', 'moderator', 'manager', 'staff', 'support', 'help', 'info',
  'null', 'undefined', 'anonymous', 'guest', 'user', 'users', 'test',
  'api', 'www', 'mail', 'email', 'noreply', 'no-reply', 'postmaster',
  'tech', 'dev', 'developer', 'master', 'owner', 'bot', 'service',
  'security', 'official', 'currenty', 'currenty_admin', 'currenty_bot'
];

const isReservedUsername = (username) => {
  const lower = username.toLowerCase().trim();
  return RESERVED_USERNAMES.includes(lower);
};

export const validateEmail = (req, res, next) => {
  const { email } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Email is required' });
  }

  if (!validator.isEmail(email.trim())) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  req.body.email = validator.normalizeEmail(email.trim());
  next();
};

export const validateLoginIdentifier = (req, res, next) => {
  const { email, username } = req.body;

  if (!email && !username) {
    return res.status(400).json({ error: 'Email or username is required' });
  }

  if (email) {
    if (typeof email !== 'string' || !validator.isEmail(email.trim())) {
      return res.status(400).json({ error: 'Invalid email address' });
    }
    req.body.email = validator.normalizeEmail(email.trim());
  }

  if (username && typeof username !== 'string') {
    return res.status(400).json({ error: 'Invalid username' });
  }

  next();
};

export const validatePassword = (req, res, next) => {
  const { password } = req.body;

  if (!password || typeof password !== 'string') {
    return res.status(400).json({ error: 'Password is required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long' });
  }

  if (password.length > 128) {
    return res.status(400).json({ error: 'Password must not exceed 128 characters' });
  }

  if (!/[A-Z]/.test(password)) {
    return res.status(400).json({ error: 'Password must contain at least one uppercase letter' });
  }

  if (!/[0-9]/.test(password)) {
    return res.status(400).json({ error: 'Password must contain at least one digit' });
  }

  next();
};

export const validateRegisterUsername = (req, res, next) => {
  const { email } = req.body;

  if (email) {
    const localPart = email.split('@')[0];
    if (isReservedUsername(localPart)) {
      return res.status(400).json({ error: 'This username is reserved and cannot be used' });
    }
  }

  next();
};

export const validateCurrencyCode = (req, res, next) => {
  const { currency } = req.params;

  if (!currency || !/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({
      error: 'Invalid currency code. Must be 3 uppercase letters (e.g., EUR, USD)'
    });
  }

  next();
};

export const validateDateParam = (req, res, next) => {
  const { date } = req.query;

  if (date) {
    if (typeof date !== 'string' || !validator.isDate(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }
  }

  next();
};

export const validateResetToken = (req, res, next) => {
  const { token } = req.body;

  if (!token || typeof token !== 'string' || token.length !== 64) {
    return res.status(400).json({
      success: false,
      error: 'Invalid reset token format'
    });
  }

  if (!/^[0-9a-f]{64}$/.test(token)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid reset token format'
    });
  }

  next();
};
