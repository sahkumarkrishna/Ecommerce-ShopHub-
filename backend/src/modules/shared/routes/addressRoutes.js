const express = require('express');
const router = express.Router();
const { protect } = require('../../../middleware/auth');
const { getAddresses, updateAddress } = require('../controllers/addressController');

router.use(protect);
router.get('/', getAddresses);
router.put('/', updateAddress);

module.exports = router;
