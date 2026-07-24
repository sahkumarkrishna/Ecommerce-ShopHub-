const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { directChatValidation, groupChatValidation, supportChatValidation, messageValidation, updateChatValidation, addParticipantsValidation } = require('../validators/chatValidator');

// All routes require authentication
router.use(protect);

// Chat list and unread count
router.get('/', chatController.getChats);
router.get('/unread-count', chatController.getUnreadCount);

// Direct chat
router.post('/direct', directChatValidation, validate, chatController.createDirectChat);

// Group chat
router.post('/group', authorize('client', 'admin'), groupChatValidation, validate, chatController.createGroupChat);

// Support chat
router.post('/support', supportChatValidation, validate, chatController.createSupportChat);

// Single chat operations
router.get('/:id', chatController.getChat);
router.put('/:id', updateChatValidation, validate, chatController.updateChat);
router.put('/:id/close', chatController.closeChat);
router.put('/:id/reopen', chatController.reopenChat);
router.delete('/:id', chatController.deleteChat);

// Messages
router.post('/:id/messages', messageValidation, validate, chatController.sendMessage);
router.put('/:id/read', chatController.markAsRead);
router.get('/:id/search', chatController.searchMessages);

// Group chat participants
router.post('/:id/participants', addParticipantsValidation, validate, chatController.addParticipants);
router.delete('/:id/participants/:participantId', chatController.removeParticipant);

module.exports = router;
