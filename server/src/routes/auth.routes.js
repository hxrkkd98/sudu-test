import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginBody, registerBody } from '../validators/auth.schemas.js';

const router = Router();

router.post('/register', validate({ body: registerBody }), auth.register);
router.post('/login', validate({ body: loginBody }), auth.login);
router.post('/refresh', auth.refresh); // uses the HttpOnly refresh cookie
router.post('/logout', auth.logout);
router.post('/logout-all', requireAuth, auth.logoutAll);
router.get('/me', requireAuth, auth.me);

export default router;
