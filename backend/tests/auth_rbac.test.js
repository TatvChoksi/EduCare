import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { env } from '../src/config/env.js';

describe('Auth, RBAC, and Health API', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await mongoose.connect(env.MONGO_URI);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('GET /api/health returns 200 and database connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  it('GET /api/standards returns seeded standards', async () => {
    const res = await request(app).get('/api/standards');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(7);
  });

  it('Rejects unauthenticated access to protected student routes', async () => {
    const res = await request(app).get('/api/students/dashboard');
    expect(res.statusCode).toBe(401);
  });

  it('Logs in seeded student and blocks access to admin dashboard (RBAC)', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@edunova.local', password: 'Password@123' });

    expect(loginRes.statusCode).toBe(200);
    const token = loginRes.body.data.accessToken;
    expect(token).toBeTruthy();

    const studentDash = await request(app)
      .get('/api/students/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(studentDash.statusCode).toBe(200);

    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(adminDash.statusCode).toBe(403);
  });

  it('Logs in seeded tutor and fetches assigned students', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tutor@edunova.local', password: 'Password@123' });

    expect(loginRes.statusCode).toBe(200);
    const token = loginRes.body.data.accessToken;

    const tutorDash = await request(app)
      .get('/api/tutor/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(tutorDash.statusCode).toBe(200);
    expect(tutorDash.body.data.totalAssignedStudents).toBeGreaterThanOrEqual(1);
  });
});
