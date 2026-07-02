import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { Company } from '../models/Company.js';
import { User } from '../models/User.js';
import { mailService } from '../services/mail.service.js';
import { notificationService } from '../services/notification.service.js';
import { AppError } from '../utils/AppError.js';

const generateVerificationCode = () => crypto.randomInt(100000, 999999).toString();
const generateTemporaryPassword = () => crypto.randomBytes(9).toString('base64url');

const createAccessToken = (user) => jwt.sign(
  { sub: user._id.toString(), role: user.role, status: user.status },
  config.jwt.accessSecret,
  { expiresIn: config.jwt.accessExpiresIn }
);

const createRefreshToken = (user) => jwt.sign(
  { sub: user._id.toString(), type: 'refresh' },
  config.jwt.refreshSecret,
  { expiresIn: config.jwt.refreshExpiresIn }
);

const issueTokens = async (user) => {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);

  await User.updateOne(
    { _id: user._id },
    { $addToSet: { refreshTokens: refreshToken } }
  );

  return { accessToken, refreshToken };
};

const responseUser = async (userId) => User
  .findById(userId)
  .populate('company')
  .select('-password -refreshTokens -verificationCode');

export const register = async (req, res) => {
  const { email, password } = req.body;
  const existingUser = await User.findOne({ email, deleted: false }).select('+password +verificationCode');

  if (existingUser?.status === 'verified') {
    throw AppError.conflict('Ya existe un usuario verificado con ese email');
  }

  let user = existingUser;
  const verificationCode = generateVerificationCode();

  if (user) {
    user.password = password;
    user.role = 'admin';
    user.status = 'pending';
    user.verificationCode = verificationCode;
    user.verificationAttempts = 3;
    user.refreshTokens = [];
    await user.save();
  } else {
    user = await User.create({
      email,
      password,
      role: 'admin',
      status: 'pending',
      verificationCode,
      verificationAttempts: 3
    });
  }

  notificationService.emit('user:registered', { userId: user._id.toString(), email: user.email });
  await mailService.sendVerificationCode({ to: user.email, code: verificationCode });

  const tokens = await issueTokens(user);
  const userPayload = await responseUser(user._id);

  res.status(201).json({
    success: true,
    data: {
      user: userPayload,
      ...tokens
    }
  });
};

export const validateEmail = async (req, res) => {
  const { code } = req.body;
  const user = await User.findById(req.user._id).select('+verificationCode');

  if (!user || user.deleted) {
    throw AppError.unauthorized('Usuario no válido');
  }

  if (user.status === 'verified') {
    return res.json({ success: true, message: 'El email ya estaba verificado' });
  }

  if (user.verificationAttempts <= 0) {
    throw AppError.tooManyRequests('Código bloqueado por demasiados intentos fallidos');
  }

  if (user.verificationCode !== code) {
    user.verificationAttempts -= 1;
    await user.save();

    if (user.verificationAttempts <= 0) {
      throw AppError.tooManyRequests('Se han agotado los intentos de validación');
    }

    throw AppError.badRequest(`Código incorrecto. Intentos restantes: ${user.verificationAttempts}`);
  }

  user.status = 'verified';
  user.verificationCode = null;
  user.verificationAttempts = 0;
  await user.save();

  notificationService.emit('user:verified', { userId: user._id.toString(), email: user.email });

  res.json({ success: true, message: 'Email verificado correctamente' });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, deleted: false }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw AppError.unauthorized('Email o contraseña incorrectos');
  }

  const tokens = await issueTokens(user);
  const userPayload = await responseUser(user._id);

  res.json({
    success: true,
    data: {
      user: userPayload,
      ...tokens
    }
  });
};

export const updatePersonalData = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('company');

  res.json({ success: true, data: { user } });
};

export const updateCompanyData = async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    throw AppError.unauthorized('Usuario no válido');
  }

  let payload;

  if (req.body.isFreelance) {
    const address = req.body.address ?? user.address;

    if (!user.name || !user.lastName || !user.nif || !address) {
      throw AppError.badRequest('Para autónomo primero completa nombre, apellidos, NIF y dirección');
    }

    payload = {
      name: `${user.name} ${user.lastName}`,
      cif: user.nif,
      address,
      isFreelance: true
    };
  } else {
    payload = req.body;
  }

  const existingCompany = await Company.findOne({ cif: payload.cif, deleted: false });

  if (existingCompany) {
    user.company = existingCompany._id;
    user.role = existingCompany.owner.equals(user._id) ? 'admin' : 'guest';
  } else {
    const company = await Company.create({
      owner: user._id,
      name: payload.name,
      cif: payload.cif,
      address: payload.address,
      isFreelance: payload.isFreelance
    });

    user.company = company._id;
    user.role = 'admin';
  }

  await user.save();

  const userPayload = await responseUser(user._id);
  res.json({ success: true, data: { user: userPayload } });
};

export const updateLogo = async (req, res) => {
  if (!req.user.company) {
    throw AppError.badRequest('El usuario no tiene compañía asociada');
  }

  if (!req.file) {
    throw AppError.badRequest('Debes subir una imagen en el campo logo');
  }

  const logoUrl = `/uploads/${req.file.filename}`;
  const company = await Company.findByIdAndUpdate(
    req.user.company,
    { logo: logoUrl },
    { new: true, runValidators: true }
  );

  res.json({ success: true, data: { company } });
};

export const getMe = async (req, res) => {
  const user = await responseUser(req.user._id);
  res.json({ success: true, data: { user } });
};

export const refresh = async (req, res) => {
  const { refreshToken } = req.body;
  const payload = jwt.verify(refreshToken, config.jwt.refreshSecret);

  if (payload.type !== 'refresh') {
    throw AppError.unauthorized('El token recibido no es un refresh token');
  }

  const user = await User.findOne({
    _id: payload.sub,
    deleted: false,
    refreshTokens: refreshToken
  });

  if (!user) {
    throw AppError.unauthorized('Refresh token inválido o revocado');
  }

  res.json({
    success: true,
    data: {
      accessToken: createAccessToken(user)
    }
  });
};

export const logout = async (req, res) => {
  const { refreshToken } = req.body ?? {};

  if (refreshToken) {
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { refreshTokens: refreshToken } }
    );
  } else {
    await User.updateOne(
      { _id: req.user._id },
      { $set: { refreshTokens: [] } }
    );
  }

  res.json({ success: true, message: 'Sesión cerrada correctamente' });
};

export const deleteMe = async (req, res) => {
  const soft = req.validatedQuery?.soft ?? true;

  if (soft) {
    await User.findByIdAndUpdate(req.user._id, {
      deleted: true,
      refreshTokens: []
    });
  } else {
    await User.deleteOne({ _id: req.user._id });
  }

  notificationService.emit('user:deleted', { userId: req.user._id.toString(), soft });

  res.json({ success: true, message: soft ? 'Usuario eliminado con soft delete' : 'Usuario eliminado definitivamente' });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw AppError.unauthorized('La contraseña actual no es correcta');
  }

  user.password = newPassword;
  user.refreshTokens = [];
  await user.save();

  res.json({ success: true, message: 'Contraseña actualizada correctamente' });
};

export const invite = async (req, res) => {
  if (!req.user.company) {
    throw AppError.badRequest('Para invitar compañeros primero debes tener una compañía asociada');
  }

  const existingUser = await User.findOne({ email: req.body.email, deleted: false });

  if (existingUser) {
    throw AppError.conflict('Ya existe un usuario con ese email');
  }

  const temporaryPassword = req.body.password ?? generateTemporaryPassword();
  const invitedUser = await User.create({
    email: req.body.email,
    password: temporaryPassword,
    name: req.body.name,
    lastName: req.body.lastName,
    nif: req.body.nif,
    address: req.body.address,
    company: req.user.company,
    role: 'guest',
    status: 'pending',
    verificationCode: generateVerificationCode(),
    verificationAttempts: 3
  });

  notificationService.emit('user:invited', {
    invitedBy: req.user._id.toString(),
    userId: invitedUser._id.toString(),
    email: invitedUser.email,
    company: req.user.company.toString()
  });

  res.status(201).json({
    success: true,
    data: {
      user: await responseUser(invitedUser._id),
      temporaryPassword: req.body.password ? undefined : temporaryPassword
    }
  });
};
