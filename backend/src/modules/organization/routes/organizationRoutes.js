const express = require('express');
const router = express.Router();
const controller = require('../controllers/organizationController');
const { protect, authorize } = require('../../../middleware/auth');

// All routes require authentication
router.use(protect);

// ===========================
// BUSINESS UNIT
// ===========================
router.get('/units/tree', controller.getBusinessUnitTree);
router.get('/units', controller.getAllBusinessUnits);
router.get('/units/:id', controller.getBusinessUnitById);

router.post('/units', authorize('super_admin', 'admin'), controller.createBusinessUnit);
router.put('/units/:id', authorize('super_admin', 'admin'), controller.updateBusinessUnit);
router.delete('/units/:id', authorize('super_admin', 'admin'), controller.deleteBusinessUnit);

// ===========================
// REGIONAL OFFICE
// ===========================
router.get('/offices', controller.getAllRegionalOffices);
router.get('/offices/unit/:businessUnitId', controller.getRegionalOfficesByBusinessUnit);
router.get('/offices/:id', controller.getRegionalOfficeById);

router.post('/offices', authorize('super_admin', 'admin'), controller.createRegionalOffice);
router.put('/offices/:id', authorize('super_admin', 'admin'), controller.updateRegionalOffice);
router.delete('/offices/:id', authorize('super_admin', 'admin'), controller.deleteRegionalOffice);

// ===========================
// BRANCH
// ===========================
router.get('/branches', controller.getAllBranches);
router.get('/branches/office/:regionalOfficeId', controller.getBranchesByRegionalOffice);
router.get('/branches/:id', controller.getBranchById);

router.post('/branches', authorize('super_admin', 'admin'), controller.createBranch);
router.put('/branches/:id', authorize('super_admin', 'admin'), controller.updateBranch);
router.delete('/branches/:id', authorize('super_admin', 'admin'), controller.deleteBranch);

// ===========================
// TERRITORY
// ===========================
router.get('/territories', controller.getAllTerritories);
router.get('/territories/fso/:fsoId', controller.getTerritoriesByFSO);
router.get('/territories/state/:state', controller.getTerritoriesByState);
router.get('/territories/:id', controller.getTerritoryById);

router.post('/territories', authorize('super_admin', 'admin'), controller.createTerritory);
router.put('/territories/:id', authorize('super_admin', 'admin'), controller.updateTerritory);
router.delete('/territories/:id', authorize('super_admin', 'admin'), controller.deleteTerritory);
router.put('/territories/:id/assign', authorize('super_admin', 'admin'), controller.assignTerritory);
router.put('/territories/:id/unassign', authorize('super_admin', 'admin'), controller.unassignTerritory);

module.exports = router;
