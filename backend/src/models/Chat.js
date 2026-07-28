const BaseModel = require('./base');

class Chat extends BaseModel {
  constructor() {
    super('chats');
  }

  async findByParticipant(userId, { limit, offset } = {}) {
    let sql = `SELECT c.* FROM chats c
      JOIN chat_participants cp ON c.id = cp.chat_id
      WHERE cp.user_id = ? AND cp.isActive = TRUE
      ORDER BY c.updated_at DESC`;
    const params = [userId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getParticipants(chatId) {
    const [rows] = await this.pool.query(
      'SELECT cp.*, u.name, u.email, u.avatar, u.role FROM chat_participants cp JOIN users u ON cp.user_id = u.id WHERE cp.chat_id = ?',
      [chatId]
    );
    return rows;
  }

  async getMessages(chatId, { limit, offset } = {}) {
    let sql = `SELECT cm.*, u.name as senderName, u.avatar as senderAvatar
      FROM chat_messages cm
      JOIN users u ON cm.sender_id = u.id
      WHERE cm.chat_id = ?
      ORDER BY cm.created_at ASC`;
    const params = [chatId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async addMessage(chatId, senderId, content, options = {}) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      const [msgResult] = await conn.query(
        'INSERT INTO chat_messages (chat_id, sender_id, content, type, attachments, replyTo_id, reference_type, reference_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [chatId, senderId, content, options.type || 'text', JSON.stringify(options.attachments || []), options.replyTo || null, options.reference?.type || null, options.reference?.id || null]
      );
      await conn.query(
        'UPDATE chats SET lastMessage_content = ?, lastMessage_sender_id = ?, lastMessage_type = ?, lastMessage_createdAt = NOW(), updated_at = NOW() WHERE id = ?',
        [content.substring(0, 100), senderId, options.type || 'text', chatId]
      );
      await conn.query(
        'UPDATE chat_participants SET unreadCount = unreadCount + 1 WHERE chat_id = ? AND user_id != ? AND isActive = TRUE',
        [chatId, senderId]
      );
      await conn.commit();
      return { id: msgResult.insertId, sender_id: senderId, content, type: options.type || 'text' };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async markAsRead(chatId, userId) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'UPDATE chat_participants SET unreadCount = 0, lastReadAt = NOW() WHERE chat_id = ? AND user_id = ?',
        [chatId, userId]
      );
      await conn.query(
        `INSERT INTO chat_message_readBy (message_id, user_id, readAt)
         SELECT cm.id, ?, NOW() FROM chat_messages cm
         WHERE cm.chat_id = ? AND cm.sender_id != ?
         AND cm.id NOT IN (SELECT message_id FROM chat_message_readBy WHERE user_id = ?)
         ON DUPLICATE KEY UPDATE readAt = NOW()`,
        [userId, chatId, userId, userId]
      );
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      if (error.code === 'ER_LOCK_DEADLOCK') return;
      throw error;
    } finally {
      conn.release();
    }
  }

  async getOrCreateDirectChat(user1Id, user2Id, options = {}) {
    const [existing] = await this.pool.query(
      `SELECT c.* FROM chats c
       JOIN chat_participants cp1 ON c.id = cp1.chat_id AND cp1.user_id = ?
       JOIN chat_participants cp2 ON c.id = cp2.chat_id AND cp2.user_id = ?
       WHERE c.type = 'direct'
       LIMIT 1`, [user1Id, user2Id]
    );
    if (existing.length) return existing[0];
    const [chatResult] = await this.pool.query(
      "INSERT INTO chats (type, client_id, fieldSalesOfficer_id, customer_id, order_id) VALUES ('direct', ?, ?, ?, ?)",
      [options.client || null, options.fieldSalesOfficer || null, options.customer || null, options.order || null]
    );
    const chatId = chatResult.insertId;
    await this.pool.query(
      'INSERT INTO chat_participants (chat_id, user_id, role) VALUES (?, ?, ?), (?, ?, ?)',
      [chatId, user1Id, options.role1 || 'client', chatId, user2Id, options.role2 || 'fso']
    );
    return this.findById(chatId);
  }
}

module.exports = new Chat();
