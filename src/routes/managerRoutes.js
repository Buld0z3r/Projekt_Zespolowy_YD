import { Router } from 'express';
import { requireManager } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimit.js';
import * as managerController from '../controllers/managerController.js';

const router = Router();

router.use(apiLimiter);
router.use(requireManager);

router.get('/users', managerController.listUsers);
router.get('/users/:userId', managerController.getUser);
router.patch('/users/:userId/email', managerController.updateUserEmail);
router.patch('/users/:userId/password', managerController.resetUserPassword);
router.delete('/users/:userId/history', managerController.deleteUserHistory);

export default router;
