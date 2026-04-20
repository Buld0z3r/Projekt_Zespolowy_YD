import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimit.js';
import * as adminController from '../controllers/adminController.js';

const router = Router();

router.use(apiLimiter);
router.use(requireAdmin);

router.get('/stats', adminController.getSystemStats);
router.get('/users', adminController.listUsers);
router.get('/users/:userId', adminController.getUser);
router.patch('/users/:userId/role', adminController.updateUserRole);
router.patch('/users/:userId/password', adminController.resetUserPassword);
router.delete('/users/:userId', adminController.deleteUser);
router.delete('/users/:userId/history', adminController.deleteUserHistory);

export default router;
