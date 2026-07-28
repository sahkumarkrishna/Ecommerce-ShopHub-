const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const SupportTicket = require('../../../models/SupportTicket');
const Notification = require('../../../models/Notification');
const { getPool } = require('../../../config/db');

exports.createTicket = asyncHandler(async (req, res, next) => {
  const { category, priority, subject, description, order, product, attachments, tags } = req.body;

  if (!category || !subject || !description) {
    return next(new ErrorResponse('Category, subject, and description are required', 400));
  }

  const ticket = await SupportTicket.create({
    user_id: req.user.id,
    ticketNumber: await SupportTicket.generateTicketNumber(),
    category,
    priority: priority || 'medium',
    subject,
    description,
    order_id: order || null,
    product_id: product || null,
    attachments: attachments ? JSON.stringify(attachments) : null,
    tags: tags ? JSON.stringify(tags) : null,
  });

  res.status(201).json({ success: true, data: ticket });
});

exports.getMyTickets = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, priority, category, sort = '-created_at' } = req.query;

  const conditions = ['user_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (priority) { conditions.push('priority = ?'); params.push(priority); }
  if (category) { conditions.push('category = ?'); params.push(category); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [tickets, total] = await Promise.all([
    SupportTicket.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    SupportTicket.count(whereClause, params),
  ]);

  res.status(200).json({
    success: true,
    count: tickets.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: tickets,
  });
});

exports.getAllTickets = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, priority, category, assignedTo, search, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (priority) { conditions.push('priority = ?'); params.push(priority); }
  if (category) { conditions.push('category = ?'); params.push(category); }
  if (assignedTo) { conditions.push('assignedTo_id = ?'); params.push(assignedTo); }
  if (search) {
    conditions.push('(subject LIKE ? OR ticketNumber LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [tickets, total] = await Promise.all([
    SupportTicket.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    SupportTicket.count(whereClause, params),
  ]);

  res.status(200).json({
    success: true,
    count: tickets.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: tickets,
  });
});

exports.getTicketById = asyncHandler(async (req, res, next) => {
  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const isOwner = String(ticket.user_id_id) === String(req.user.id);

  if (!isAdmin && !isOwner) {
    return next(new ErrorResponse('Not authorized to access this ticket', 403));
  }

  res.status(200).json({ success: true, data: ticket });
});

exports.addMessage = asyncHandler(async (req, res, next) => {
  const { content, attachments, isInternal } = req.body;

  if (!content) {
    return next(new ErrorResponse('Message content is required', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const isOwner = String(ticket.user_id) === String(req.user.id);

  if (!isAdmin && !isOwner) {
    return next(new ErrorResponse('Not authorized to access this ticket', 403));
  }

  if (isInternal && !isAdmin) {
    return next(new ErrorResponse('Only admins can add internal notes', 403));
  }

  const result = await SupportTicket.addMessage(req.params.id, req.user.id, content, isInternal || false, attachments || []);

  if (ticket.status === 'open' && isOwner) {
    await SupportTicket.update(ticket.id, { status: 'in_progress' });
  }

  const updatedTicket = await SupportTicket.findById(ticket.id);

  res.status(201).json({ success: true, data: { id: result.id, sender_id: req.user.id, content, isInternal: isInternal || false, created_at: new Date() } });
});

exports.assignTicket = asyncHandler(async (req, res, next) => {
  const { assignedTo } = req.body;

  if (!assignedTo) {
    return next(new ErrorResponse('Agent ID is required', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const updateData = { assignedTo_id: assignedTo, assignedAt: new Date() };

  if (ticket.status === 'open') {
    updateData.status = 'in_progress';
  }

  await SupportTicket.update(ticket.id, updateData);

  const updatedTicket = await SupportTicket.findById(ticket.id);

  await Notification.create({
    recipient: assignedTo,
    type: 'ticket_assigned',
    title: 'Ticket Assigned',
    message: `You have been assigned ticket ${ticket.ticketNumber}: ${ticket.subject}`,
    data: { ticketId: ticket.id },
  });

  await Notification.create({
    recipient: ticket.user_id,
    type: 'ticket_update',
    title: 'Ticket Updated',
    message: `Your ticket ${ticket.ticketNumber} has been assigned to an agent.`,
    data: { ticketId: ticket.id },
  });

  res.status(200).json({ success: true, data: updatedTicket });
});

exports.updateStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;

  if (!status) {
    return next(new ErrorResponse('Status is required', 400));
  }

  const validStatuses = ['open', 'in_progress', 'awaiting_response', 'resolved', 'closed'];
  if (!validStatuses.includes(status)) {
    return next(new ErrorResponse('Invalid status value', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const isOwner = String(ticket.user_id) === String(req.user.id);

  if (!isAdmin && !isOwner) {
    return next(new ErrorResponse('Not authorized to update this ticket', 403));
  }

  const allowedTransitions = {
    open: ['in_progress', 'awaiting_response'],
    in_progress: ['awaiting_response', 'resolved', 'closed'],
    awaiting_response: ['in_progress', 'resolved', 'closed'],
    resolved: ['closed', 'in_progress'],
    closed: [],
  };

  if (!allowedTransitions[ticket.status]?.includes(status)) {
    if (!isAdmin) {
      return next(new ErrorResponse(`Cannot transition from ${ticket.status} to ${status}`, 400));
    }
  }

  const updateData = { status };

  if (status === 'resolved') {
    updateData.resolvedAt = new Date();
  } else if (status === 'closed') {
    updateData.closedAt = new Date();
  }

  await SupportTicket.update(ticket.id, updateData);

  const updatedTicket = await SupportTicket.findById(ticket.id);

  res.status(200).json({ success: true, data: updatedTicket });
});

exports.escalateTicket = asyncHandler(async (req, res, next) => {
  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const priorityOrder = ['low', 'medium', 'high', 'critical'];
  const currentIndex = priorityOrder.indexOf(ticket.priority);

  if (currentIndex >= priorityOrder.length - 1) {
    return next(new ErrorResponse('Ticket is already at highest priority', 400));
  }

  const updateData = {
    priority: priorityOrder[currentIndex + 1],
    escalationLevel: (ticket.escalationLevel || 0) + 1,
  };

  if ((ticket.escalationLevel || 0) + 1 >= 3 && !ticket.assignedTo_id) {
    updateData.status = 'in_progress';
  }

  await SupportTicket.update(ticket.id, updateData);

  const updatedTicket = await SupportTicket.findById(ticket.id);

  await Notification.create({
    recipient: ticket.user_id,
    type: 'ticket_escalated',
    title: 'Ticket Escalated',
    message: `Your ticket ${ticket.ticketNumber} has been escalated to ${updateData.priority} priority.`,
    data: { ticketId: ticket.id },
  });

  if (ticket.assignedTo_id) {
    await Notification.create({
      recipient: ticket.assignedTo_id,
      type: 'ticket_escalated',
      title: 'Ticket Escalated',
      message: `Ticket ${ticket.ticketNumber} has been escalated to ${updateData.priority} priority.`,
      data: { ticketId: ticket.id },
    });
  }

  res.status(200).json({ success: true, data: updatedTicket });
});

exports.closeTicket = asyncHandler(async (req, res, next) => {
  const { resolution, satisfaction, feedback } = req.body;

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ErrorResponse('Ticket not found', 404));
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const isOwner = String(ticket.user_id) === String(req.user.id);

  if (!isAdmin && !isOwner) {
    return next(new ErrorResponse('Not authorized to close this ticket', 403));
  }

  if (ticket.status === 'closed') {
    return next(new ErrorResponse('Ticket is already closed', 400));
  }

  if (isOwner && !resolution) {
    return next(new ErrorResponse('Resolution is required to close the ticket', 400));
  }

  const updateData = {
    status: 'closed',
    closedAt: new Date(),
  };

  if (resolution) updateData.resolution = resolution;

  if (satisfaction !== undefined) {
    if (satisfaction < 1 || satisfaction > 5) {
      return next(new ErrorResponse('Satisfaction rating must be between 1 and 5', 400));
    }
    updateData.satisfaction = satisfaction;
  }

  if (feedback) updateData.feedback = feedback;

  await SupportTicket.update(ticket.id, updateData);

  const updatedTicket = await SupportTicket.findById(ticket.id);

  res.status(200).json({ success: true, data: updatedTicket });
});

exports.getTicketStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM support_tickets');
  const total = totalResult[0].total;

  const [byCategory] = await pool.query(
    'SELECT category as _id, COUNT(*) as count FROM support_tickets GROUP BY category ORDER BY count DESC'
  );

  const [byPriority] = await pool.query(
    'SELECT priority as _id, COUNT(*) as count FROM support_tickets GROUP BY priority'
  );

  const [byStatus] = await pool.query(
    'SELECT status as _id, COUNT(*) as count FROM support_tickets GROUP BY status'
  );

  const recentTickets = await SupportTicket.find('', [], { orderBy: 'created_at DESC', limit: 5 });

  const [avgSatisfactionResult] = await pool.query(
    'SELECT AVG(satisfaction) as avg, COUNT(satisfaction) as count FROM support_tickets WHERE satisfaction IS NOT NULL'
  );

  res.status(200).json({
    success: true,
    data: {
      total,
      byCategory,
      byPriority,
      byStatus,
      recentTickets,
      satisfaction: avgSatisfactionResult[0] || { avg: 0, count: 0 },
    },
  });
});
