const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Seller = require('../../../models/Seller');
const { getPool } = require('../../../config/db');

const SELLER_FIELDS = [
  'business_name', 'owner_name', 'email', 'phone',
  'gst_number', 'pan_number',
  'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
  'company_logo', 'business_registration_number', 'business_category',
  'website', 'business_description',
  'bank_account_number', 'bank_ifsc', 'bank_holder_name', 'bank_name',
  'upi_id',
];

const FIELD_MAP = {
  businessName: 'business_name', ownerName: 'owner_name',
  gstNumber: 'gst_number', panNumber: 'pan_number',
  addressLine1: 'address_line1', addressLine2: 'address_line2',
  address: 'address_line1',
  postalCode: 'postal_code', pincode: 'postal_code',
  businessRegistrationNumber: 'business_registration_number',
  businessCategory: 'business_category',
  businessDescription: 'business_description',
  bankAccountNumber: 'bank_account_number',
  bankIfsc: 'bank_ifsc', bankHolderName: 'bank_holder_name',
  bankName: 'bank_name', upiId: 'upi_id',
};

function mapFields(body) {
  const updates = {};
  for (const [key, val] of Object.entries(body)) {
    if (val === undefined || val === null) continue;
    const dbKey = FIELD_MAP[key] || (SELLER_FIELDS.includes(key) ? key : null);
    if (dbKey) updates[dbKey] = val;
  }
  return updates;
}

exports.getSellers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, profile_status, search, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const conditions = ['1=1'];
  const params = [];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (profile_status) { conditions.push('profile_status = ?'); params.push(profile_status); }
  if (search) {
    conditions.push('(business_name LIKE ? OR owner_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');
  const [sellers, total] = await Promise.all([
    Seller.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Seller.count(whereClause, params),
  ]);

  res.status(200).json({ success: true, count: sellers.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: sellers });
});

exports.getSeller = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  res.status(200).json({ success: true, data: seller });
});

exports.createSeller = asyncHandler(async (req, res, next) => {
  const payload = { user_id: req.user.id };
  for (const field of SELLER_FIELDS) {
    const camel = Object.keys(FIELD_MAP).find(k => FIELD_MAP[k] === field) || field;
    payload[field] = req.body[field] || req.body[camel] || null;
  }
  payload.status = req.body.status || 'active';
  payload.profile_status = req.body.profile_status || 'pending';

  const seller = await Seller.create(payload);
  res.status(201).json({ success: true, data: seller });
});

exports.updateSeller = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));

  const updates = mapFields(req.body);
  const updated = await Seller.update(req.params.id, updates);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteSeller = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  await Seller.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Seller deleted' });
});

exports.verifySeller = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  const updated = await Seller.update(req.params.id, { is_verified: true });
  res.status(200).json({ success: true, data: updated });
});

exports.approveSellerProfile = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  const updated = await Seller.update(req.params.id, { profile_status: 'approved', approved_at: new Date(), profile_rejection_reason: null });
  res.status(200).json({ success: true, data: updated });
});

exports.rejectSellerProfile = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  const updated = await Seller.update(req.params.id, { profile_status: 'rejected', profile_rejection_reason: req.body.reason || null });
  res.status(200).json({ success: true, data: updated });
});

exports.pendingSellerProfile = asyncHandler(async (req, res, next) => {
  const seller = await Seller.findOne('id = ?', [req.params.id]);
  if (!seller) return next(new ErrorResponse('Seller not found', 404));
  if (seller.profile_status === 'pending') return res.status(200).json({ success: true, data: seller });
  const updated = await Seller.update(req.params.id, { profile_status: 'pending', profile_rejection_reason: null });
  res.status(200).json({ success: true, data: updated });
});

exports.getSellerStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN is_verified = 0 OR is_verified IS NULL THEN 1 ELSE 0 END) as pendingVerification,
      SUM(CASE WHEN profile_status = 'pending' THEN 1 ELSE 0 END) as pendingProfile,
      SUM(CASE WHEN profile_status = 'approved' THEN 1 ELSE 0 END) as approvedProfile,
      SUM(CASE WHEN profile_status = 'rejected' THEN 1 ELSE 0 END) as rejectedProfile
    FROM sellers
  `);
  res.status(200).json({ success: true, data: rows[0] || { total: 0, verified: 0, active: 0, pendingVerification: 0, pendingProfile: 0, approvedProfile: 0, rejectedProfile: 0 } });
});
