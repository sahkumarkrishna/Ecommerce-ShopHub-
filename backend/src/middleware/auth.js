const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/env');

exports.protect = async (req, res, next) => {
  let token;

  if (req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    if (!req.user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated',
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`,
      });
    }
    next();
  };
};

exports.optionalAuth = async (req, res, next) => {
  let token;

  if (req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      req.user = await User.findById(decoded.id);
    } catch (error) {
      req.user = null;
    }
  }

  next();
};

exports.ownerOrAdmin = (resourceUserField = 'user') => {
  return (req, res, next) => {
    const resourceUserId = req.resource?.[resourceUserField] || req.body[resourceUserField] || req.params[resourceUserField];
    
    if (req.user.role === 'super_admin' || req.user.role === 'admin' || req.user.id.toString() === resourceUserId?.toString()) {
      return next();
    }
    
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this resource',
    });
  };
};

exports.clientOwnsResource = (resourceClientField = 'client') => {
  return (req, res, next) => {
    const resourceClientId = req.resource?.[resourceClientField] || req.body[resourceClientField] || req.params[resourceClientField];
    
    if (req.user.role === 'super_admin' || req.user.role === 'admin' || req.user.id.toString() === resourceClientId?.toString()) {
      return next();
    }
    
    return res.status(403).json({
      success: false,
      message: 'Not authorized - only the client who owns this resource can access it',
    });
  };
};

exports.fsoOwnsResource = (resourceFsoField = 'fieldSalesOfficer') => {
  return (req, res, next) => {
    const resourceFsoId = req.resource?.[resourceFsoField] || req.body[resourceFsoField] || req.params[resourceFsoField];
    
    if (req.user.role === 'super_admin' || req.user.role === 'admin' || req.user.id.toString() === resourceFsoId?.toString()) {
      return next();
    }
    
    return res.status(403).json({
      success: false,
      message: 'Not authorized - only the assigned FSO can access this resource',
    });
  };
};
