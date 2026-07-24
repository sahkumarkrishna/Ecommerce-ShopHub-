const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Chat = require('../../../models/Chat');
const User = require('../../../models/User');
const { createNotification } = require('../controllers/notificationController');

// @desc    Get all chats for user
// @route   GET /api/v1/chats
// @access  Private
exports.getChats = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, status } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let whereClause = 'cp.user_id = ? AND cp.isActive = TRUE';
  const params = [req.user.id];

  if (type) {
    whereClause += ' AND c.type = ?';
    params.push(type);
  }

  if (status) {
    whereClause += ' AND c.status = ?';
    params.push(status);
  }

  const countResult = await Chat.pool.query(
    `SELECT COUNT(*) as count FROM chats c
     JOIN chat_participants cp ON c.id = cp.chat_id
     WHERE ${whereClause}`,
    params
  );
  const total = countResult[0][0].count;

  const [chats] = await Chat.pool.query(
    `SELECT c.* FROM chats c
     JOIN chat_participants cp ON c.id = cp.chat_id
     WHERE ${whereClause}
     ORDER BY c.updated_at DESC
     LIMIT ${limitNum} OFFSET ${offset}`,
    params
  );

  const chatsWithUnread = [];
  for (const chat of chats) {
    const participants = await Chat.getParticipants(chat.id);
    const currentUserParticipant = participants.find(p => p.user_id === req.user.id);
    const unreadCount = currentUserParticipant ? currentUserParticipant.unreadCount : 0;

    chatsWithUnread.push({
      ...chat,
      participants: participants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
        role: p.role,
        isActive: p.isActive,
        unreadCount: p.unreadCount,
        lastReadAt: p.lastReadAt,
      })),
      unreadCount,
    });
  }

  res.status(200).json({
    success: true,
    count: chatsWithUnread.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: chatsWithUnread,
  });
});

// @desc    Get single chat
// @route   GET /api/v1/chats/:id
// @access  Private
exports.getChat = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participants = await Chat.getParticipants(chat.id);
  const messages = await Chat.getMessages(chat.id);

  const unreadMessages = messages.filter(
    msg => !msg.sender_id || !participants.some(p => p.user_id === req.user.id && msg.sender_id !== req.user.id)
  );

  if (unreadMessages.length > 0) {
    await Chat.markAsRead(chat.id, req.user.id);
  }

  res.status(200).json({
    success: true,
    data: {
      ...chat,
      participants: participants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar, phone: p.phone },
        role: p.role,
        isActive: p.isActive,
        unreadCount: p.unreadCount,
        lastReadAt: p.lastReadAt,
      })),
      messages: messages.map(m => ({
        id: m.id,
        sender: { id: m.sender_id, name: m.senderName, avatar: m.senderAvatar },
        content: m.content,
        type: m.type,
        attachments: typeof m.attachments === 'string' ? JSON.parse(m.attachments) : m.attachments,
        createdAt: m.created_at,
      })),
    },
  });
});

// @desc    Create or get direct chat
// @route   POST /api/v1/chats/direct
// @access  Private
exports.createDirectChat = asyncHandler(async (req, res, next) => {
  const { participantId } = req.body;

  if (!participantId) {
    return next(new ErrorResponse('Participant ID is required', 400));
  }

  const participant = await User.findById(participantId);
  if (!participant) {
    return next(new ErrorResponse('Participant not found', 404));
  }

  const chat = await Chat.getOrCreateDirectChat(req.user.id, participantId);

  const participants = await Chat.getParticipants(chat.id);

  res.status(201).json({
    success: true,
    data: {
      ...chat,
      participants: participants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
        role: p.role,
        isActive: p.isActive,
      })),
    },
  });
});

// @desc    Create group chat
// @route   POST /api/v1/chats/group
// @access  Private (Client)
exports.createGroupChat = asyncHandler(async (req, res, next) => {
  const { name, participantIds, description } = req.body;

  if (!name || !participantIds || !Array.isArray(participantIds) || participantIds.length < 2) {
    return next(new ErrorResponse('Name and at least 2 participants required', 400));
  }

  const participantChecks = await User.find({ id: participantIds });
  if (participantChecks.length !== participantIds.length) {
    return next(new ErrorResponse('One or more participants not found', 404));
  }

  const allParticipantIds = [...new Set([...participantIds, req.user.id])];

  const conn = await Chat.pool.getConnection();
  try {
    await conn.beginTransaction();

    const [chatResult] = await conn.query(
      'INSERT INTO chats (type, title, description, createdBy_id) VALUES (?, ?, ?, ?)',
      ['group', name, description || null, req.user.id]
    );
    const chatId = chatResult.insertId;

    const participantValues = allParticipantIds.map(id => [chatId, id, id === req.user.id ? 'admin' : 'fso']);
    await conn.query(
      'INSERT INTO chat_participants (chat_id, user_id, role) VALUES ?',
      [participantValues]
    );

    await conn.commit();

    const chat = await Chat.findById(chatId);
    const participants = await Chat.getParticipants(chatId);

    res.status(201).json({
      success: true,
      data: {
        ...chat,
        participants: participants.map(p => ({
          user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
          role: p.role,
          isActive: p.isActive,
        })),
      },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// @desc    Create support chat
// @route   POST /api/v1/chats/support
// @access  Private
exports.createSupportChat = asyncHandler(async (req, res, next) => {
  const { subject, initialMessage, relatedOrderId, relatedCustomerId } = req.body;

  const supportUsers = await User.find({ role: 'admin' });
  const superAdmins = await User.find({ role: 'super_admin' });
  const allSupportUsers = [...supportUsers, ...superAdmins];

  if (allSupportUsers.length === 0) {
    return next(new ErrorResponse('No support staff available', 503));
  }

  const participantIds = [req.user.id, ...allSupportUsers.map(u => u.id)];

  const conn = await Chat.pool.getConnection();
  try {
    await conn.beginTransaction();

    const [chatResult] = await conn.query(
      'INSERT INTO chats (type, title, createdBy_id, order_id, customer_id, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        'support',
        subject || 'Support Request',
        req.user.id,
        relatedOrderId || null,
        relatedCustomerId || null,
        'active',
        'medium',
      ]
    );
    const chatId = chatResult.insertId;

    const participantValues = participantIds.map(id => [chatId, id, id === req.user.id ? 'client' : 'admin']);
    await conn.query(
      'INSERT INTO chat_participants (chat_id, user_id, role) VALUES ?',
      [participantValues]
    );

    if (initialMessage) {
      await conn.query(
        'INSERT INTO chat_messages (chat_id, sender_id, content, type) VALUES (?, ?, ?, ?)',
        [chatId, req.user.id, initialMessage, 'text']
      );

      await conn.query(
        'UPDATE chats SET lastMessage_content = ?, lastMessage_sender_id = ?, lastMessage_type = ?, lastMessage_createdAt = NOW() WHERE id = ?',
        [initialMessage.substring(0, 100), req.user.id, 'text', chatId]
      );

      await conn.query(
        'UPDATE chat_participants SET unreadCount = unreadCount + 1 WHERE chat_id = ? AND user_id != ?',
        [chatId, req.user.id]
      );
    }

    await conn.commit();

    const chat = await Chat.findById(chatId);
    const participants = await Chat.getParticipants(chatId);

    res.status(201).json({
      success: true,
      data: {
        ...chat,
        participants: participants.map(p => ({
          user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
          role: p.role,
          isActive: p.isActive,
        })),
      },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// @desc    Send message
// @route   POST /api/v1/chats/:id/messages
// @access  Private
exports.sendMessage = asyncHandler(async (req, res, next) => {
  const { content, type = 'text', attachments, replyTo } = req.body;

  if (!content && (!attachments || attachments.length === 0)) {
    return next(new ErrorResponse('Message content or attachment required', 400));
  }

  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.status === 'closed') {
    return next(new ErrorResponse('Cannot send messages to closed chat', 400));
  }

  if (chat.type === 'group' && chat.settings?.onlyAdminsCanPost) {
    const settings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : chat.settings;
    if (settings?.onlyAdminsCanPost) {
      const adminCheck = await Chat.pool.query(
        'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND role = ?',
        [chat.id, req.user.id, 'admin']
      );
      if (adminCheck[0].length === 0 && chat.createdBy_id !== req.user.id) {
        return next(new ErrorResponse('Only admins can post in this group', 403));
      }
    }
  }

  const newMessage = await Chat.addMessage(chat.id, req.user.id, content || '', {
    type,
    attachments,
    replyTo,
  });

  const senderInfo = await User.findById(req.user.id);

  const chatParticipants = await Chat.getParticipants(chat.id);

  chatParticipants.forEach(participant => {
    if (participant.user_id !== req.user.id && participant.isActive) {
      createNotification({
        recipient: participant.user_id,
        sender: req.user.id,
        type: 'new_message',
        title: 'New Message',
        message: `${senderInfo.name}: ${content ? content.substring(0, 100) : 'Sent an attachment'}`,
        data: { chatId: chat.id, messageId: newMessage.id },
        link: `/chats/${chat.id}`,
      }).catch(() => {});
    }
  });

  res.status(201).json({
    success: true,
    data: {
      id: newMessage.id,
      sender: { id: senderInfo.id, name: senderInfo.name, avatar: senderInfo.avatar, role: senderInfo.role },
      content: newMessage.content,
      type: newMessage.type,
      createdAt: new Date(),
    },
  });
});

// @desc    Mark messages as read
// @route   PUT /api/v1/chats/:id/read
// @access  Private
exports.markAsRead = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  await Chat.markAsRead(chat.id, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Messages marked as read',
  });
});

// @desc    Update chat settings
// @route   PUT /api/v1/chats/:id
// @access  Private (Chat creator/admin)
exports.updateChat = asyncHandler(async (req, res, next) => {
  const { name, description, settings } = req.body;

  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type === 'group') {
    const chatSettings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : chat.settings;
    const isAdmin = chatSettings?.admins?.some(a => a === req.user.id);
    const isCreator = chat.createdBy_id === req.user.id;
    if (!isAdmin && !isCreator) {
      return next(new ErrorResponse('Not authorized to update this chat', 403));
    }
  }

  const updateData = {};
  if (name) updateData.title = name;
  if (description) updateData.description = description;
  if (settings) {
    const currentSettings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : (chat.settings || {});
    updateData.settings = { ...currentSettings, ...settings };
  }

  if (Object.keys(updateData).length > 0) {
    await Chat.update(chat.id, updateData);
  }

  const updatedChat = await Chat.findById(chat.id);
  const participants = await Chat.getParticipants(chat.id);

  res.status(200).json({
    success: true,
    data: {
      ...updatedChat,
      participants: participants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
        role: p.role,
        isActive: p.isActive,
      })),
    },
  });
});

// @desc    Add participants to group chat
// @route   POST /api/v1/chats/:id/participants
// @access  Private (Group admin)
exports.addParticipants = asyncHandler(async (req, res, next) => {
  const { participantIds } = req.body;

  if (!participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
    return next(new ErrorResponse('Participant IDs required', 400));
  }

  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type !== 'group') {
    return next(new ErrorResponse('Can only add participants to group chats', 400));
  }

  const chatSettings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : chat.settings;
  const isAdmin = chatSettings?.admins?.some(a => a === req.user.id);
  const isCreator = chat.createdBy_id === req.user.id;
  if (!isAdmin && !isCreator && chatSettings?.onlyAdminsCanAddParticipants) {
    return next(new ErrorResponse('Only admins can add participants', 403));
  }

  const participantChecks = await User.find({ id: participantIds });
  if (participantChecks.length !== participantIds.length) {
    return next(new ErrorResponse('One or more participants not found', 404));
  }

  const existingParticipants = await Chat.getParticipants(chat.id);
  const existingIds = existingParticipants.map(p => p.user_id);
  const newParticipantIds = participantIds.filter(id => !existingIds.includes(id));

  if (newParticipantIds.length > 0) {
    const participantValues = newParticipantIds.map(id => [chat.id, id, 'fso']);
    await Chat.pool.query(
      'INSERT INTO chat_participants (chat_id, user_id, role) VALUES ?',
      [participantValues]
    );
  }

  const updatedParticipants = await Chat.getParticipants(chat.id);

  res.status(200).json({
    success: true,
    data: {
      ...chat,
      participants: updatedParticipants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
        role: p.role,
        isActive: p.isActive,
      })),
    },
  });
});

// @desc    Remove participant from group chat
// @route   DELETE /api/v1/chats/:id/participants/:participantId
// @access  Private (Group admin or self)
exports.removeParticipant = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type !== 'group') {
    return next(new ErrorResponse('Can only remove participants from group chats', 400));
  }

  const participantId = req.params.participantId;
  const isSelf = String(participantId) === String(req.user.id);
  const chatSettings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : chat.settings;
  const isAdmin = chatSettings?.admins?.some(a => a === req.user.id);
  const isCreator = chat.createdBy_id === req.user.id;

  if (!isSelf && !isAdmin && !isCreator) {
    return next(new ErrorResponse('Not authorized to remove this participant', 403));
  }

  if (String(participantId) === String(chat.createdBy_id)) {
    return next(new ErrorResponse('Cannot remove group creator', 400));
  }

  await Chat.pool.query(
    'UPDATE chat_participants SET isActive = FALSE WHERE chat_id = ? AND user_id = ?',
    [chat.id, participantId]
  );

  if (chatSettings?.admins) {
    const updatedAdmins = chatSettings.admins.filter(a => a !== participantId);
    await Chat.update(chat.id, { settings: { ...chatSettings, admins: updatedAdmins } });
  }

  const updatedParticipants = await Chat.getParticipants(chat.id);

  res.status(200).json({
    success: true,
    data: {
      ...chat,
      participants: updatedParticipants.map(p => ({
        user: { id: p.user_id, name: p.name, email: p.email, role: p.role, avatar: p.avatar },
        role: p.role,
        isActive: p.isActive,
      })),
    },
  });
});

// @desc    Close/Archive chat
// @route   PUT /api/v1/chats/:id/close
// @access  Private
exports.closeChat = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type === 'support') {
    const isClient = chat.createdBy_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isClient && !isAdmin) {
      return next(new ErrorResponse('Not authorized to close this chat', 403));
    }
  }

  await Chat.update(chat.id, {
    status: 'closed',
    closedBy_id: req.user.id,
    closedAt: new Date(),
  });

  const updatedChat = await Chat.findById(chat.id);

  res.status(200).json({
    success: true,
    message: 'Chat closed',
    data: updatedChat,
  });
});

// @desc    Reopen chat
// @route   PUT /api/v1/chats/:id/reopen
// @access  Private
exports.reopenChat = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type === 'support') {
    const isClient = chat.createdBy_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isClient && !isAdmin) {
      return next(new ErrorResponse('Not authorized to reopen this chat', 403));
    }
  }

  await Chat.update(chat.id, { status: 'active' });
  const updatedChat = await Chat.findById(chat.id);

  res.status(200).json({
    success: true,
    message: 'Chat reopened',
    data: updatedChat,
  });
});

// @desc    Delete chat (for user)
// @route   DELETE /api/v1/chats/:id
// @access  Private
exports.deleteChat = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  if (chat.type === 'direct') {
    await Chat.pool.query(
      'UPDATE chat_participants SET isActive = FALSE WHERE chat_id = ? AND user_id = ?',
      [chat.id, req.user.id]
    );

    const remainingParticipants = await Chat.pool.query(
      'SELECT COUNT(*) as count FROM chat_participants WHERE chat_id = ? AND isActive = TRUE',
      [chat.id]
    );

    if (remainingParticipants[0][0].count === 0) {
      await Chat.delete(chat.id);
      return res.status(200).json({
        success: true,
        message: 'Chat deleted',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Left chat',
    });
  }

  await Chat.pool.query(
    'UPDATE chat_participants SET isActive = FALSE WHERE chat_id = ? AND user_id = ?',
    [chat.id, req.user.id]
  );

  const chatSettings = typeof chat.settings === 'string' ? JSON.parse(chat.settings) : chat.settings;
  if (chatSettings?.admins) {
    const updatedAdmins = chatSettings.admins.filter(a => a !== req.user.id);
    await Chat.update(chat.id, { settings: { ...chatSettings, admins: updatedAdmins } });
  }

  res.status(200).json({
    success: true,
    message: 'Left chat',
  });
});

// @desc    Get unread message count
// @route   GET /api/v1/chats/unread-count
// @access  Private
exports.getUnreadCount = asyncHandler(async (req, res, next) => {
  const [chats] = await Chat.pool.query(
    `SELECT c.id, cp.unreadCount FROM chats c
     JOIN chat_participants cp ON c.id = cp.chat_id
     WHERE cp.user_id = ? AND cp.isActive = TRUE AND c.status != 'closed'`,
    [req.user.id]
  );

  let totalUnread = 0;
  chats.forEach(chat => {
    totalUnread += chat.unreadCount || 0;
  });

  res.status(200).json({
    success: true,
    data: { totalUnread },
  });
});

// @desc    Search messages
// @route   GET /api/v1/chats/:id/search
// @access  Private
exports.searchMessages = asyncHandler(async (req, res, next) => {
  const { q, page = 1, limit = 20 } = req.query;

  if (!q) {
    return next(new ErrorResponse('Search query required', 400));
  }

  const chat = await Chat.findById(req.params.id);
  if (!chat) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const participantCheck = await Chat.pool.query(
    'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
    [chat.id, req.user.id]
  );
  if (participantCheck[0].length === 0) {
    return next(new ErrorResponse('Chat not found', 404));
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [messages] = await Chat.pool.query(
    `SELECT cm.*, u.name as senderName, u.avatar as senderAvatar
     FROM chat_messages cm
     JOIN users u ON cm.sender_id = u.id
     WHERE cm.chat_id = ? AND cm.content LIKE ?
     ORDER BY cm.created_at DESC
     LIMIT ? OFFSET ?`,
    [chat.id, `%${q}%`, limitNum, offset]
  );

  res.status(200).json({
    success: true,
    count: messages.length,
    data: messages.map(m => ({
      id: m.id,
      sender: { id: m.sender_id, name: m.senderName, avatar: m.senderAvatar },
      content: m.content,
      type: m.type,
      createdAt: m.created_at,
    })),
  });
});
