import { Router } from 'express';
import { register, login, getProfile, logout, verifyEmail } from '../controllers/authController';
import { authenticateToken } from '../middlewares/auth';
import { authValidation } from '../utils/validation';

const router = Router();

// Public routes
router.post('/register', authValidation.register, register);
router.post('/login', authValidation.login, login);
router.get('/verify-email', verifyEmail);

// Protected routes
router.get('/profile', authenticateToken, getProfile);
router.post('/logout', authenticateToken, logout);

export default router;
