const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Chat = require('../models/Chat');
const config = require('../config/env');

const onlineUsers = new Map();

const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.user.id})`);

    onlineUsers.set(socket.user.id.toString(), {
      userId: socket.user.id,
      socketId: socket.id,
      user: socket.user,
    });

    io.emit('online_users', Array.from(onlineUsers.values()).map(u => u.userId));

    socket.on('join_chat', async (data) => {
      try {
        const chatId = typeof data === 'string' ? data : data?.chatId;
        if (!chatId) return;

        const chat = await Chat.findById(chatId);
        if (!chat) return;

        const participantCheck = await Chat.pool.query(
          'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
          [chatId, socket.user.id]
        );

        if (participantCheck[0].length > 0) {
          socket.join(chatId);
          socket.emit('joined_chat', { chatId });
        }
      } catch (err) {
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    socket.on('leave_chat', (data) => {
      const chatId = typeof data === 'string' ? data : data?.chatId;
      if (!chatId) return;
      socket.leave(chatId);
      socket.emit('left_chat', { chatId });
    });

    socket.on('send_message', async (data) => {
      try {
        const { chatId, content, type = 'text', attachments, reference } = data;

        const chat = await Chat.findById(chatId);
        if (!chat) {
          return socket.emit('error', { message: 'Chat not found' });
        }

        const participantCheck = await Chat.pool.query(
          'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
          [chatId, socket.user.id]
        );
        if (participantCheck[0].length === 0) {
          return socket.emit('error', { message: 'Chat not found' });
        }

        if (chat.status === 'closed') {
          return socket.emit('error', { message: 'Cannot send messages to closed chat' });
        }

        const savedMessage = await Chat.addMessage(chatId, socket.user.id, content || '', {
          type,
          attachments,
          reference,
        });

        const senderInfo = await User.findById(socket.user.id);

        io.to(chatId).emit('new_message', {
          chatId,
          message: {
            id: savedMessage.id,
            sender: { id: senderInfo.id, name: senderInfo.name, avatar: senderInfo.avatar, role: senderInfo.role },
            content: savedMessage.content,
            type: savedMessage.type,
            createdAt: new Date(),
          },
        });

        const chatParticipants = await Chat.getParticipants(chatId);

        chatParticipants.forEach(participant => {
          if (participant.user_id !== socket.user.id && participant.isActive) {
            const onlineParticipant = onlineUsers.get(participant.user_id.toString());
            if (onlineParticipant) {
              io.to(onlineParticipant.socketId).emit('message_notification', {
                chatId,
                message: {
                  id: savedMessage.id,
                  content: savedMessage.content,
                  sender: { id: socket.user.id, name: socket.user.name },
                  createdAt: new Date(),
                },
              });
            }
          }
        });
      } catch (err) {
        console.error('Send message error:', err);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('typing', (data) => {
      const { chatId } = data;
      socket.to(chatId).emit('user_typing', {
        chatId,
        userId: socket.user.id,
        name: socket.user.name,
      });
    });

    socket.on('stop_typing', (data) => {
      const { chatId } = data;
      socket.to(chatId).emit('user_stop_typing', {
        chatId,
        userId: socket.user.id,
      });
    });

    socket.on('mark_read', async (data) => {
      try {
        const { chatId } = data;

        const chat = await Chat.findById(chatId);
        if (!chat) return;

        const participantCheck = await Chat.pool.query(
          'SELECT * FROM chat_participants WHERE chat_id = ? AND user_id = ? AND isActive = TRUE',
          [chatId, socket.user.id]
        );
        if (participantCheck[0].length === 0) return;

        await Chat.markAsRead(chatId, socket.user.id);

        io.to(chatId).emit('messages_read', {
          chatId,
          userId: socket.user.id,
        });
      } catch (err) {
        console.error('Mark read error:', err);
      }
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(socket.user.id.toString());
      io.emit('online_users', Array.from(onlineUsers.values()).map(u => u.userId));
      console.log(`User disconnected: ${socket.user.name}`);
    });
  });
};

module.exports = { initSocket, onlineUsers };
