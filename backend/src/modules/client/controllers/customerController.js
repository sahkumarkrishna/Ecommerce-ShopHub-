const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Customer = require('../../../models/Customer');
const Order = require('../../../models/Order');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

async function enrichCustomerWithRelations(customer) {
  if (!customer) return null;
  const [fso, referredBy] = await Promise.all([
    customer.fieldSalesOfficer_id ? User.findById(customer.fieldSalesOfficer_id) : null,
    customer.referredBy_id ? User.findById(customer.referredBy_id) : null,
  ]);
  return {
    ...customer,
    fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, email: fso.email, employeeId: fso.employeeId } : null,
    referredBy: referredBy ? { id: referredBy.id, name: referredBy.name } : null,
  };
}

exports.getCustomers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, type, tier, fieldSalesOfficer, sort = '-created_at' } = req.query;
  const conditions = ['client_id = ?'];
  const params = [req.user.id];

  if (search) { conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR companyName LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (type) { conditions.push('type = ?'); params.push(type); }
  if (tier) { conditions.push('tier = ?'); params.push(tier); }
  if (fieldSalesOfficer) { conditions.push('fieldSalesOfficer_id = ?'); params.push(fieldSalesOfficer); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [customers, total] = await Promise.all([
    Customer.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Customer.count(whereClause, params),
  ]);

  const enriched = await Promise.all(customers.map(c => enrichCustomerWithRelations(c)));
  res.status(200).json({ success: true, count: enriched.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enriched });
});

exports.getCustomer = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const [enriched, addresses, notes] = await Promise.all([
    enrichCustomerWithRelations(customer),
    Customer.getAddresses(customer.id),
    Customer.getNotes(customer.id),
  ]);

  const client = customer.client_id ? await User.findById(customer.client_id) : null;

  const recentOrders = await Order.findByCustomer(customer.id, { limit: 5 });

  res.status(200).json({
    success: true, data: {
      ...enriched,
      addresses,
      notes,
      client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null,
      recentOrders: recentOrders.map(o => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, total: o.total, created_at: o.created_at })),
    }
  });
});

exports.createCustomer = asyncHandler(async (req, res, next) => {
  req.body.client_id = req.user.id;
  if (req.user.role === 'field_sales_officer') req.body.fieldSalesOfficer_id = req.user.id;
  const customer = await Customer.create(req.body);
  res.status(201).json({ success: true, data: customer });
});

exports.updateCustomer = asyncHandler(async (req, res, next) => {
  let customer = await Customer.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));
  delete req.body.client;
  delete req.body.client_id;
  const updated = await Customer.update(req.params.id, req.body);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteCustomer = asyncHandler(async (req, res, next) => {
  const customer = await Customer.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));
  const orderCount = await Order.count('customer_id = ?', [customer.id]);
  if (orderCount > 0) return next(new ErrorResponse('Cannot delete customer with existing orders', 400));
  await Customer.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Customer deleted successfully' });
});

exports.getCustomerStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalCustomers,
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as activeCustomers,
      COALESCE(SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END), 0) as inactiveCustomers,
      COALESCE(SUM(CASE WHEN status = 'lead' THEN 1 ELSE 0 END), 0) as leads,
      COALESCE(SUM(totalSpent), 0) as totalRevenue,
      COALESCE(AVG(totalSpent), 0) as avgOrderValue,
      COALESCE(SUM(totalOrders), 0) as totalOrders
    FROM customers WHERE client_id = ?
  `, [req.user.id]);

  const [byType] = await pool.query('SELECT type as _id, COUNT(*) as count FROM customers WHERE client_id = ? GROUP BY type', [req.user.id]);
  const [byTier] = await pool.query('SELECT tier as _id, COUNT(*) as count FROM customers WHERE client_id = ? GROUP BY tier', [req.user.id]);
  const [byStatus] = await pool.query('SELECT status as _id, COUNT(*) as count FROM customers WHERE client_id = ? GROUP BY status', [req.user.id]);
  const [bySource] = await pool.query('SELECT source as _id, COUNT(*) as count FROM customers WHERE client_id = ? GROUP BY source', [req.user.id]);

  const topCustomers = await Customer.find('client_id = ?', [req.user.id], { orderBy: 'totalSpent DESC', limit: 10, select: 'name,companyName,phone,email,totalSpent,totalOrders,tier,status' });
  const recentCustomers = await Customer.find('client_id = ?', [req.user.id], { orderBy: 'created_at DESC', limit: 10, select: 'name,companyName,phone,email,status,created_at' });

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalCustomers: 0, activeCustomers: 0, inactiveCustomers: 0, leads: 0, totalRevenue: 0, avgOrderValue: 0, totalOrders: 0 }, byType, byTier, byStatus, bySource, topCustomers, recentCustomers } });
});

exports.getFsoCustomers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, sort = '-created_at' } = req.query;
  const conditions = ['fieldSalesOfficer_id = ?'];
  const params = [req.user.id];
  if (search) { conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR companyName LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [customers, total] = await Promise.all([
    Customer.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Customer.count(whereClause, params),
  ]);

  const enriched = await Promise.all(customers.map(async (c) => {
    const client = c.client_id ? await User.findById(c.client_id) : null;
    return { ...c, client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null };
  }));

  res.status(200).json({ success: true, count: enriched.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enriched });
});

exports.assignFso = asyncHandler(async (req, res, next) => {
  const { fieldSalesOfficer } = req.body;
  const customer = await Customer.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const fso = await User.findOne('id = ? AND role = ?', [fieldSalesOfficer, 'field_sales_officer']);
  if (!fso) return next(new ErrorResponse('Invalid Field Sales Officer', 400));

  await Customer.update(req.params.id, { fieldSalesOfficer_id: fieldSalesOfficer });
  const updated = await Customer.findById(req.params.id);
  const enriched = await enrichCustomerWithRelations(updated);
  res.status(200).json({ success: true, data: enriched });
});

exports.updateContact = asyncHandler(async (req, res, next) => {
  const { name, phone, email, alternatePhone } = req.body;
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const updates = {};
  if (name) updates.name = name;
  if (phone) updates.phone = phone;
  if (email) updates.email = email;
  if (alternatePhone) updates.alternatePhone = alternatePhone;
  if (Object.keys(updates).length > 0) await Customer.update(customer.id, updates);

  const updated = await Customer.findById(customer.id);
  res.status(200).json({ success: true, data: updated });
});

exports.addAddress = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const existingAddresses = await Customer.getAddresses(customer.id);
  if (existingAddresses.length === 0) req.body.isDefault = true;
  if (req.body.isDefault) {
    const pool = getPool();
    await pool.query('UPDATE customer_addresses SET isDefault = FALSE WHERE customer_id = ?', [customer.id]);
  }

  await Customer.addAddress(customer.id, req.body);
  const addresses = await Customer.getAddresses(customer.id);
  res.status(200).json({ success: true, data: addresses });
});

exports.updateAddress = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const addresses = await Customer.getAddresses(customer.id);
  const address = addresses.find(a => a.id == req.params.addressId);
  if (!address) return next(new ErrorResponse('Address not found', 404));

  if (req.body.isDefault) {
    const pool = getPool();
    await pool.query('UPDATE customer_addresses SET isDefault = FALSE WHERE customer_id = ?', [customer.id]);
  }

  const pool = getPool();
  const keys = Object.keys(req.body);
  if (keys.length > 0) {
    const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
    const values = keys.map(k => req.body[k]);
    values.push(req.params.addressId);
    await pool.query(`UPDATE customer_addresses SET ${setClause} WHERE id = ?`, values);
  }

  const updatedAddresses = await Customer.getAddresses(customer.id);
  res.status(200).json({ success: true, data: updatedAddresses });
});

exports.deleteAddress = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const addresses = await Customer.getAddresses(customer.id);
  const address = addresses.find(a => a.id == req.params.addressId);
  if (!address) return next(new ErrorResponse('Address not found', 404));

  const pool = getPool();
  const wasDefault = address.isDefault;
  await pool.query('DELETE FROM customer_addresses WHERE id = ?', [req.params.addressId]);

  if (wasDefault) {
    const remaining = await Customer.getAddresses(customer.id);
    if (remaining.length > 0) {
      await pool.query('UPDATE customer_addresses SET isDefault = TRUE WHERE id = ?', [remaining[0].id]);
    }
  }

  const updatedAddresses = await Customer.getAddresses(customer.id);
  res.status(200).json({ success: true, data: updatedAddresses });
});

exports.addNote = asyncHandler(async (req, res, next) => {
  const { content, isInternal = false } = req.body;
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  await Customer.addNote(customer.id, { content, isInternal, createdBy_id: req.user.id });
  await Customer.update(customer.id, { lastContactDate: new Date() });

  const notes = await Customer.getNotes(customer.id);
  res.status(200).json({ success: true, data: notes });
});

exports.getCustomerOrders = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const customer = await Customer.findOne(conditions.join(' AND '), params);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const { page = 1, limit = 20, status } = req.query;
  const orderConditions = ['customer_id = ?'];
  const orderParams = [customer.id];
  if (status) { orderConditions.push('status = ?'); orderParams.push(status); }

  const whereClause = orderConditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(whereClause, orderParams, { limit: limitNum, offset, orderBy: 'created_at DESC' }),
    Order.count(whereClause, orderParams),
  ]);

  const populatedOrders = await Promise.all(orders.map(async (o) => {
    const items = await Order.getItems(o.id);
    const enrichedItems = await Promise.all(items.map(async (item) => {
      if (item.product_id) {
        const product = await Product.findById(item.product_id);
        return { ...item, product: product ? { id: product.id, name: product.name, sku: product.sku, images: product.images } : null };
      }
      return item;
    }));

    const fso = o.fieldSalesOfficer_id ? await User.findById(o.fieldSalesOfficer_id) : null;
    return {
      ...o,
      items: enrichedItems,
      fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, employeeId: fso.employeeId } : null,
    };
  }));

  res.status(200).json({ success: true, count: populatedOrders.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: populatedOrders });
});
