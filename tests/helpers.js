import request from 'supertest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';

export const address = {
  street: 'Gran Vía',
  number: '10',
  postal: '28013',
  city: 'Madrid',
  province: 'Madrid'
};

export const createAuthenticatedCompanyUser = async (email = 'admin@bildyapp.test') => {
  const password = 'Password123';

  const register = await request(app)
    .post('/api/user/register')
    .send({ email, password })
    .expect(201);

  const userInDb = await User.findOne({ email }).select('+verificationCode');

  await request(app)
    .put('/api/user/validation')
    .set('Authorization', `Bearer ${register.body.data.accessToken}`)
    .send({ code: userInDb.verificationCode })
    .expect(200);

  await request(app)
    .put('/api/user/register')
    .set('Authorization', `Bearer ${register.body.data.accessToken}`)
    .send({
      name: 'Jaime',
      lastName: 'Pérez',
      nif: '12345678Z',
      address
    })
    .expect(200);

  await request(app)
    .patch('/api/user/company')
    .set('Authorization', `Bearer ${register.body.data.accessToken}`)
    .send({
      isFreelance: false,
      name: 'BildyApp SL',
      cif: 'B12345678',
      address
    })
    .expect(200);

  return {
    token: register.body.data.accessToken,
    refreshToken: register.body.data.refreshToken,
    password
  };
};

export const createClient = async (token) => {
  const response = await request(app)
    .post('/api/client')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Cliente Demo SL',
      cif: 'B87654321',
      email: 'cliente@demo.test',
      phone: '600000000',
      address
    })
    .expect(201);

  return response.body.data.client;
};

export const createProject = async (token, clientId) => {
  const response = await request(app)
    .post('/api/project')
    .set('Authorization', `Bearer ${token}`)
    .send({
      client: clientId,
      name: 'Reforma oficina',
      projectCode: 'PR-001',
      address,
      email: 'obra@demo.test',
      notes: 'Proyecto de prueba',
      active: true
    })
    .expect(201);

  return response.body.data.project;
};
