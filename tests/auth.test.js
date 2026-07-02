import request from 'supertest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { address } from './helpers.js';

describe('Auth y onboarding', () => {
  test('registra, valida email, completa onboarding y obtiene usuario con company poblada', async () => {
    const register = await request(app)
      .post('/api/user/register')
      .send({ email: 'USER@bildyapp.test', password: 'Password123' })
      .expect(201);

    expect(register.body.data.user.email).toBe('user@bildyapp.test');
    expect(register.body.data.accessToken).toBeTruthy();

    const userInDb = await User.findOne({ email: 'user@bildyapp.test' }).select('+verificationCode');

    await request(app)
      .put('/api/user/validation')
      .set('Authorization', `Bearer ${register.body.data.accessToken}`)
      .send({ code: userInDb.verificationCode })
      .expect(200);

    await request(app)
      .put('/api/user/register')
      .set('Authorization', `Bearer ${register.body.data.accessToken}`)
      .send({ name: 'Jaime', lastName: 'Pérez', nif: '12345678Z', address })
      .expect(200);

    await request(app)
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${register.body.data.accessToken}`)
      .send({ isFreelance: false, name: 'BildyApp SL', cif: 'B12345678', address })
      .expect(200);

    const me = await request(app)
      .get('/api/user')
      .set('Authorization', `Bearer ${register.body.data.accessToken}`)
      .expect(200);

    expect(me.body.data.user.company.name).toBe('BildyApp SL');
    expect(me.body.data.user.fullName).toBe('Jaime Pérez');
  });

  test('login, refresh y cambio de contraseña funcionan', async () => {
    const register = await request(app)
      .post('/api/user/register')
      .send({ email: 'login@bildyapp.test', password: 'Password123' })
      .expect(201);

    const login = await request(app)
      .post('/api/user/login')
      .send({ email: 'login@bildyapp.test', password: 'Password123' })
      .expect(200);

    await request(app)
      .post('/api/user/refresh')
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(200);

    await request(app)
      .put('/api/user/password')
      .set('Authorization', `Bearer ${register.body.data.accessToken}`)
      .send({ currentPassword: 'Password123', newPassword: 'Password456' })
      .expect(200);
  });
});
