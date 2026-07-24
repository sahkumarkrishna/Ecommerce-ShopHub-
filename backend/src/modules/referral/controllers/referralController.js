const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Referral = require('../../../models/Referral');
const User = require('../../../models/User');
const Wallet = require('../../../models/Wallet');
const WalletTransaction = require('../../../models/WalletTransaction');
const Notification = require('../../../models/Notification');
const { getPool } = require('../../../config/db');
const crypto = require('crypto');

exports.getMyReferralCode = asyncHandler(async (req, res, next) => {
  let referral = await Referral.findOne('referrer = ?', [req.user.id]);

  if (referral) {
    return res.status(200).json({
      success: true,
      data: {
        code: referral.referralCode,
        referralCount: await Referral.count('referrer = ?', [req.user.id]),
      },
    });
  }

  let code;
  let codeExists = true;
  while (codeExists) {
    code = `REF-${req.user.id.toString().slice(-6).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    codeExists = await Referral.findOne('referralCode = ?', [code]);
  }

  res.status(200).json({
    success: true,
    data: {
      code,
      referralCount: 0,
      message: 'Referral code generated. Share it with others to earn bonuses.',
    },
  });
});

exports.getMyReferrals = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-created_at' } = req.query;

  const conditions = ['referrer = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [referrals, total] = await Promise.all([
    Referral.find(whereClause, params, { orderBy, limit: limitNum, offset }),
    Referral.count(whereClause, params),
  ]);

  res.status(200).json({
    success: true,
    count: referrals.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: referrals,
  });
});

exports.getReferralStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [totalResult] = await pool.query(
    'SELECT COUNT(*) as total FROM referrals WHERE referrer = ?', [req.user.id]
  );
  const totalReferred = totalResult[0].total;

  const [statusBreakdown] = await pool.query(
    'SELECT status as _id, COUNT(*) as count, COALESCE(SUM(bonusAmount), 0) as totalBonus FROM referrals WHERE referrer = ? GROUP BY status',
    [req.user.id]
  );

  const [bonusStatsResult] = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN status = 'bonus_paid' THEN bonusAmount ELSE 0 END), 0) as totalBonusesEarned,
      COALESCE(SUM(CASE WHEN status IN ('first_sale', 'pending') THEN bonusAmount ELSE 0 END), 0) as totalPending,
      COALESCE(SUM(CASE WHEN status = 'bonus_paid' THEN bonusAmount ELSE 0 END), 0) as totalPaid
    FROM referrals WHERE referrer = ?
  `, [req.user.id]);

  const recentReferrals = await Referral.find('referrer = ?', [req.user.id], { orderBy: 'created_at DESC', limit: 5 });

  const wallet = await Wallet.findOne('user = ?', [req.user.id]);

  res.status(200).json({
    success: true,
    data: {
      totalReferred,
      statusBreakdown,
      bonuses: bonusStatsResult[0] || {
        totalBonusesEarned: 0,
        totalPending: 0,
        totalPaid: 0,
      },
      walletBalance: wallet?.balances?.referral || 0,
      recentReferrals,
    },
  });
});

exports.processReferralBonus = asyncHandler(async (req, res, next) => {
  const { referralId, orderId } = req.body;

  if (!referralId) {
    return next(new ErrorResponse('Referral ID is required', 400));
  }

  const referral = await Referral.findById(referralId);

  if (!referral) {
    return next(new ErrorResponse('Referral not found', 404));
  }

  if (referral.status === 'bonus_paid') {
    return next(new ErrorResponse('Bonus already paid for this referral', 400));
  }

  if (referral.status === 'expired') {
    return next(new ErrorResponse('This referral has expired', 400));
  }

  let bonusAmount = 0;
  const referralConfig = {
    firstSaleBonus: 100,
    tier1Percentage: 10,
    tier2Percentage: 5,
    tier3Percentage: 2,
    maxChainLevels: 3,
    expiryDays: 90,
  };

  bonusAmount = referralConfig.firstSaleBonus;

  await Referral.update(referral.id, {
    status: 'bonus_paid',
    bonusAmount,
    bonusPaidAt: new Date(),
    firstSaleAt: referral.firstSaleAt || new Date(),
    firstSaleOrder: orderId || referral.firstSaleOrder,
  });

  let wallet = await Wallet.findOne('user = ?', [referral.referrer]);
  if (!wallet) {
    wallet = await Wallet.create({ user: referral.referrer });
  }

  await Wallet.update(wallet.id, {
    balances: { ...wallet.balances, referral: (wallet.balances.referral || 0) + bonusAmount },
    totalEarned: (wallet.totalEarned || 0) + bonusAmount,
  });

  await WalletTransaction.create({
    wallet: wallet.id,
    user: referral.referrer,
    type: 'credit',
    walletType: 'referral',
    amount: bonusAmount,
    balance: (wallet.balances.referral || 0) + bonusAmount,
    status: 'completed',
    reference: { type: 'referral', id: referral.id },
    description: 'Referral bonus for referring a user',
    processedBy: req.user?.id,
  });

  await Notification.create({
    recipient: referral.referrer,
    type: 'referral_bonus',
    title: 'Referral Bonus Earned!',
    message: `You earned ₹${bonusAmount} referral bonus for referring a user. The referred user made their first sale!`,
    data: { referralId: referral.id },
  });

  if (referral.chain && referral.chain.length > 0) {
    const chainBonuses = [
      { level: 2, percentage: referralConfig.tier2Percentage },
      { level: 3, percentage: referralConfig.tier3Percentage },
    ];

    for (const chainBonus of chainBonuses) {
      const chainEntry = referral.chain.find(c => c.level === chainBonus.level);
      if (!chainEntry || !chainEntry.user) continue;

      const chainUser = await User.findById(chainEntry.user);
      if (!chainUser) continue;

      let chainWallet = await Wallet.findOne('user = ?', [chainUser.id]);
      if (!chainWallet) {
        chainWallet = await Wallet.create({ user: chainUser.id });
      }

      const chainAmount = Math.round(bonusAmount * (chainBonus.percentage / 100));
      if (chainAmount <= 0) continue;

      await Wallet.update(chainWallet.id, {
        balances: { ...chainWallet.balances, referral: (chainWallet.balances.referral || 0) + chainAmount },
        totalEarned: (chainWallet.totalEarned || 0) + chainAmount,
      });

      await WalletTransaction.create({
        wallet: chainWallet.id,
        user: chainUser.id,
        type: 'credit',
        walletType: 'referral',
        amount: chainAmount,
        balance: (chainWallet.balances.referral || 0) + chainAmount,
        status: 'completed',
        reference: { type: 'referral', id: referral.id },
        description: `Level ${chainBonus.level} referral chain bonus`,
        processedBy: req.user?.id,
      });

      await Notification.create({
        recipient: chainUser.id,
        type: 'referral_chain_bonus',
        title: 'Referral Chain Bonus!',
        message: `You earned ₹${chainAmount} (Level ${chainBonus.level}) from your referral chain.`,
        data: { referralId: referral.id },
      });
    }
  }

  const updatedReferral = await Referral.findById(referralId);

  res.status(200).json({
    success: true,
    data: updatedReferral,
  });
});

exports.getReferralChain = asyncHandler(async (req, res, next) => {
  const referrals = await Referral.find('referrer = ?', [req.user.id], { orderBy: 'created_at DESC' });

  const chain = [];
  const referredUserIds = referrals.map(r => r.referred);

  let secondLevel = [];
  if (referredUserIds.length > 0) {
    const placeholders = referredUserIds.map(() => '?').join(',');
    secondLevel = await Referral.find(`referrer IN (${placeholders})`, referredUserIds, { orderBy: 'created_at DESC' });
  }

  const secondLevelReferredIds = secondLevel.map(r => r.referred);

  let thirdLevel = [];
  if (secondLevelReferredIds.length > 0) {
    const placeholders = secondLevelReferredIds.map(() => '?').join(',');
    thirdLevel = await Referral.find(`referrer IN (${placeholders})`, secondLevelReferredIds, { orderBy: 'created_at DESC' });
  }

  for (const ref of referrals) {
    const chainEntry = {
      level: 1,
      user: ref.referred,
      status: ref.status,
      bonusAmount: ref.bonusAmount,
      registeredAt: ref.created_at,
      firstSaleAt: ref.firstSaleAt,
      children: [],
    };

    const level2Refs = secondLevel.filter(
      s => String(s.referrer) === String(ref.referred)
    );

    for (const ref2 of level2Refs) {
      const chainEntry2 = {
        level: 2,
        user: ref2.referred,
        status: ref2.status,
        bonusAmount: ref2.bonusAmount,
        registeredAt: ref2.created_at,
        firstSaleAt: ref2.firstSaleAt,
        children: [],
      };

      const level3Refs = thirdLevel.filter(
        t => String(t.referrer) === String(ref2.referred)
      );

      for (const ref3 of level3Refs) {
        chainEntry2.children.push({
          level: 3,
          user: ref3.referred,
          status: ref3.status,
          bonusAmount: ref3.bonusAmount,
          registeredAt: ref3.created_at,
          firstSaleAt: ref3.firstSaleAt,
        });
      }

      chainEntry.children.push(chainEntry2);
    }

    chain.push(chainEntry);
  }

  const stats = {
    totalDirect: referrals.length,
    totalLevel2: secondLevel.length,
    totalLevel3: thirdLevel.length,
    totalBonus: referrals.reduce((sum, r) => sum + (r.bonusAmount || 0), 0)
      + secondLevel.reduce((sum, r) => sum + (r.bonusAmount || 0), 0)
      + thirdLevel.reduce((sum, r) => sum + (r.bonusAmount || 0), 0),
  };

  res.status(200).json({
    success: true,
    data: { stats, chain },
  });
});

exports.getReferralLeaderboard = asyncHandler(async (req, res, next) => {
  const { period, limit: limitParam = 20 } = req.query;
  const limitNum = parseInt(limitParam, 10);
  const pool = getPool();

  let dateCondition = '';
  const dateParams = [];
  if (period === 'month') {
    dateCondition = ' AND created_at >= ?';
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    dateParams.push(startOfMonth);
  } else if (period === 'quarter') {
    dateCondition = ' AND created_at >= ?';
    const now = new Date();
    const startOfQuarter = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
    dateParams.push(startOfQuarter);
  } else if (period === 'year') {
    dateCondition = ' AND created_at >= ?';
    const startOfYear = new Date(new Date().getFullYear(), 0, 1);
    dateParams.push(startOfYear);
  }

  const [leaderboard] = await pool.query(`
    SELECT
      r.referrer as _id,
      COUNT(*) as totalReferrals,
      COALESCE(SUM(CASE WHEN r.status = 'bonus_paid' THEN r.bonusAmount ELSE 0 END), 0) as totalBonusEarned,
      SUM(CASE WHEN r.status = 'bonus_paid' THEN 1 ELSE 0 END) as successfulReferrals,
      u.name, u.email, u.role
    FROM referrals r
    LEFT JOIN users u ON r.referrer = u.id
    WHERE 1=1 ${dateCondition}
    GROUP BY r.referrer, u.name, u.email, u.role
    ORDER BY totalBonusEarned DESC, totalReferrals DESC
    LIMIT ?
  `, [...dateParams, limitNum]);

  const [userRankResult] = await pool.query(`
    SELECT
      referrer as _id,
      COUNT(*) as totalReferrals,
      COALESCE(SUM(CASE WHEN status = 'bonus_paid' THEN bonusAmount ELSE 0 END), 0) as totalBonusEarned
    FROM referrals
    WHERE referrer = ? ${dateCondition}
    GROUP BY referrer
  `, [req.user.id, ...dateParams]);

  res.status(200).json({
    success: true,
    data: {
      leaderboard,
      myRank: userRankResult[0] || {
        id: req.user.id,
        totalReferrals: 0,
        totalBonusEarned: 0,
      },
      period: period || 'all-time',
    },
  });
});
