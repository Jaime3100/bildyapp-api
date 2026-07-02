import { Router } from 'express';
import {
  changePassword,
  deleteMe,
  getMe,
  invite,
  login,
  logout,
  refresh,
  register,
  updateCompanyData,
  updateLogo,
  updatePersonalData,
  validateEmail
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';
import { uploadLogo } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  companyDataSchema,
  deleteUserSchema,
  inviteSchema,
  loginSchema,
  logoutSchema,
  personalDataSchema,
  refreshSchema,
  registerSchema,
  validationSchema
} from '../validators/user.validator.js';

export const userRouter = Router();

userRouter.post('/register', validate(registerSchema), register);
userRouter.put('/validation', authenticate, validate(validationSchema), validateEmail);
userRouter.post('/login', validate(loginSchema), login);
userRouter.put('/register', authenticate, validate(personalDataSchema), updatePersonalData);
userRouter.patch('/company', authenticate, validate(companyDataSchema), updateCompanyData);
userRouter.patch('/logo', authenticate, uploadLogo.single('logo'), updateLogo);
userRouter.get('/', authenticate, getMe);
userRouter.post('/refresh', validate(refreshSchema), refresh);
userRouter.post('/logout', authenticate, validate(logoutSchema), logout);
userRouter.delete('/', authenticate, validate(deleteUserSchema), deleteMe);
userRouter.put('/password', authenticate, validate(changePasswordSchema), changePassword);
userRouter.post('/invite', authenticate, authorizeRoles('admin'), validate(inviteSchema), invite);
