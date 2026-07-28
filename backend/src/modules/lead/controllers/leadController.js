const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Lead = require('../../../models/Lead');
const Territory = require('../../../models/Territory');
const Order = require('../../../models/Order');
const Customer = require('../../../models/Customer');
const Notification = require('../../../models/Notification');
const { getPool } = require('../../../config/db');

// @desc    Create lead
// @route   POST /api/v1/leads
// @access  Private (FSO, Client, Admin)
exports.createLead = asyncHandler(async (req, res, next) => {
  const { name, phone, email, companyName, source, campaign, productCategory, state, district, city, pincode, industry, notes, estimatedValue, tags } = req.body;

  if (!name || !phone) {
    return next(new ErrorResponse('Name and phone are required', 400));
  }

  const lead = await Lead.create({
    name,
    phone,
    email,
    companyName,
    source,
    campaign,
    productCategory,
    state,
    district,
    city,
    pincode,
    industry,
    estimatedValue,
    tags,
    notes: notes ? [{ content: notes, createdBy: req.user.id }] : [],
    client: req.user.role === 'client' ? req.user.id : req.body.client,
    territory: req.body.territory,
  });

  const score = calculateLeadScore(lead);
  await Lead.update(lead.id, { score });

  res.status(201).json({ success: true, data: { ...lead, score } });
});

// @desc    Get FSO's assigned leads
// @route   GET /api/v1/leads/my
// @access  Private (FSO)
exports.getMyLeads = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, priority, search, sort = '-created_at' } = req.query;

  const conditions = ['l.assignedTo_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('l.status = ?'); params.push(status); }
  if (priority) { conditions.push('l.priority = ?'); params.push(priority); }
  if (search) {
    conditions.push('(l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.companyName LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [leads] = await pool.query(
    `SELECT l.*, c.name as client_name, c.email as client_email,
            t.name as territory_name, t.code as territory_code,
            camp.name as campaign_name
     FROM leads l
     LEFT JOIN customers c ON l.client_id = c.id
     LEFT JOIN territories t ON l.territory_id = t.id
     LEFT JOIN campaigns camp ON l.campaign_id = camp.id
     ${whereClause}
     ORDER BY l.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM leads l ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = leads.map(l => ({
    ...l,
    client: l.client_id ? { _id: l.client_id, name: l.client_name, email: l.client_email } : null,
    territory: l.territory_id ? { _id: l.territory_id, name: l.territory_name, code: l.territory_code } : null,
    campaign: l.campaign_id ? { _id: l.campaign_id, name: l.campaign_name } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get all leads (Admin)
// @route   GET /api/v1/leads
// @access  Private (Admin)
exports.getAllLeads = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, source, assignedTo, client, priority, state, city, minScore, maxScore, search, sort = '-createdAt', startDate, endDate } = req.query;

  const conditions = [];
  const params = [];
  if (status) { conditions.push('l.status = ?'); params.push(status); }
  if (source) { conditions.push('l.source = ?'); params.push(source); }
  if (assignedTo) { conditions.push('l.assignedTo_id = ?'); params.push(assignedTo); }
  if (client) { conditions.push('l.client_id = ?'); params.push(client); }
  if (priority) { conditions.push('l.priority = ?'); params.push(priority); }
  if (state) { conditions.push('l.state = ?'); params.push(state); }
  if (city) { conditions.push('l.city = ?'); params.push(city); }
  if (minScore) { conditions.push('l.score >= ?'); params.push(parseInt(minScore, 10)); }
  if (maxScore) { conditions.push('l.score <= ?'); params.push(parseInt(maxScore, 10)); }
  if (startDate) { conditions.push('l.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { conditions.push('l.created_at <= ?'); params.push(new Date(endDate)); }
  if (search) {
    conditions.push('(l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.companyName LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [leads] = await pool.query(
    `SELECT l.*,
            fso.name as fso_name, fso.email as fso_email, fso.employee_id as fso_employee_id,
            c.name as client_name, c.email as client_email,
            t.name as territory_name, t.code as territory_code,
            camp.name as campaign_name,
            o.orderNumber as converted_order_number, o.total as converted_order_total, o.status as converted_order_status
     FROM leads l
     LEFT JOIN users fso ON l.assignedTo_id = fso.id
     LEFT JOIN customers c ON l.client_id = c.id
     LEFT JOIN territories t ON l.territory_id = t.id
     LEFT JOIN campaigns camp ON l.campaign_id = camp.id
     LEFT JOIN orders o ON l.convertedOrder_id = o.id
     ${whereClause}
     ORDER BY l.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM leads l ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = leads.map(l => ({
    ...l,
    assignedTo: l.assignedTo_id ? { _id: l.assignedTo_id, name: l.fso_name, email: l.fso_email, employeeId: l.fso_employee_id } : null,
    client: l.client_id ? { _id: l.client_id, name: l.client_name, email: l.client_email } : null,
    territory: l.territory_id ? { _id: l.territory_id, name: l.territory_name, code: l.territory_code } : null,
    campaign: l.campaign_id ? { _id: l.campaign_id, name: l.campaign_name } : null,
    convertedOrder: l.convertedOrder_id ? { _id: l.convertedOrder_id, orderNumber: l.converted_order_number, total: l.converted_order_total, status: l.converted_order_status } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single lead
// @route   GET /api/v1/leads/:id
// @access  Private (Owner FSO, Client, Admin)
exports.getLead = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [leadRows] = await pool.query(
    `SELECT l.*,
            fso.name as fso_name, fso.email as fso_email, fso.employee_id as fso_employee_id, fso.phone as fso_phone,
            ab.name as assigned_by_name, ab.email as assigned_by_email,
            c.name as client_name, c.email as client_email,
            t.name as territory_name, t.code as territory_code,
            camp.name as campaign_name, camp.type as campaign_type,
            o.orderNumber as converted_order_number, o.total as converted_order_total,
            o.status as converted_order_status, o.items as converted_order_items
     FROM leads l
     LEFT JOIN users fso ON l.assignedTo_id = fso.id
     LEFT JOIN users ab ON l.assignedBy_id = ab.id
     LEFT JOIN customers c ON l.client_id = c.id
     LEFT JOIN territories t ON l.territory_id = t.id
     LEFT JOIN campaigns camp ON l.campaign_id = camp.id
     LEFT JOIN orders o ON l.convertedOrder_id = o.id
     WHERE l.id = ?`,
    [req.params.id]
  );
  const lead = leadRows[0] || null;

  if (!lead) {
    return next(new ErrorResponse('Lead not found', 404));
  }

  lead.assignedTo = lead.assignedTo_id ? { _id: lead.assignedTo_id, name: lead.fso_name, email: lead.fso_email, employeeId: lead.fso_employee_id, phone: lead.fso_phone } : null;
  lead.assignedBy = lead.assignedBy_id ? { _id: lead.assignedBy_id, name: lead.assigned_by_name, email: lead.assigned_by_email } : null;
  lead.client = lead.client_id ? { _id: lead.client_id, name: lead.client_name, email: lead.client_email } : null;
  lead.territory = lead.territory_id ? { _id: lead.territory_id, name: lead.territory_name, code: lead.territory_code } : null;
  lead.campaign = lead.campaign_id ? { _id: lead.campaign_id, name: lead.campaign_name, type: lead.campaign_type } : null;
  lead.convertedOrder = lead.convertedOrder_id ? { _id: lead.convertedOrder_id, orderNumber: lead.converted_order_number, total: lead.converted_order_total, status: lead.converted_order_status, items: lead.converted_order_items } : null;

  const isOwner = lead.assignedTo_id && lead.assignedTo_id.toString() === req.user.id.toString();
  const isClient = lead.client_id && lead.client_id.toString() === req.user.id.toString();
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);

  if (!isOwner && !isClient && !isAdmin) {
    return next(new ErrorResponse('Not authorized to view this lead', 403));
  }

  res.status(200).json({ success: true, data: lead });
});

// @desc    Update lead status
// @route   PUT /api/v1/leads/:id/status
// @access  Private (Assigned FSO, Admin)
exports.updateLeadStatus = asyncHandler(async (req, res, next) => {
  const { status, lostReason, priority, notes, followUpDate, estimatedValue, convertedValue } = req.body;

  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    return next(new ErrorResponse('Lead not found', 404));
  }

  const isOwner = lead.assignedTo_id && lead.assignedTo_id.toString() === req.user.id.toString();
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);

  if (!isOwner && !isAdmin) {
    return next(new ErrorResponse('Not authorized to update this lead', 403));
  }

  const updateData = {};

  if (status) {
    const validTransitions = {
      new: ['assigned', 'contacted', 'lost'],
      assigned: ['contacted', 'lost', 'dormant'],
      contacted: ['qualified', 'proposal', 'lost', 'dormant'],
      qualified: ['proposal', 'negotiation', 'lost'],
      proposal: ['negotiation', 'qualified', 'lost'],
      negotiation: ['converted', 'proposal', 'lost'],
      converted: [],
      lost: ['new', 'assigned', 'contacted'],
      dormant: ['new', 'contacted'],
    };

    if (!validTransitions[lead.status]?.includes(status)) {
      return next(new ErrorResponse(`Invalid status transition from ${lead.status} to ${status}`, 400));
    }

    updateData.status = status;
    if (status === 'lost') {
      updateData.lostReason = lostReason || 'Not specified';
    }
    if (status === 'contacted' || status === 'qualified' || status === 'proposal' || status === 'negotiation') {
      updateData.lastContactDate = new Date();
      updateData.contactAttempts = (lead.contactAttempts || 0) + 1;
    }
  }

  if (priority) updateData.priority = priority;
  if (followUpDate) updateData.followUpDate = new Date(followUpDate);
  if (estimatedValue !== undefined) updateData.estimatedValue = estimatedValue;
  if (convertedValue !== undefined) updateData.convertedValue = convertedValue;

  if (notes) {
    const existingNotes = typeof lead.notes === 'string' ? JSON.parse(lead.notes) : (lead.notes || []);
    existingNotes.push({ content: notes, createdBy: req.user.id, createdAt: new Date() });
    updateData.notes = existingNotes;
  }

  await Lead.update(lead.id, updateData);

  const populated = await Lead.findById(lead.id);

  res.status(200).json({ success: true, data: populated });
});

// @desc    Distribute leads
// @route   POST /api/v1/leads/distribute
// @access  Private (Admin)
exports.distributeLeads = asyncHandler(async (req, res, next) => {
  const { leadIds, territoryId, strategy = 'round_robin' } = req.body;

  const pool = getPool();
  let leadsToDistribute = [];
  if (leadIds && leadIds.length > 0) {
    const placeholders = leadIds.map(() => '?').join(',');
    const [rows] = await pool.query(
      `SELECT * FROM leads WHERE id IN (${placeholders}) AND status = 'new'`,
      leadIds
    );
    leadsToDistribute = rows;
  } else {
    const [rows] = await pool.query(
      "SELECT * FROM leads WHERE status = 'new' AND assignedTo_id IS NULL"
    );
    leadsToDistribute = rows;
  }

  if (leadsToDistribute.length === 0) {
    return next(new ErrorResponse('No undistributed leads found', 404));
  }

  let territories = [];
  if (territoryId) {
    const territory = await Territory.findById(territoryId);
    if (!territory) {
      return next(new ErrorResponse('Territory not found or has no assigned FSO', 404));
    }
    const [fsoRows] = await pool.query('SELECT * FROM users WHERE id = ?', [territory.fieldSalesOfficer || territory.field_sales_officer]);
    territory.fieldSalesOfficer = fsoRows[0] || null;
    territories = [territory];
  } else {
    const [territoryRows] = await pool.query("SELECT * FROM territories WHERE status = 'active'");
    territories = territoryRows;
    for (const t of territories) {
      const fsoId = t.fieldSalesOfficer || t.field_sales_officer;
      if (fsoId) {
        const [fsoRows] = await pool.query('SELECT * FROM users WHERE id = ?', [fsoId]);
        t.fieldSalesOfficer = fsoRows[0] || null;
      }
    }
  }

  const activeFSOs = territories
    .filter(t => t.fieldSalesOfficer)
    .map(t => ({
      fso: t.fieldSalesOfficer,
      territory: t,
    }));

  if (activeFSOs.length === 0) {
    return next(new ErrorResponse('No active FSOs found for distribution', 404));
  }

  const distributionLog = [];

  if (strategy === 'round_robin') {
    for (let i = 0; i < leadsToDistribute.length; i++) {
      const lead = leadsToDistribute[i];
      const fsoIndex = i % activeFSOs.length;
      const assigned = activeFSOs[fsoIndex];

      const matchesTerritory = matchLeadToTerritory(lead, assigned.territory);

      if (matchesTerritory || territoryId) {
        await Lead.update(lead.id, {
          assignedTo_id: assigned.fso.id,
          assigned_by: req.user.id,
          assigned_at: new Date(),
          status: 'assigned',
          territory: assigned.territory.id,
        });

        distributionLog.push({
          leadId: lead.id,
          leadName: lead.name,
          assignedTo: assigned.fso.id,
          fsoName: assigned.fso.name,
          territory: assigned.territory.name,
        });
      }
    }
  } else if (strategy === 'territory_match') {
    for (const lead of leadsToDistribute) {
      const matchedFSO = activeFSOs.find(a => matchLeadToTerritory(lead, a.territory));

      if (matchedFSO) {
        await Lead.update(lead.id, {
          assignedTo_id: matchedFSO.fso.id,
          assigned_by: req.user.id,
          assigned_at: new Date(),
          status: 'assigned',
          territory: matchedFSO.territory.id,
        });

        distributionLog.push({
          leadId: lead.id,
          leadName: lead.name,
          assignedTo: matchedFSO.fso.id,
          fsoName: matchedFSO.fso.name,
          territory: matchedFSO.territory.name,
        });
      }
    }
  } else if (strategy === 'least_loaded') {
    const fsoLoadCounts = {};
    for (const fso of activeFSOs) {
      const [countResult] = await pool.query(
        "SELECT COUNT(*) as count FROM leads WHERE assignedTo_id = ? AND status IN ('assigned', 'contacted', 'qualified', 'proposal', 'negotiation')",
        [fso.fso.id]
      );
      fsoLoadCounts[fso.fso.id.toString()] = countResult[0].count;
    }

    for (const lead of leadsToDistribute) {
      const eligibleFSOs = activeFSOs.filter(a => matchLeadToTerritory(lead, a.territory));
      if (eligibleFSOs.length === 0) continue;

      eligibleFSOs.sort((a, b) =>
        (fsoLoadCounts[a.fso.id.toString()] || 0) - (fsoLoadCounts[b.fso.id.toString()] || 0)
      );

      const leastLoaded = eligibleFSOs[0];
      await Lead.update(lead.id, {
        assignedTo_id: leastLoaded.fso.id,
        assigned_by: req.user.id,
        assigned_at: new Date(),
        status: 'assigned',
        territory: leastLoaded.territory.id,
      });

      fsoLoadCounts[leastLoaded.fso.id.toString()] = (fsoLoadCounts[leastLoaded.fso.id.toString()] || 0) + 1;

      distributionLog.push({
        leadId: lead.id,
        leadName: lead.name,
        assignedTo: leastLoaded.fso.id,
        fsoName: leastLoaded.fso.name,
        territory: leastLoaded.territory.name,
      });
    }
  }

  for (const entry of distributionLog) {
    await Notification.create({
      recipient: entry.assignedTo,
      sender: req.user.id,
      type: 'system',
      title: 'New Lead Assigned',
      message: `Lead "${entry.leadName}" has been assigned to you from territory "${entry.territory}"`,
      data: { leadId: entry.leadId },
    });
  }

  res.status(200).json({
    success: true,
    data: {
      totalDistributed: distributionLog.length,
      totalUnmatched: leadsToDistribute.length - distributionLog.length,
      distribution: distributionLog,
    },
  });
});

// @desc    Score lead (AI-based simple algorithm)
// @route   PUT /api/v1/leads/:id/score
// @access  Private (Admin, assigned FSO)
exports.scoreLead = asyncHandler(async (req, res, next) => {
  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    return next(new ErrorResponse('Lead not found', 404));
  }

  const score = calculateLeadScore(lead);
  await Lead.update(lead.id, { score });

  const factors = getScoreFactors(lead);

  res.status(200).json({
    success: true,
    data: {
      leadId: lead.id,
      score,
      factors,
      grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : score >= 20 ? 'D' : 'F',
    },
  });
});

// @desc    Convert lead to order/customer
// @route   POST /api/v1/leads/:id/convert
// @access  Private (Assigned FSO, Admin)
exports.convertLead = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    return next(new ErrorResponse('Lead not found', 404));
  }

  if (lead.status === 'converted') {
    return next(new ErrorResponse('Lead is already converted', 400));
  }

  if (!['negotiation', 'qualified', 'proposal'].includes(lead.status)) {
    return next(new ErrorResponse('Lead must be in negotiation, qualified, or proposal status to convert', 400));
  }

  const isOwner = lead.assignedTo_id && lead.assignedTo_id.toString() === req.user.id.toString();
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);

  if (!isOwner && !isAdmin) {
    return next(new ErrorResponse('Not authorized to convert this lead', 403));
  }

  let customer = await Customer.findOne('phone = ?', [lead.phone]);
  if (!customer && lead.email) {
    customer = await Customer.findOne('email = ?', [lead.email]);
  }

  if (!customer) {
    customer = await Customer.create({
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      companyName: lead.companyName,
      type: 'retail',
      tier: 'bronze',
      source: lead.source,
      client: lead.client_id,
      fieldSalesOfficer: lead.assignedTo_id,
      status: 'active',
      notes: lead.notes ? (typeof lead.notes === 'string' ? JSON.parse(lead.notes) : lead.notes).map(n => ({
        content: n.content,
        isInternal: false,
        createdBy: n.createdBy,
        createdAt: n.createdAt,
      })) : [],
      tags: lead.tags,
    });
  } else {
    const updateData = {};
    updateData.fieldSalesOfficer = lead.assignedTo_id || customer.fieldSalesOfficer || customer.field_sales_officer;
    updateData.client = lead.client_id || customer.client;
    updateData.status = 'active';
    if (lead.tags && lead.tags.length > 0) {
      const existingTags = typeof customer.tags === 'string' ? JSON.parse(customer.tags) : (customer.tags || []);
      updateData.tags = [...new Set([...existingTags, ...lead.tags])];
    }
    await Customer.update(customer.id, updateData);
    customer = await Customer.findById(customer.id);
  }

  let order = null;
  if (req.body.createOrder && req.body.orderData) {
    const { items, subtotal, discount, discountType, taxAmount, shippingCost, total, paymentMethod, notes } = req.body.orderData;

    if (!items || items.length === 0 || !total) {
      return next(new ErrorResponse('Order items and total are required when createOrder is true', 400));
    }

    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const prefix = `ORD${year}${month}${day}`;

    const [lastOrderRows] = await pool.query(
      "SELECT order_number FROM orders WHERE order_number LIKE ? ORDER BY order_number DESC LIMIT 1",
      [`${prefix}%`]
    );

    let seq = 1;
    if (lastOrderRows.length > 0) {
      const lastSeq = parseInt(lastOrderRows[0].order_number.slice(-4), 10);
      if (!isNaN(lastSeq)) seq = lastSeq + 1;
    }

    order = await Order.create({
      orderNumber: `${prefix}${seq.toString().padStart(4, '0')}`,
      customer: customer.id,
      client: lead.client_id,
      fieldSalesOfficer: lead.assignedTo_id,
      items,
      subtotal: subtotal || total,
      discount: discount || 0,
      discountType: discountType || 'fixed',
      taxAmount: taxAmount || 0,
      shippingCost: shippingCost || 0,
      total,
      paymentMethod,
      notes,
      status: 'pending',
      source: 'walk_in',
    });
  }

  await Lead.update(lead.id, {
    status: 'converted',
    convertedValue: req.body.convertedValue || lead.estimatedValue || 0,
    convertedOrder: order ? order.id : null,
    client: customer.id,
  });

  if (lead.assignedTo_id) {
    await Notification.create({
      recipient: lead.assignedTo_id,
      sender: req.user.id,
      type: 'system',
      title: 'Lead Converted',
      message: `Lead "${lead.name}" has been successfully converted to a customer${order ? ` with order ${order.orderNumber}` : ''}`,
      data: { leadId: lead.id, customerId: customer.id, orderId: order ? order.id : null },
    });
  }

  const populatedLead = await Lead.findById(lead.id);

  res.status(200).json({
    success: true,
    data: {
      lead: populatedLead,
      customer,
      order,
    },
  });
});

// @desc    Get lead stats
// @route   GET /api/v1/leads/stats
// @access  Private (Admin, FSO)
exports.getLeadStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const matchCondition = req.user.role === 'field_sales_officer' ? 'WHERE assignedTo_id = ?' : 'WHERE 1=1';
  const matchParams = req.user.role === 'field_sales_officer' ? [req.user.id] : [];

  const [statusCounts] = await pool.query(
    `SELECT status as _id, COUNT(*) as count FROM leads ${matchCondition} GROUP BY status ORDER BY count DESC`,
    matchParams
  );

  const [sourceCounts] = await pool.query(
    `SELECT source as _id, COUNT(*) as count FROM leads ${matchCondition} GROUP BY source ORDER BY count DESC`,
    matchParams
  );

  const [totalStatsResult] = await pool.query(
    `SELECT
       COUNT(*) as totalLeads,
       IFNULL(AVG(score), 0) as avgScore,
       IFNULL(SUM(estimatedValue), 0) as totalEstimatedValue,
       IFNULL(SUM(convertedValue), 0) as totalConvertedValue,
       SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as convertedCount,
       SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lostCount,
       SUM(CASE WHEN status IN ('new', 'assigned', 'contacted', 'qualified', 'proposal', 'negotiation') THEN 1 ELSE 0 END) as activeCount
     FROM leads ${matchCondition}`,
    matchParams
  );

  const [monthlyTrend] = await pool.query(
    `SELECT YEAR(created_at) as year, MONTH(created_at) as month,
            COUNT(*) as count,
            SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as converted,
            IFNULL(SUM(convertedValue), 0) as value
     FROM leads ${matchCondition}
     GROUP BY YEAR(created_at), MONTH(created_at)
     ORDER BY year ASC, month ASC
     LIMIT 12`,
    matchParams
  );

  const overview = totalStatsResult[0] || {
    totalLeads: 0,
    avgScore: 0,
    totalEstimatedValue: 0,
    totalConvertedValue: 0,
    convertedCount: 0,
    lostCount: 0,
    activeCount: 0,
  };

  overview.conversionRate = overview.totalLeads > 0
    ? parseFloat(((overview.convertedCount / overview.totalLeads) * 100).toFixed(2))
    : 0;
  overview.avgScore = Number(Number(overview.avgScore || 0).toFixed(1));

  res.status(200).json({
    success: true,
    data: {
      overview,
      statusCounts,
      sourceCounts,
      monthlyTrend,
    },
  });
});

// @desc    Get lead funnel data
// @route   GET /api/v1/leads/funnel
// @access  Private (Admin, FSO)
exports.getLeadFunnel = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const matchCondition = req.user.role === 'field_sales_officer' ? 'WHERE assignedTo_id = ?' : 'WHERE 1=1';
  const matchParams = req.user.role === 'field_sales_officer' ? [req.user.id] : [];

  const funnelStages = ['new', 'assigned', 'contacted', 'qualified', 'proposal', 'negotiation', 'converted'];

  const [stageCounts] = await pool.query(
    `SELECT status as _id, COUNT(*) as count FROM leads ${matchCondition} GROUP BY status`,
    matchParams
  );

  const countMap = {};
  stageCounts.forEach(s => { countMap[s._id] = s.count; });

  const funnel = funnelStages.map(stage => ({
    stage,
    count: countMap[stage] || 0,
  }));

  const totalLeads = funnel.reduce((sum, s) => sum + s.count, 0) + (countMap['lost'] || 0) + (countMap['dormant'] || 0);

  const funnelWithRates = funnel.map((item, index) => {
    const conversionFromTop = totalLeads > 0
      ? parseFloat(((item.count / totalLeads) * 100).toFixed(2))
      : 0;

    const previousStageCount = index > 0 ? funnel[index - 1].count : totalLeads;
    const stageConversion = previousStageCount > 0
      ? parseFloat(((item.count / previousStageCount) * 100).toFixed(2))
      : 0;

    return {
      ...item,
      conversionFromTop,
      stageConversion,
    };
  });

  const avgTimeCondition = req.user.role === 'field_sales_officer'
    ? "WHERE status = 'converted' AND assignedTo_id = ?"
    : "WHERE status = 'converted'";
  const avgTimeParams = req.user.role === 'field_sales_officer' ? [req.user.id] : [];

  const [avgResult] = await pool.query(
    `SELECT IFNULL(AVG(TIMESTAMPDIFF(MICROSECOND, created_at, updated_at) / 1000000), 0) as avgDurationSec
     FROM leads ${avgTimeCondition}`,
    avgTimeParams
  );

  const avgDaysInPipeline = avgResult[0]?.avgDurationSec
    ? parseFloat((avgResult[0].avgDurationSec / (60 * 60 * 24)).toFixed(1))
    : 0;

  res.status(200).json({
    success: true,
    data: {
      funnel: funnelWithRates,
      summary: {
        totalLeads,
        newLeads: countMap['new'] || 0,
        activeInPipeline: funnel.reduce((sum, s) => sum + s.count, 0) - (countMap['new'] || 0),
        converted: countMap['converted'] || 0,
        lost: countMap['lost'] || 0,
        dormant: countMap['dormant'] || 0,
        overallConversionRate: totalLeads > 0
          ? parseFloat((((countMap['converted'] || 0) / totalLeads) * 100).toFixed(2))
          : 0,
        avgDaysInPipeline,
      },
    },
  });
});

// @desc    Add note to lead
// @route   POST /api/v1/leads/:id/notes
// @access  Private (Assigned FSO, Admin)
exports.addLeadNote = asyncHandler(async (req, res, next) => {
  const { content } = req.body;
  if (!content) {
    return next(new ErrorResponse('Note content is required', 400));
  }

  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    return next(new ErrorResponse('Lead not found', 404));
  }

  const existingNotes = typeof lead.notes === 'string' ? JSON.parse(lead.notes) : (lead.notes || []);
  existingNotes.push({ content, createdBy: req.user.id, createdAt: new Date() });
  await Lead.update(lead.id, { notes: existingNotes, lastContactDate: new Date() });

  const populated = await Lead.findById(lead.id);

  res.status(200).json({ success: true, data: populated });
});

// Helper: calculate lead score
function calculateLeadScore(lead) {
  let score = 0;

  // Source scoring (0-25)
  const sourceScores = {
    referral: 25,
    exhibition: 20,
    campaign: 18,
    website: 15,
    walk_in: 15,
    online: 12,
    social_media: 10,
    cold_call: 5,
    other: 3,
  };
  score += sourceScores[lead.source] || 3;

  // Location data completeness (0-15)
  if (lead.state) score += 5;
  if (lead.district) score += 3;
  if (lead.city) score += 4;
  if (lead.pincode) score += 3;

  // Contact data completeness (0-15)
  if (lead.email) score += 8;
  if (lead.phone) score += 4;
  if (lead.companyName) score += 3;

  // Engagement (0-25)
  if (lead.contactAttempts > 0) score += Math.min(lead.contactAttempts * 3, 10);
  if (lead.notes && lead.notes.length > 0) score += Math.min(lead.notes.length * 2, 8);
  if (lead.lastContactDate) {
    const daysSinceContact = (Date.now() - new Date(lead.lastContactDate).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceContact <= 3) score += 7;
    else if (daysSinceContact <= 7) score += 5;
    else if (daysSinceContact <= 14) score += 3;
  }

  // Estimated value (0-10)
  if (lead.estimatedValue > 0) {
    if (lead.estimatedValue >= 100000) score += 10;
    else if (lead.estimatedValue >= 50000) score += 8;
    else if (lead.estimatedValue >= 10000) score += 5;
    else score += 2;
  }

  // Campaign linkage (0-5)
  if (lead.campaign) score += 5;

  // Territory assignment (0-5)
  if (lead.territory) score += 5;

  return Math.min(Math.max(score, 0), 100);
}

// Helper: get score factors breakdown
function getScoreFactors(lead) {
  const factors = [];

  const sourceLabels = {
    referral: 'High-quality referral source',
    exhibition: 'Exhibition lead - high intent',
    campaign: 'Campaign-generated lead',
    website: 'Website inquiry',
    walk_in: 'Walk-in inquiry',
    online: 'Online inquiry',
    social_media: 'Social media lead',
    cold_call: 'Cold call - lower intent',
    other: 'Other source',
  };

  factors.push({ factor: 'Source', detail: sourceLabels[lead.source] || 'Unknown', weight: '25%' });

  if (lead.state || lead.district || lead.city) {
    factors.push({ factor: 'Location', detail: [lead.city, lead.district, lead.state].filter(Boolean).join(', '), weight: '15%' });
  }

  if (lead.email) {
    factors.push({ factor: 'Email', detail: 'Email provided', weight: '8%' });
  }

  if (lead.contactAttempts > 0) {
    factors.push({ factor: 'Engagement', detail: `${lead.contactAttempts} contact attempt(s)`, weight: '25%' });
  }

  if (lead.estimatedValue > 0) {
    factors.push({ factor: 'Value', detail: `Estimated ₹${lead.estimatedValue.toLocaleString()}`, weight: '10%' });
  }

  if (lead.campaign) {
    factors.push({ factor: 'Campaign', detail: 'Linked to campaign', weight: '5%' });
  }

  if (lead.territory) {
    factors.push({ factor: 'Territory', detail: 'Assigned to territory', weight: '5%' });
  }

  return factors;
}

// Helper: match lead to territory
function matchLeadToTerritory(lead, territory) {
  if (lead.state && territory.states && territory.states.length > 0) {
    if (territory.states.some(s => s.toLowerCase() === lead.state.toLowerCase())) {
      return true;
    }
  }

  if (lead.city && territory.cities && territory.cities.length > 0) {
    if (territory.cities.some(c => c.toLowerCase() === lead.city.toLowerCase())) {
      return true;
    }
  }

  if (lead.district && territory.districts && territory.districts.length > 0) {
    if (territory.districts.some(d => d.toLowerCase() === lead.district.toLowerCase())) {
      return true;
    }
  }

  if (lead.pincode && territory.pincodes && territory.pincodes.length > 0) {
    if (territory.pincodes.includes(lead.pincode)) {
      return true;
    }
  }

  if (lead.industry && territory.industries && territory.industries.length > 0) {
    if (territory.industries.some(i => i.toLowerCase() === lead.industry.toLowerCase())) {
      return true;
    }
  }

  if (lead.productCategory && territory.productCategories && territory.productCategories.length > 0) {
    if (territory.productCategories.some(c => c.toLowerCase() === lead.productCategory.toLowerCase())) {
      return true;
    }
  }

  return false;
}
