const { body } = require('express-validator');

exports.directChatValidation = [
  body('participantId').isMongoId().withMessage('Valid participant ID required'),
];

exports.groupChatValidation = [
  body('name').trim().notEmpty().withMessage('Group name is required'),
  body('participantIds').isArray({ min: 2 }).withMessage('At least 2 participants required'),
  body('participantIds.*').isMongoId().withMessage('Valid participant IDs required'),
  body('description').optional().isString(),
];

exports.supportChatValidation = [
  body('subject').optional().isString(),
  body('initialMessage').optional().isString(),
  body('relatedOrderId').optional().isMongoId().withMessage('Valid order ID required'),
  body('relatedCustomerId').optional().isMongoId().withMessage('Valid customer ID required'),
];

exports.messageValidation = [
  body('content').optional().isString(),
  body('type').optional().isIn(['text', 'image', 'file', 'system', 'order', 'product']).withMessage('Invalid message type'),
  body('attachments').optional().isArray().withMessage('Attachments must be an array'),
  body('replyTo').optional().isMongoId().withMessage('Valid reply message ID required'),
];

exports.updateChatValidation = [
  body('name').optional().isString(),
  body('description').optional().isString(),
  body('settings').optional().isObject().withMessage('Settings must be an object'),
];

exports.addParticipantsValidation = [
  body('participantIds').isArray({ min: 1 }).withMessage('Participant IDs array required'),
  body('participantIds.*').isMongoId().withMessage('Valid participant IDs required'),
];
