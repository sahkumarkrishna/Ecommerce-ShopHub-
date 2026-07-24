const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const BusinessUnit = require('../../../models/BusinessUnit');
const RegionalOffice = require('../../../models/RegionalOffice');
const Branch = require('../../../models/Branch');
const Territory = require('../../../models/Territory');
const { getPool } = require('../../../config/db');

exports.createBusinessUnit = asyncHandler(async (req, res, next) => {
  const { name, code, description, head, parentUnit, status, budget, targetRevenue, metadata } = req.body;

  const existing = await BusinessUnit.findOne('name = ? OR code = ?', [name, code?.toUpperCase()]);
  if (existing) {
    return next(new ErrorResponse('Business unit with this name or code already exists', 400));
  }

  if (parentUnit) {
    const parent = await BusinessUnit.findById(parentUnit);
    if (!parent) {
      return next(new ErrorResponse('Parent business unit not found', 404));
    }
  }

  const businessUnit = await BusinessUnit.create({
    name,
    code: code?.toUpperCase(),
    description,
    head,
    parentUnit: parentUnit || null,
    status,
    budget,
    targetRevenue,
    metadata,
  });

  res.status(201).json({ success: true, data: businessUnit });
});

exports.getAllBusinessUnits = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, search, status, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(name LIKE ? OR code LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [units, total] = await Promise.all([
    BusinessUnit.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    BusinessUnit.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(units.map(async (u) => {
    let headUser = null;
    if (u.head) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [u.head]);
      headUser = rows[0] || null;
    }
    return { ...u, head: headUser };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getBusinessUnitById = asyncHandler(async (req, res, next) => {
  const unit = await BusinessUnit.findById(req.params.id);
  if (!unit) {
    return next(new ErrorResponse('Business unit not found', 404));
  }

  const pool = getPool();
  let headUser = null;
  if (unit.head) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [unit.head]);
    headUser = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...unit, head: headUser } });
});

exports.updateBusinessUnit = asyncHandler(async (req, res, next) => {
  const { name, code, description, head, parentUnit, status, budget, targetRevenue, metadata } = req.body;

  if (name || code) {
    const conditions = ['id != ?'];
    const params = [req.params.id];
    if (name) { conditions.push('name = ?'); params.push(name); }
    if (code) { conditions.push('code = ?'); params.push(code.toUpperCase()); }
    const existing = await BusinessUnit.findOne(conditions.join(' OR '), params);
    if (existing) {
      return next(new ErrorResponse('Business unit with this name or code already exists', 400));
    }
  }

  if (parentUnit && parentUnit === req.params.id) {
    return next(new ErrorResponse('A business unit cannot be its own parent', 400));
  }

  if (parentUnit) {
    const parent = await BusinessUnit.findById(parentUnit);
    if (!parent) {
      return next(new ErrorResponse('Parent business unit not found', 404));
    }
  }

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (code !== undefined) updates.code = code.toUpperCase();
  if (description !== undefined) updates.description = description;
  if (head !== undefined) updates.head = head;
  if (parentUnit !== undefined) updates.parentUnit = parentUnit;
  if (status !== undefined) updates.status = status;
  if (budget !== undefined) updates.budget = budget;
  if (targetRevenue !== undefined) updates.targetRevenue = targetRevenue;
  if (metadata !== undefined) updates.metadata = metadata;

  if (Object.keys(updates).length === 0) {
    return next(new ErrorResponse('No updates provided', 400));
  }

  const unit = await BusinessUnit.update(req.params.id, updates);
  if (!unit) {
    return next(new ErrorResponse('Business unit not found', 404));
  }

  const pool = getPool();
  let headUser = null;
  if (unit.head) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [unit.head]);
    headUser = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...unit, head: headUser } });
});

exports.deleteBusinessUnit = asyncHandler(async (req, res, next) => {
  const unit = await BusinessUnit.findById(req.params.id);
  if (!unit) {
    return next(new ErrorResponse('Business unit not found', 404));
  }

  const pool = getPool();
  const [officeResult] = await pool.query('SELECT COUNT(*) as count FROM regional_offices WHERE businessUnit = ?', [unit.id]);
  const [childResult] = await pool.query('SELECT COUNT(*) as count FROM business_units WHERE parentUnit = ?', [unit.id]);
  const officeCount = officeResult[0].count;
  const childUnitCount = childResult[0].count;

  if (officeCount > 0 || childUnitCount > 0) {
    const refs = [];
    if (officeCount > 0) refs.push(`${officeCount} regional office(s)`);
    if (childUnitCount > 0) refs.push(`${childUnitCount} child unit(s)`);
    return next(new ErrorResponse(`Cannot delete business unit with existing references: ${refs.join(', ')}`, 400));
  }

  await BusinessUnit.delete(unit.id);
  res.status(200).json({ success: true, message: 'Business unit deleted' });
});

exports.getBusinessUnitTree = asyncHandler(async (req, res, next) => {
  const units = await BusinessUnit.find('', [], { orderBy: 'name ASC' });

  const pool = getPool();
  const enriched = await Promise.all(units.map(async (u) => {
    let headUser = null;
    if (u.head) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [u.head]);
      headUser = rows[0] || null;
    }
    return { ...u, head: headUser };
  }));

  const buildTree = (parentId = null) => {
    return enriched
      .filter((u) => String(u.parentUnit) === String(parentId))
      .map((u) => ({
        ...u,
        children: buildTree(u.id),
      }));
  };

  const tree = buildTree(null);

  res.status(200).json({ success: true, data: tree });
});

exports.createRegionalOffice = asyncHandler(async (req, res, next) => {
  const { name, code, businessUnit, stateManager, address, phone, email, states, status } = req.body;

  if (!businessUnit) {
    return next(new ErrorResponse('Business unit is required', 400));
  }

  const bu = await BusinessUnit.findById(businessUnit);
  if (!bu) {
    return next(new ErrorResponse('Business unit not found', 404));
  }

  const existing = await RegionalOffice.findOne('name = ? AND businessUnit = ?', [name, businessUnit]);
  if (!existing && code) {
    const existingCode = await RegionalOffice.findOne('code = ?', [code?.toUpperCase()]);
    if (existingCode) {
      return next(new ErrorResponse('Regional office with this name/code already exists for this business unit', 400));
    }
  } else if (existing) {
    return next(new ErrorResponse('Regional office with this name/code already exists for this business unit', 400));
  }

  const office = await RegionalOffice.create({
    name,
    code: code?.toUpperCase(),
    businessUnit,
    stateManager,
    address,
    phone,
    email,
    states,
    status,
  });

  res.status(201).json({ success: true, data: office });
});

exports.getAllRegionalOffices = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, search, status, businessUnit, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(name LIKE ? OR code LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (businessUnit) { conditions.push('businessUnit = ?'); params.push(businessUnit); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [offices, total] = await Promise.all([
    RegionalOffice.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    RegionalOffice.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(offices.map(async (o) => {
    let buInfo = null, smInfo = null;
    if (o.businessUnit) {
      const [rows] = await pool.query('SELECT id, name, code FROM business_units WHERE id = ?', [o.businessUnit]);
      buInfo = rows[0] || null;
    }
    if (o.stateManager) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [o.stateManager]);
      smInfo = rows[0] || null;
    }
    return { ...o, businessUnit: buInfo, stateManager: smInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getRegionalOfficesByBusinessUnit = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, status, sort = '-created_at' } = req.query;

  const conditions = ['businessUnit = ?'];
  const params = [req.params.businessUnitId];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [offices, total] = await Promise.all([
    RegionalOffice.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    RegionalOffice.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(offices.map(async (o) => {
    let smInfo = null;
    if (o.stateManager) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [o.stateManager]);
      smInfo = rows[0] || null;
    }
    return { ...o, stateManager: smInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getRegionalOfficeById = asyncHandler(async (req, res, next) => {
  const office = await RegionalOffice.findById(req.params.id);
  if (!office) {
    return next(new ErrorResponse('Regional office not found', 404));
  }

  const pool = getPool();
  let buInfo = null, smInfo = null;
  if (office.businessUnit) {
    const [rows] = await pool.query('SELECT id, name, code FROM business_units WHERE id = ?', [office.businessUnit]);
    buInfo = rows[0] || null;
  }
  if (office.stateManager) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [office.stateManager]);
    smInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...office, businessUnit: buInfo, stateManager: smInfo } });
});

exports.updateRegionalOffice = asyncHandler(async (req, res, next) => {
  const { name, code, businessUnit, stateManager, address, phone, email, states, status } = req.body;

  if (name || code || businessUnit) {
    const conditions = ['id != ?'];
    const params = [req.params.id];
    if (name && businessUnit) { conditions.push('(name = ? AND businessUnit = ?)'); params.push(name, businessUnit); }
    if (code) { conditions.push('code = ?'); params.push(code.toUpperCase()); }
    const existing = await RegionalOffice.findOne(conditions.join(' OR '), params);
    if (existing) {
      return next(new ErrorResponse('Regional office with this name/code already exists', 400));
    }
  }

  if (businessUnit) {
    const bu = await BusinessUnit.findById(businessUnit);
    if (!bu) {
      return next(new ErrorResponse('Business unit not found', 404));
    }
  }

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (code !== undefined) updates.code = code.toUpperCase();
  if (businessUnit !== undefined) updates.businessUnit = businessUnit;
  if (stateManager !== undefined) updates.stateManager = stateManager;
  if (address !== undefined) updates.address = address;
  if (phone !== undefined) updates.phone = phone;
  if (email !== undefined) updates.email = email;
  if (states !== undefined) updates.states = states;
  if (status !== undefined) updates.status = status;

  if (Object.keys(updates).length === 0) {
    return next(new ErrorResponse('No updates provided', 400));
  }

  const office = await RegionalOffice.update(req.params.id, updates);
  if (!office) {
    return next(new ErrorResponse('Regional office not found', 404));
  }

  const pool = getPool();
  let buInfo = null, smInfo = null;
  if (office.businessUnit) {
    const [rows] = await pool.query('SELECT id, name, code FROM business_units WHERE id = ?', [office.businessUnit]);
    buInfo = rows[0] || null;
  }
  if (office.stateManager) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [office.stateManager]);
    smInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...office, businessUnit: buInfo, stateManager: smInfo } });
});

exports.deleteRegionalOffice = asyncHandler(async (req, res, next) => {
  const office = await RegionalOffice.findById(req.params.id);
  if (!office) {
    return next(new ErrorResponse('Regional office not found', 404));
  }

  const pool = getPool();
  const [branchResult] = await pool.query('SELECT COUNT(*) as count FROM branches WHERE regionalOffice = ?', [office.id]);
  const branchCount = branchResult[0].count;
  if (branchCount > 0) {
    return next(new ErrorResponse(`Cannot delete regional office with ${branchCount} branch(es)`, 400));
  }

  await RegionalOffice.delete(office.id);
  res.status(200).json({ success: true, message: 'Regional office deleted' });
});

exports.createBranch = asyncHandler(async (req, res, next) => {
  const { name, code, regionalOffice, territoryManager, address, phone, email, districts, pincodes, status, location } = req.body;

  if (!regionalOffice) {
    return next(new ErrorResponse('Regional office is required', 400));
  }

  const ro = await RegionalOffice.findById(regionalOffice);
  if (!ro) {
    return next(new ErrorResponse('Regional office not found', 404));
  }

  const existing = await Branch.findOne('code = ?', [code?.toUpperCase()]);
  if (existing) {
    return next(new ErrorResponse('Branch with this code already exists', 400));
  }

  const branch = await Branch.create({
    name,
    code: code?.toUpperCase(),
    regionalOffice,
    territoryManager,
    address,
    phone,
    email,
    districts,
    pincodes,
    status,
    location,
  });

  res.status(201).json({ success: true, data: branch });
});

exports.getAllBranches = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, search, status, regionalOffice, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(name LIKE ? OR code LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (regionalOffice) { conditions.push('regionalOffice = ?'); params.push(regionalOffice); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [branches, total] = await Promise.all([
    Branch.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Branch.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(branches.map(async (b) => {
    let roInfo = null, tmInfo = null;
    if (b.regionalOffice) {
      const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [b.regionalOffice]);
      roInfo = rows[0] || null;
    }
    if (b.territoryManager) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [b.territoryManager]);
      tmInfo = rows[0] || null;
    }
    return { ...b, regionalOffice: roInfo, territoryManager: tmInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getBranchesByRegionalOffice = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, status, sort = '-created_at' } = req.query;

  const conditions = ['regionalOffice = ?'];
  const params = [req.params.regionalOfficeId];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [branches, total] = await Promise.all([
    Branch.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Branch.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(branches.map(async (b) => {
    let tmInfo = null;
    if (b.territoryManager) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [b.territoryManager]);
      tmInfo = rows[0] || null;
    }
    return { ...b, territoryManager: tmInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getBranchById = asyncHandler(async (req, res, next) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return next(new ErrorResponse('Branch not found', 404));
  }

  const pool = getPool();
  let roInfo = null, tmInfo = null;
  if (branch.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code, businessUnit FROM regional_offices WHERE id = ?', [branch.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (branch.territoryManager) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [branch.territoryManager]);
    tmInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...branch, regionalOffice: roInfo, territoryManager: tmInfo } });
});

exports.updateBranch = asyncHandler(async (req, res, next) => {
  const { name, code, regionalOffice, territoryManager, address, phone, email, districts, pincodes, status, location } = req.body;

  if (code) {
    const existing = await Branch.findOne('code = ? AND id != ?', [code.toUpperCase(), req.params.id]);
    if (existing) {
      return next(new ErrorResponse('Branch with this code already exists', 400));
    }
  }

  if (regionalOffice) {
    const ro = await RegionalOffice.findById(regionalOffice);
    if (!ro) {
      return next(new ErrorResponse('Regional office not found', 404));
    }
  }

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (code !== undefined) updates.code = code.toUpperCase();
  if (regionalOffice !== undefined) updates.regionalOffice = regionalOffice;
  if (territoryManager !== undefined) updates.territoryManager = territoryManager;
  if (address !== undefined) updates.address = address;
  if (phone !== undefined) updates.phone = phone;
  if (email !== undefined) updates.email = email;
  if (districts !== undefined) updates.districts = districts;
  if (pincodes !== undefined) updates.pincodes = pincodes;
  if (status !== undefined) updates.status = status;
  if (location !== undefined) updates.location = location;

  if (Object.keys(updates).length === 0) {
    return next(new ErrorResponse('No updates provided', 400));
  }

  const branch = await Branch.update(req.params.id, updates);
  if (!branch) {
    return next(new ErrorResponse('Branch not found', 404));
  }

  const pool = getPool();
  let roInfo = null, tmInfo = null;
  if (branch.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [branch.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (branch.territoryManager) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [branch.territoryManager]);
    tmInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...branch, regionalOffice: roInfo, territoryManager: tmInfo } });
});

exports.deleteBranch = asyncHandler(async (req, res, next) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return next(new ErrorResponse('Branch not found', 404));
  }

  const pool = getPool();
  const [territoryResult] = await pool.query('SELECT COUNT(*) as count FROM territories WHERE branch = ?', [branch.id]);
  const territoryCount = territoryResult[0].count;
  if (territoryCount > 0) {
    return next(new ErrorResponse(`Cannot delete branch with ${territoryCount} territor(y/ies)`, 400));
  }

  await Branch.delete(branch.id);
  res.status(200).json({ success: true, message: 'Branch deleted' });
});

exports.createTerritory = asyncHandler(async (req, res, next) => {
  const {
    name, code, fieldSalesOfficer, regionalOffice, branch,
    states, districts, cities, pincodes, industries, productCategories,
    status, priority,
  } = req.body;

  const existing = await Territory.findOne('code = ?', [code?.toUpperCase()]);
  if (existing) {
    return next(new ErrorResponse('Territory with this code already exists', 400));
  }

  if (regionalOffice) {
    const ro = await RegionalOffice.findById(regionalOffice);
    if (!ro) return next(new ErrorResponse('Regional office not found', 404));
  }

  if (branch) {
    const b = await Branch.findById(branch);
    if (!b) return next(new ErrorResponse('Branch not found', 404));
  }

  if (fieldSalesOfficer) {
    const fso = await User.findById(fieldSalesOfficer);
    if (!fso) return next(new ErrorResponse('Field sales officer not found', 404));
  }

  const territory = await Territory.create({
    name,
    code: code?.toUpperCase(),
    fieldSalesOfficer,
    regionalOffice,
    branch,
    states,
    districts,
    cities,
    pincodes,
    industries,
    productCategories,
    status: fieldSalesOfficer ? (status || 'active') : (status || 'unassigned'),
    priority,
  });

  res.status(201).json({ success: true, data: territory });
});

exports.getAllTerritories = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, search, status, state, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(name LIKE ? OR code LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (state) { conditions.push('JSON_CONTAINS(states, ?)'); params.push(JSON.stringify(state)); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [territories, total] = await Promise.all([
    Territory.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Territory.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(territories.map(async (t) => {
    let fsoInfo = null, roInfo = null, branchInfo = null;
    if (t.fieldSalesOfficer) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [t.fieldSalesOfficer]);
      fsoInfo = rows[0] || null;
    }
    if (t.regionalOffice) {
      const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [t.regionalOffice]);
      roInfo = rows[0] || null;
    }
    if (t.branch) {
      const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [t.branch]);
      branchInfo = rows[0] || null;
    }
    return { ...t, fieldSalesOfficer: fsoInfo, regionalOffice: roInfo, branch: branchInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getTerritoriesByFSO = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, status, sort = '-created_at' } = req.query;

  const conditions = ['fieldSalesOfficer = ?'];
  const params = [req.params.fsoId];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [territories, total] = await Promise.all([
    Territory.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Territory.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(territories.map(async (t) => {
    let roInfo = null, branchInfo = null;
    if (t.regionalOffice) {
      const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [t.regionalOffice]);
      roInfo = rows[0] || null;
    }
    if (t.branch) {
      const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [t.branch]);
      branchInfo = rows[0] || null;
    }
    return { ...t, regionalOffice: roInfo, branch: branchInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.getTerritoriesByState = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, status, sort = '-created_at' } = req.query;

  const conditions = ['JSON_CONTAINS(states, ?)'];
  const params = [JSON.stringify(req.params.state)];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [territories, total] = await Promise.all([
    Territory.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Territory.count(whereClause, params),
  ]);

  const pool = getPool();
  const enriched = await Promise.all(territories.map(async (t) => {
    let fsoInfo = null, roInfo = null, branchInfo = null;
    if (t.fieldSalesOfficer) {
      const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [t.fieldSalesOfficer]);
      fsoInfo = rows[0] || null;
    }
    if (t.regionalOffice) {
      const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [t.regionalOffice]);
      roInfo = rows[0] || null;
    }
    if (t.branch) {
      const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [t.branch]);
      branchInfo = rows[0] || null;
    }
    return { ...t, fieldSalesOfficer: fsoInfo, regionalOffice: roInfo, branch: branchInfo };
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enriched,
  });
});

exports.assignTerritory = asyncHandler(async (req, res, next) => {
  const { fieldSalesOfficer } = req.body;

  if (!fieldSalesOfficer) {
    return next(new ErrorResponse('Field sales officer is required', 400));
  }

  const fso = await User.findById(fieldSalesOfficer);
  if (!fso) {
    return next(new ErrorResponse('Field sales officer not found', 404));
  }

  const territory = await Territory.findById(req.params.id);
  if (!territory) {
    return next(new ErrorResponse('Territory not found', 404));
  }

  if (territory.fieldSalesOfficer && String(territory.fieldSalesOfficer) === String(fieldSalesOfficer)) {
    return next(new ErrorResponse('Territory is already assigned to this FSO', 400));
  }

  await Territory.update(territory.id, {
    fieldSalesOfficer,
    status: 'active',
  });

  const updated = await Territory.findById(territory.id);

  const pool = getPool();
  let fsoInfo = null, roInfo = null, branchInfo = null;
  if (updated.fieldSalesOfficer) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [updated.fieldSalesOfficer]);
    fsoInfo = rows[0] || null;
  }
  if (updated.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [updated.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (updated.branch) {
    const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [updated.branch]);
    branchInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...updated, fieldSalesOfficer: fsoInfo, regionalOffice: roInfo, branch: branchInfo } });
});

exports.unassignTerritory = asyncHandler(async (req, res, next) => {
  const territory = await Territory.findById(req.params.id);
  if (!territory) {
    return next(new ErrorResponse('Territory not found', 404));
  }

  if (!territory.fieldSalesOfficer) {
    return next(new ErrorResponse('Territory is already unassigned', 400));
  }

  await Territory.update(territory.id, {
    fieldSalesOfficer: null,
    status: 'unassigned',
  });

  const updated = await Territory.findById(territory.id);

  const pool = getPool();
  let roInfo = null, branchInfo = null;
  if (updated.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [updated.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (updated.branch) {
    const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [updated.branch]);
    branchInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...updated, regionalOffice: roInfo, branch: branchInfo } });
});

exports.getTerritoryById = asyncHandler(async (req, res, next) => {
  const territory = await Territory.findById(req.params.id);
  if (!territory) {
    return next(new ErrorResponse('Territory not found', 404));
  }

  const pool = getPool();
  let fsoInfo = null, roInfo = null, branchInfo = null;
  if (territory.fieldSalesOfficer) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [territory.fieldSalesOfficer]);
    fsoInfo = rows[0] || null;
  }
  if (territory.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [territory.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (territory.branch) {
    const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [territory.branch]);
    branchInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...territory, fieldSalesOfficer: fsoInfo, regionalOffice: roInfo, branch: branchInfo } });
});

exports.updateTerritory = asyncHandler(async (req, res, next) => {
  const {
    name, code, fieldSalesOfficer, regionalOffice, branch,
    states, districts, cities, pincodes, industries, productCategories,
    status, priority,
  } = req.body;

  if (code) {
    const existing = await Territory.findOne('code = ? AND id != ?', [code.toUpperCase(), req.params.id]);
    if (existing) {
      return next(new ErrorResponse('Territory with this code already exists', 400));
    }
  }

  if (regionalOffice) {
    const ro = await RegionalOffice.findById(regionalOffice);
    if (!ro) return next(new ErrorResponse('Regional office not found', 404));
  }

  if (branch) {
    const b = await Branch.findById(branch);
    if (!b) return next(new ErrorResponse('Branch not found', 404));
  }

  if (fieldSalesOfficer) {
    const fso = await User.findById(fieldSalesOfficer);
    if (!fso) return next(new ErrorResponse('Field sales officer not found', 404));
  }

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (code !== undefined) updates.code = code.toUpperCase();
  if (fieldSalesOfficer !== undefined) updates.fieldSalesOfficer = fieldSalesOfficer;
  if (regionalOffice !== undefined) updates.regionalOffice = regionalOffice;
  if (branch !== undefined) updates.branch = branch;
  if (states !== undefined) updates.states = states;
  if (districts !== undefined) updates.districts = districts;
  if (cities !== undefined) updates.cities = cities;
  if (pincodes !== undefined) updates.pincodes = pincodes;
  if (industries !== undefined) updates.industries = industries;
  if (productCategories !== undefined) updates.productCategories = productCategories;
  if (status !== undefined) updates.status = status;
  if (priority !== undefined) updates.priority = priority;

  if (Object.keys(updates).length === 0) {
    return next(new ErrorResponse('No updates provided', 400));
  }

  const territory = await Territory.update(req.params.id, updates);
  if (!territory) {
    return next(new ErrorResponse('Territory not found', 404));
  }

  const pool = getPool();
  let fsoInfo = null, roInfo = null, branchInfo = null;
  if (territory.fieldSalesOfficer) {
    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [territory.fieldSalesOfficer]);
    fsoInfo = rows[0] || null;
  }
  if (territory.regionalOffice) {
    const [rows] = await pool.query('SELECT id, name, code FROM regional_offices WHERE id = ?', [territory.regionalOffice]);
    roInfo = rows[0] || null;
  }
  if (territory.branch) {
    const [rows] = await pool.query('SELECT id, name, code FROM branches WHERE id = ?', [territory.branch]);
    branchInfo = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...territory, fieldSalesOfficer: fsoInfo, regionalOffice: roInfo, branch: branchInfo } });
});

exports.deleteTerritory = asyncHandler(async (req, res, next) => {
  const territory = await Territory.findById(req.params.id);
  if (!territory) {
    return next(new ErrorResponse('Territory not found', 404));
  }

  await Territory.delete(territory.id);
  res.status(200).json({ success: true, message: 'Territory deleted' });
});
