const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Wallet = require('../../../models/Wallet');
const WalletTransaction = require('../../../models/WalletTransaction');
const WithdrawalRequest = require('../../../models/WithdrawalRequest');
const { getPool } = require('../../../config/db');

// Helper: create wallet if not exists
const getOrCreateWallet = async (userId) => {
  let wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    wallet = await Wallet.create({ user: userId });
  }
  return wallet;
};

// Helper: create transaction record and update wallet balance atomically
const createTransaction = async ({ walletId, userId, type, walletType, amount, balance, reference, description, metadata, processedBy }) => {
  const transaction = await WalletTransaction.create({
    wallet: walletId,
    user: userId,
    type,
    walletType,
    amount,
    balance,
    reference,
    description,
    metadata,
    processedBy,
  });
  return transaction;
};

// Helper: validate walletType
const VALID_WALLET_TYPES = ['commission', 'bonus', 'cashback', 'referral'];

const validateWalletType = (walletType) => {
  if (!VALID_WALLET_TYPES.includes(walletType)) {
    throw new ErrorResponse(`Invalid wallet type. Must be one of: ${VALID_WALLET_TYPES.join(', ')}`, 400);
  }
};

// @desc    Get user's wallet with balances
// @route   GET /api/v1/wallet
// @access  Private
exports.getMyWallet = asyncHandler(async (req, res, next) => {
  const wallet = await getOrCreateWallet(req.user.id);
  res.status(200).json({ success: true, data: wallet });
});

// @desc    Get wallet transaction history
// @route   GET /api/v1/wallet/transactions
// @access  Private
exports.getWalletTransactions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, walletType, status, startDate, endDate, sort = '-createdAt' } = req.query;
  const wallet = await getOrCreateWallet(req.user.id);

  const query = { wallet: wallet.id };
  if (type) query.type = type;
  if (walletType) query.walletType = walletType;
  if (status) query.status = status;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [transactions, total] = await Promise.all([
    WalletTransaction.find(query, [], { orderBy, limit: limitNum, offset: skip }),
    WalletTransaction.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: transactions.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: transactions,
  });
});

// @desc    Credit amount to wallet
// @route   POST /api/v1/wallet/credit
// @access  Private/Admin
exports.creditWallet = asyncHandler(async (req, res, next) => {
  const { userId, walletType, amount, referenceType, referenceId, description, metadata } = req.body;

  if (!userId || !walletType || !amount) {
    return next(new ErrorResponse('Please provide userId, walletType, and amount', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  validateWalletType(walletType);

  const wallet = await getOrCreateWallet(userId);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot credit - wallet is ${wallet.status}`, 400));
  }

  const newBalance = (wallet.balances[walletType] || 0) + amount;
  const newTotalEarned = (wallet.totalEarned || 0) + amount;

  await Wallet.update(wallet.id, {
    balances: { ...wallet.balances, [walletType]: newBalance },
    totalEarned: newTotalEarned,
  });

  const transaction = await createTransaction({
    walletId: wallet.id,
    userId,
    type: 'credit',
    walletType,
    amount,
    balance: newBalance,
    reference: referenceType ? { type: referenceType, id: referenceId } : undefined,
    description: description || `Credited ₹${amount} to ${walletType} wallet`,
    metadata,
    processedBy: req.user.id,
  });

  const updatedWallet = await Wallet.findById(wallet.id);
  res.status(200).json({ success: true, data: { wallet: updatedWallet, transaction } });
});

// @desc    Debit amount from wallet
// @route   POST /api/v1/wallet/debit
// @access  Private/Admin
exports.debitWallet = asyncHandler(async (req, res, next) => {
  const { userId, walletType, amount, referenceType, referenceId, description, metadata } = req.body;

  if (!userId || !walletType || !amount) {
    return next(new ErrorResponse('Please provide userId, walletType, and amount', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  validateWalletType(walletType);

  const wallet = await getOrCreateWallet(userId);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot debit - wallet is ${wallet.status}`, 400));
  }
  if ((wallet.balances[walletType] || 0) < amount) {
    return next(new ErrorResponse(`Insufficient ${walletType} balance. Available: ₹${wallet.balances[walletType] || 0}`, 400));
  }

  const newBalance = wallet.balances[walletType] - amount;
  const newTotalWithdrawn = (wallet.totalWithdrawn || 0) + amount;

  await Wallet.update(wallet.id, {
    balances: { ...wallet.balances, [walletType]: newBalance },
    totalWithdrawn: newTotalWithdrawn,
  });

  const transaction = await createTransaction({
    walletId: wallet.id,
    userId,
    type: 'debit',
    walletType,
    amount,
    balance: newBalance,
    reference: referenceType ? { type: referenceType, id: referenceId } : undefined,
    description: description || `Debited ₹${amount} from ${walletType} wallet`,
    metadata,
    processedBy: req.user.id,
  });

  const updatedWallet = await Wallet.findById(wallet.id);
  res.status(200).json({ success: true, data: { wallet: updatedWallet, transaction } });
});

// @desc    Hold amount (for pending commissions)
// @route   POST /api/v1/wallet/hold
// @access  Private
exports.holdAmount = asyncHandler(async (req, res, next) => {
  const { walletType, amount, referenceType, referenceId, description, metadata } = req.body;

  if (!walletType || !amount) {
    return next(new ErrorResponse('Please provide walletType and amount', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  validateWalletType(walletType);

  const wallet = await getOrCreateWallet(req.user.id);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot hold amount - wallet is ${wallet.status}`, 400));
  }
  if ((wallet.balances[walletType] || 0) < amount) {
    return next(new ErrorResponse(`Insufficient ${walletType} balance to hold. Available: ₹${wallet.balances[walletType] || 0}`, 400));
  }

  const newBalance = wallet.balances[walletType] - amount;
  const newTotalHeld = (wallet.totalHeld || 0) + amount;

  await Wallet.update(wallet.id, {
    balances: { ...wallet.balances, [walletType]: newBalance },
    totalHeld: newTotalHeld,
  });

  const transaction = await createTransaction({
    walletId: wallet.id,
    userId: req.user.id,
    type: 'hold',
    walletType,
    amount,
    balance: newBalance,
    reference: referenceType ? { type: referenceType, id: referenceId } : undefined,
    description: description || `Held ₹${amount} from ${walletType} wallet`,
    metadata,
    processedBy: req.user.id,
  });

  const updatedWallet = await Wallet.findById(wallet.id);
  res.status(200).json({ success: true, data: { wallet: updatedWallet, transaction } });
});

// @desc    Release held amount
// @route   POST /api/v1/wallet/release
// @access  Private
exports.releaseAmount = asyncHandler(async (req, res, next) => {
  const { walletType, amount, referenceType, referenceId, description, metadata } = req.body;

  if (!walletType || !amount) {
    return next(new ErrorResponse('Please provide walletType and amount', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  validateWalletType(walletType);

  const wallet = await getOrCreateWallet(req.user.id);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot release amount - wallet is ${wallet.status}`, 400));
  }
  if ((wallet.totalHeld || 0) < amount) {
    return next(new ErrorResponse(`Insufficient held amount. Total held: ₹${wallet.totalHeld || 0}`, 400));
  }

  const newBalance = (wallet.balances[walletType] || 0) + amount;
  const newTotalHeld = wallet.totalHeld - amount;

  await Wallet.update(wallet.id, {
    balances: { ...wallet.balances, [walletType]: newBalance },
    totalHeld: newTotalHeld,
  });

  const transaction = await createTransaction({
    walletId: wallet.id,
    userId: req.user.id,
    type: 'released',
    walletType,
    amount,
    balance: newBalance,
    reference: referenceType ? { type: referenceType, id: referenceId } : undefined,
    description: description || `Released ₹${amount} to ${walletType} wallet`,
    metadata,
    processedBy: req.user.id,
  });

  const updatedWallet = await Wallet.findById(wallet.id);
  res.status(200).json({ success: true, data: { wallet: updatedWallet, transaction } });
});

// @desc    Request withdrawal
// @route   POST /api/v1/wallet/withdraw
// @access  Private
exports.requestWithdrawal = asyncHandler(async (req, res, next) => {
  const { amount, method, bankDetails, upiId, notes } = req.body;

  if (!amount || !method) {
    return next(new ErrorResponse('Please provide amount and method', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  if (!['bank_transfer', 'upi', 'wallet_transfer'].includes(method)) {
    return next(new ErrorResponse('Invalid withdrawal method', 400));
  }
  if (method === 'bank_transfer' && (!bankDetails || !bankDetails.accountNumber || !bankDetails.ifscCode)) {
    return next(new ErrorResponse('Bank details (accountNumber, ifscCode) are required for bank transfer', 400));
  }
  if (method === 'upi' && !upiId) {
    return next(new ErrorResponse('UPI ID is required for UPI withdrawal', 400));
  }

  const wallet = await getOrCreateWallet(req.user.id);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot request withdrawal - wallet is ${wallet.status}`, 400));
  }

  const totalAvailable = (wallet.balances.commission || 0) + (wallet.balances.bonus || 0) + (wallet.balances.cashback || 0) + (wallet.balances.referral || 0);
  if (totalAvailable < amount) {
    return next(new ErrorResponse(`Insufficient balance. Available: ₹${totalAvailable}`, 400));
  }

  // Check for pending withdrawal requests
  const pendingWithdrawal = await WithdrawalRequest.findOne({ user: req.user.id, status: { $in: ['pending', 'processing'] } });
  if (pendingWithdrawal) {
    return next(new ErrorResponse('You already have a pending withdrawal request', 400));
  }

  // Deduct from wallet balances proportionally (commission first, then others)
  let remaining = amount;
  const deductionOrder = ['commission', 'bonus', 'cashback', 'referral'];
  const deductions = {};
  const newBalances = { ...wallet.balances };

  for (const type of deductionOrder) {
    if (remaining <= 0) break;
    const available = newBalances[type] || 0;
    if (available > 0) {
      const deduct = Math.min(available, remaining);
      newBalances[type] = available - deduct;
      remaining -= deduct;
      deductions[type] = deduct;
    }
  }

  const newTotalWithdrawn = (wallet.totalWithdrawn || 0) + amount;

  await Wallet.update(wallet.id, {
    balances: newBalances,
    totalWithdrawn: newTotalWithdrawn,
  });

  const withdrawal = await WithdrawalRequest.create({
    user: req.user.id,
    wallet: wallet.id,
    amount,
    method,
    bankDetails: method === 'bank_transfer' ? bankDetails : undefined,
    upiId: method === 'upi' ? upiId : undefined,
    notes,
  });

  // Create debit transactions for each deduction
  for (const [type, deductAmount] of Object.entries(deductions)) {
    await createTransaction({
      walletId: wallet.id,
      userId: req.user.id,
      type: 'debit',
      walletType: type,
      amount: deductAmount,
      balance: newBalances[type],
      reference: { type: 'withdrawal', id: withdrawal.id },
      description: `Withdrawal request of ₹${amount} - deducted from ${type}`,
      metadata: { withdrawalId: withdrawal.id, method },
      processedBy: req.user.id,
    });
  }

  res.status(201).json({ success: true, data: withdrawal });
});

// @desc    Get user's withdrawal history
// @route   GET /api/v1/wallet/withdrawals
// @access  Private
exports.getMyWithdrawals = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-createdAt' } = req.query;

  const query = { user: req.user.id };
  if (status) query.status = status;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [withdrawals, total] = await Promise.all([
    WithdrawalRequest.find(query, [], { orderBy, limit: limitNum, offset: skip }),
    WithdrawalRequest.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: withdrawals.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: withdrawals,
  });
});

// @desc    Admin - get all withdrawal requests
// @route   GET /api/v1/wallet/withdrawals/all
// @access  Private/Admin
exports.getAllWithdrawals = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, method, userId, sort = '-createdAt' } = req.query;

  const query = {};
  if (status) query.status = status;
  if (method) query.method = method;
  if (userId) query.user = userId;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [withdrawals, total] = await Promise.all([
    WithdrawalRequest.find(query, [], { orderBy, limit: limitNum, offset: skip }),
    WithdrawalRequest.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: withdrawals.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: withdrawals,
  });
});

// @desc    Admin - process withdrawal (approve/reject)
// @route   PUT /api/v1/wallet/withdrawals/:id/process
// @access  Private/Admin
exports.processWithdrawal = asyncHandler(async (req, res, next) => {
  const { action, transactionRef, rejectionReason, notes } = req.body;
  const { id } = req.params;

  if (!action || !['approve', 'reject'].includes(action)) {
    return next(new ErrorResponse('Please provide action: approve or reject', 400));
  }

  const withdrawal = await WithdrawalRequest.findById(id);
  if (!withdrawal) {
    return next(new ErrorResponse('Withdrawal request not found', 404));
  }
  if (withdrawal.status !== 'pending' && withdrawal.status !== 'processing') {
    return next(new ErrorResponse(`Withdrawal request is already ${withdrawal.status}`, 400));
  }

  if (action === 'reject') {
    if (!rejectionReason) {
      return next(new ErrorResponse('Rejection reason is required', 400));
    }

    await WithdrawalRequest.update(withdrawal.id, {
      status: 'failed',
      rejectionReason,
      processedAt: new Date(),
      processedBy: req.user.id,
      notes,
    });

    // Refund the wallet
    const wallet = await Wallet.findById(withdrawal.wallet);
    if (wallet) {
      const pool = getPool();
      const [transactions] = await pool.query(
        'SELECT * FROM wallet_transactions WHERE wallet = ? AND type = ? AND JSON_EXTRACT(reference, "$.type") = ? AND JSON_EXTRACT(reference, "$.id") = ?',
        [wallet.id, 'debit', 'withdrawal', withdrawal.id]
      );

      let totalRefund = 0;
      const refundBalances = { ...wallet.balances };
      let refundTotalWithdrawn = wallet.totalWithdrawn || 0;

      for (const txn of transactions) {
        refundBalances[txn.walletType] = (refundBalances[txn.walletType] || 0) + txn.amount;
        refundTotalWithdrawn -= txn.amount;
        totalRefund += txn.amount;

        await createTransaction({
          walletId: wallet.id,
          userId: wallet.user,
          type: 'credit',
          walletType: txn.walletType,
          amount: txn.amount,
          balance: refundBalances[txn.walletType],
          reference: { type: 'withdrawal', id: withdrawal.id },
          description: `Refund for rejected withdrawal request #${withdrawal.id}`,
          metadata: { originalTransactionId: txn.id, reason: rejectionReason },
          processedBy: req.user.id,
        });
      }
      await Wallet.update(wallet.id, {
        balances: refundBalances,
        totalWithdrawn: refundTotalWithdrawn,
      });
    }
  }

  if (action === 'approve') {
    const updateData = {
      status: 'processing',
      processedAt: new Date(),
      processedBy: req.user.id,
    };
    if (transactionRef) updateData.transactionRef = transactionRef;
    if (notes) updateData.notes = notes;
    await WithdrawalRequest.update(withdrawal.id, updateData);
  }

  const updatedWithdrawal = await WithdrawalRequest.findById(withdrawal.id);
  res.status(200).json({ success: true, data: updatedWithdrawal });
});

// @desc    Get wallet summary (dashboard)
// @route   GET /api/v1/wallet/summary
// @access  Private
exports.getWalletSummary = asyncHandler(async (req, res, next) => {
  const wallet = await getOrCreateWallet(req.user.id);

  const totalAvailable = (wallet.balances.commission || 0) + (wallet.balances.bonus || 0) + (wallet.balances.cashback || 0) + (wallet.balances.referral || 0);

  // Recent transactions
  const recentTransactions = await WalletTransaction.find({ wallet: wallet.id }, [], { orderBy: 'createdAt DESC', limit: 10 });

  // Pending withdrawals
  const pendingWithdrawals = await WithdrawalRequest.countDocuments({
    user: req.user.id,
    status: { $in: ['pending', 'processing'] },
  });

  // Monthly earnings for current year
  const currentYear = new Date().getFullYear();
  const pool = getPool();
  const [monthlyEarnings] = await pool.query(
    `SELECT MONTH(created_at) as month, SUM(amount) as total, COUNT(*) as count
     FROM wallet_transactions
     WHERE user_id = ? AND type = 'credit' AND created_at >= ? AND created_at <= ?
     GROUP BY MONTH(created_at)
     ORDER BY month ASC`,
    [req.user.id, new Date(currentYear, 0, 1), new Date(currentYear, 11, 31, 23, 59, 59)]
  );

  res.status(200).json({
    success: true,
    data: {
      balances: wallet.balances,
      totalAvailable,
      totalEarned: wallet.totalEarned,
      totalWithdrawn: wallet.totalWithdrawn,
      totalHeld: wallet.totalHeld,
      status: wallet.status,
      pendingWithdrawals,
      recentTransactions,
      monthlyEarnings: monthlyEarnings || [],
    },
  });
});

// @desc    Transfer between wallet types
// @route   POST /api/v1/wallet/transfer
// @access  Private
exports.transferBetweenWallets = asyncHandler(async (req, res, next) => {
  const { fromWalletType, toWalletType, amount, description } = req.body;

  if (!fromWalletType || !toWalletType || !amount) {
    return next(new ErrorResponse('Please provide fromWalletType, toWalletType, and amount', 400));
  }
  if (fromWalletType === toWalletType) {
    return next(new ErrorResponse('Source and destination wallet types must be different', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than 0', 400));
  }
  validateWalletType(fromWalletType);
  validateWalletType(toWalletType);

  const wallet = await getOrCreateWallet(req.user.id);
  if (wallet.status !== 'active') {
    return next(new ErrorResponse(`Cannot transfer - wallet is ${wallet.status}`, 400));
  }
  if ((wallet.balances[fromWalletType] || 0) < amount) {
    return next(new ErrorResponse(`Insufficient ${fromWalletType} balance. Available: ₹${wallet.balances[fromWalletType] || 0}`, 400));
  }

  const newBalances = { ...wallet.balances };
  newBalances[fromWalletType] = (newBalances[fromWalletType] || 0) - amount;
  newBalances[toWalletType] = (newBalances[toWalletType] || 0) + amount;

  await Wallet.update(wallet.id, { balances: newBalances });

  // Create debit transaction
  const debitTxn = await createTransaction({
    walletId: wallet.id,
    userId: req.user.id,
    type: 'debit',
    walletType: fromWalletType,
    amount,
    balance: newBalances[fromWalletType],
    reference: { type: 'adjustment' },
    description: description || `Transferred ₹${amount} from ${fromWalletType} to ${toWalletType}`,
    metadata: { transferType: 'internal', toWalletType },
    processedBy: req.user.id,
  });

  // Create credit transaction
  const creditTxn = await createTransaction({
    walletId: wallet.id,
    userId: req.user.id,
    type: 'credit',
    walletType: toWalletType,
    amount,
    balance: newBalances[toWalletType],
    reference: { type: 'adjustment' },
    description: description || `Received ₹${amount} from ${fromWalletType}`,
    metadata: { transferType: 'internal', fromWalletType },
    processedBy: req.user.id,
  });

  const updatedWallet = await Wallet.findById(wallet.id);
  res.status(200).json({
    success: true,
    data: {
      wallet: updatedWallet,
      transactions: [debitTxn, creditTxn],
    },
  });
});
