import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { JwtService } from '@nestjs/jwt';

describe('Polling Permissions (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let adminToken: string;
  let userToken: string;
  let pollId: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    jwtService = moduleFixture.get<JwtService>(JwtService);
    
    // Create test tokens
    adminToken = jwtService.sign({ 
      sub: 'admin-id', 
      email: 'admin@test.com', 
      role: 'admin' 
    });
    
    userToken = jwtService.sign({ 
      sub: 'user-id', 
      email: 'user@test.com', 
      role: 'user' 
    });

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Admin Permissions', () => {
    it('should allow admin to create polls', async () => {
      const response = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test Poll',
          description: 'Test Description',
          isPublic: true,
          expiresInMinutes: 60,
          options: [
            { text: 'Option 1' },
            { text: 'Option 2' }
          ]
        })
        .expect(201);

      pollId = response.body.id;
      expect(response.body.title).toBe('Test Poll');
    });

    it('should allow admin to view all active polls', async () => {
      await request(app.getHttpServer())
        .get('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should allow admin to view all expired polls', async () => {
      await request(app.getHttpServer())
        .get('/polls/expired')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should allow admin to toggle poll visibility', async () => {
      // First create a poll
      const createResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Visibility Test Poll',
          description: 'Test Description',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        });

      const pollId = createResponse.body.id;

      // Toggle visibility
      await request(app.getHttpServer())
        .put(`/polls/${pollId}/visibility`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should allow admin to set poll public/private status', async () => {
      // First create a poll
      const createResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Public Status Test Poll',
          description: 'Test Description',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        });

      const pollId = createResponse.body.id;

      // Set to private
      await request(app.getHttpServer())
        .put(`/polls/${pollId}/public`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isPublic: false })
        .expect(200);
    });
  });

  describe('User Permissions', () => {
    it('should prevent user from creating polls', async () => {
      await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Test Poll',
          description: 'Test Description',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        })
        .expect(403);
    });

    it('should allow user to view active polls they have access to', async () => {
      await request(app.getHttpServer())
        .get('/polls')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('should allow user to view only expired public polls', async () => {
      const response = await request(app.getHttpServer())
        .get('/polls/expired')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      // All returned polls should be public
      response.body.forEach(poll => {
        expect(poll.isPublic).toBe(true);
      });
    });

    it('should prevent user from toggling poll visibility', async () => {
      // First create a poll as admin
      const createResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'User Access Test Poll',
          description: 'Test Description',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        });

      const pollId = createResponse.body.id;

      // Try to toggle visibility as user
      await request(app.getHttpServer())
        .put(`/polls/${pollId}/visibility`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should prevent user from accessing private poll results when expired', async () => {
      // This test would require creating an expired private poll
      // and verifying user cannot access its results
      // Implementation depends on your test database setup
    });
  });

  describe('Poll Access Control', () => {
    it('should allow access to public polls for all users', async () => {
      // Create public poll as admin
      const createResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Public Access Test',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        });

      const pollId = createResponse.body.id;

      // Both admin and user should be able to access
      await request(app.getHttpServer())
        .get(`/polls/${pollId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/polls/${pollId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('should restrict private poll access to authorized users only', async () => {
      // Create private poll as admin
      const createResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Private Access Test',
          isPublic: false,
          expiresInMinutes: 60,
          options: [{ text: 'Option 1' }]
        });

      const pollId = createResponse.body.id;

      // Admin should be able to access
      await request(app.getHttpServer())
        .get(`/polls/${pollId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Regular user should be denied access
      await request(app.getHttpServer())
        .get(`/polls/${pollId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });
});
