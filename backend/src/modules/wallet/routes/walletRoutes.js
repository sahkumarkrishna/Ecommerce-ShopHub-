const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);

router.get('/', walletController.getMyWallet);
router.get('/transactions', walletController.getWalletTransactions);
router.get('/summary', walletController.getWalletSummary);

router.post('/credit', authorize('admin', 'super_admin'), walletController.creditWallet);
router.post('/debit', authorize('admin', 'super_admin'), walletController.debitWallet);

router.post('/hold', walletController.holdAmount);
router.post('/release', walletController.releaseAmount);

router.post('/transfer', walletController.transferBetweenWallets);

router.post('/withdraw', walletController.requestWithdrawal);
router.get('/withdrawals', walletController.getMyWithdrawals);
router.get('/withdrawals/all', authorize('admin', 'super_admin'), walletController.getAllWithdrawals);
router.put('/withdrawals/:id/process', authorize('admin', 'super_admin'), walletController.processWithdrawal);

module.exports = router;
