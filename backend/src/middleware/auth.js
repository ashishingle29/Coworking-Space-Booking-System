const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: {
        message: 'Authentication token missing or malformed',
        code: 'UNAUTHORIZED',
      },
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'access_secret_fallback');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      error: {
        message: 'Invalid or expired access token',
        code: 'UNAUTHORIZED',
      },
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          message: 'You do not have permission to perform this action',
          code: 'FORBIDDEN',
        },
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
