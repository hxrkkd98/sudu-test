import { Router } from 'express';
import * as orders from '../controllers/orders.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderBody, listOrdersQuery, orderIdParams, updateOrderBody } from '../validators/orders.schemas.js';

const router = Router();

router.use(requireAuth); // every /api/orders route needs a valid access token (FR-OPT-01)

router.get('/', validate({ query: listOrdersQuery }), orders.list);
router.get('/summary', orders.summary);
router.post('/', validate({ body: createOrderBody }), orders.create);
router.patch('/:id', validate({ params: orderIdParams, body: updateOrderBody }), orders.updateStatus);

export default router;
