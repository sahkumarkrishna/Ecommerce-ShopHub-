const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');

exports.getAddresses = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({ success: true, data: user?.address || {} });
});

exports.updateAddress = asyncHandler(async (req, res, next) => {
  const { street, city, state, postalCode, country } = req.body;

  const address = { street, city, state, postalCode, country: country || 'India' };
  await User.update(req.user.id, { address });
  const user = await User.findById(req.user.id);

  res.status(200).json({ success: true, data: user.address });
});
