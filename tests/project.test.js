import request from 'supertest';
import { app } from '../src/app.js';
import { address, createAuthenticatedCompanyUser, createClient, createProject } from './helpers.js';

describe('Proyectos', () => {
  test('crea, lista, obtiene, actualiza, archiva y restaura proyectos', async () => {
    const { token } = await createAuthenticatedCompanyUser();
    const client = await createClient(token);
    const project = await createProject(token, client._id);

    const list = await request(app)
      .get(`/api/project?page=1&limit=5&client=${client._id}&active=true`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(list.body.data.items).toHaveLength(1);

    await request(app)
      .get(`/api/project/${project._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const update = await request(app)
      .put(`/api/project/${project._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Reforma actualizada', address, active: false })
      .expect(200);

    expect(update.body.data.project.active).toBe(false);

    await request(app)
      .delete(`/api/project/${project._id}?soft=true`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .get('/api/project/archived')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .patch(`/api/project/${project._id}/restore`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });
});
