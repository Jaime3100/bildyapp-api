import request from 'supertest';
import { app } from '../src/app.js';
import { address, createAuthenticatedCompanyUser, createClient } from './helpers.js';

describe('Clientes', () => {
  test('crea, lista, obtiene, actualiza, archiva y restaura clientes', async () => {
    const { token } = await createAuthenticatedCompanyUser();
    const client = await createClient(token);

    const list = await request(app)
      .get('/api/client?page=1&limit=5&name=Cliente')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.pagination.totalItems).toBe(1);

    await request(app)
      .get(`/api/client/${client._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const update = await request(app)
      .put(`/api/client/${client._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Cliente Actualizado SL', address })
      .expect(200);

    expect(update.body.data.client.name).toBe('Cliente Actualizado SL');

    await request(app)
      .delete(`/api/client/${client._id}?soft=true`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const archived = await request(app)
      .get('/api/client/archived')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(archived.body.data.clients).toHaveLength(1);

    await request(app)
      .patch(`/api/client/${client._id}/restore`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });
});
