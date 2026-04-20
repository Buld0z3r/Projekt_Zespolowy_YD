import express from 'express';
import * as currenciesController from '../controllers/currenciesController.js';

const router = express.Router();

router.get('/', currenciesController.getAllCurrencies);

export default router;
