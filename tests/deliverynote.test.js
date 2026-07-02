import request from 'supertest';
import { app } from '../src/app.js';
import { createAuthenticatedCompanyUser, createClient, createProject } from './helpers.js';

describe('Albaranes', () => {
  test('crea albarán de horas, lista, obtiene y descarga PDF', async () => {
    const { token } = await createAuthenticatedCompanyUser();
    const client = await createClient(token);
    const project = await createProject(token, client._id);

    const create = await request(app)
      .post('/api/deliverynote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        project: project._id,
        format: 'hours',
        description: 'Trabajo de instalación',
        workDate: '2025-01-15',
        workers: [{ name: 'Operario 1', hours: 4 }, { name: 'Operario 2', hours: 3 }]
      })
      .expect(201);

    expect(create.body.data.deliveryNote.client._id).toBe(client._id);

    await request(app)
      .get(`/api/deliverynote?project=${project._id}&format=hours&signed=false`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .get(`/api/deliverynote/${create.body.data.deliveryNote._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .get(`/api/deliverynote/pdf/${create.body.data.deliveryNote._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect('Content-Type', /pdf/)
      .expect(200);
  });

  test('firma albarán de material y bloquea su borrado', async () => {
    const { token } = await createAuthenticatedCompanyUser('sign@bildyapp.test');
    const client = await createClient(token);
    const project = await createProject(token, client._id);

    const create = await request(app)
      .post('/api/deliverynote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        project: project._id,
        format: 'material',
        description: 'Entrega de cemento',
        workDate: '2025-01-16',
        material: 'Cemento',
        quantity: 10,
        unit: 'sacos'
      })
      .expect(201);

    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
      'base64'
    );

    await request(app)
      .patch(`/api/deliverynote/${create.body.data.deliveryNote._id}/sign`)
      .set('Authorization', `Bearer ${token}`)
      .attach('signature', tinyPng, 'signature.png')
      .expect(200);

    await request(app)
      .delete(`/api/deliverynote/${create.body.data.deliveryNote._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);
  });
});
