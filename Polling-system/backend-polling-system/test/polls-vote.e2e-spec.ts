import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Poll } from '../src/polls/entities/poll.entity';
import { PollOption } from '../src/polls/entities/poll-option.entity';
import { Vote } from '../src/polls/entities/vote.entity';
import { User } from '../src/auth/entities/auth.entity';

describe('Polls Vote API (e2e)', () => {
  let app: INestApplication;
  let pollRepository: Repository<Poll>;
  let pollOptionRepository: Repository<PollOption>;
  let voteRepository: Repository<Vote>;
  let userRepository: Repository<User>;
  
  let adminToken: string;
  let userToken: string;
  let testPollId: string;
  let testOptionId: string;
  let adminUserId: string;
  let regularUserId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    pollRepository = moduleFixture.get<Repository<Poll>>(getRepositoryToken(Poll));
    pollOptionRepository = moduleFixture.get<Repository<PollOption>>(getRepositoryToken(PollOption));
    voteRepository = moduleFixture.get<Repository<Vote>>(getRepositoryToken(Vote));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Setup and Authentication', () => {
    it('should register an admin user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Admin User',
          email: `admin-${Date.now()}@test.com`,
          password: 'Admin123!',
          role: 'admin',
        })
        .expect(201);

      expect(response.body).toHaveProperty('access_token');
      adminToken = response.body.access_token;
      
      // Decode token to get userId (basic extraction)
      const payload = JSON.parse(Buffer.from(adminToken.split('.')[1], 'base64').toString());
      adminUserId = payload.sub;
    });

    it('should register a regular user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Regular User',
          email: `user-${Date.now()}@test.com`,
          password: 'User123!',
          role: 'user',
        })
        .expect(201);

      expect(response.body).toHaveProperty('access_token');
      userToken = response.body.access_token;
      
      const payload = JSON.parse(Buffer.from(userToken.split('.')[1], 'base64').toString());
      regularUserId = payload.sub;
    });

    it('should create a test poll', async () => {
      const response = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test Vote Poll',
          description: 'A poll for testing vote functionality',
          isPublic: true,
          expiresInMinutes: 60,
          options: [
            { text: 'Option A' },
            { text: 'Option B' },
            { text: 'Option C' },
          ],
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.options).toHaveLength(3);
      testPollId = response.body.id;
      testOptionId = response.body.options[0].id;
    });
  });

  describe('POST /polls/:id/vote', () => {
    it('should successfully cast a vote with valid option', async () => {
      const response = await request(app.getHttpServer())
        .post(`/polls/${testPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: testOptionId,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('userId', regularUserId);
      expect(response.body).toHaveProperty('pollOptionId', testOptionId);
    });

    it('should return 401 when no authentication token is provided', async () => {
      await request(app.getHttpServer())
        .post(`/polls/${testPollId}/vote`)
        .send({
          optionId: testOptionId,
        })
        .expect(401);
    });

    it('should return 400 when optionId is missing', async () => {
      await request(app.getHttpServer())
        .post(`/polls/${testPollId}/vote`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(400);
    });

    it('should return 400 when optionId is not a valid UUID', async () => {
      await request(app.getHttpServer())
        .post(`/polls/${testPollId}/vote`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          optionId: 'invalid-uuid',
        })
        .expect(400);
    });

    it('should return 400 when option does not belong to the poll', async () => {
      // Create another poll
      const anotherPollResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Another Poll',
          description: 'Another test poll',
          isPublic: true,
          expiresInMinutes: 60,
          options: [{ text: 'Different Option' }],
        })
        .expect(201);

      const differentOptionId = anotherPollResponse.body.options[0].id;

      // Try to vote with option from different poll
      await request(app.getHttpServer())
        .post(`/polls/${testPollId}/vote`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          optionId: differentOptionId,
        })
        .expect(400);
    });

    it('should return 400 when trying to vote on expired poll', async () => {
      // Create an expired poll
      const expiredPollResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Expired Poll',
          description: 'This poll is expired',
          isPublic: true,
          expiresInMinutes: 0, // Expires immediately
          options: [{ text: 'Expired Option' }],
        })
        .expect(201);

      const expiredPollId = expiredPollResponse.body.id;
      const expiredOptionId = expiredPollResponse.body.options[0].id;

      // Wait a moment to ensure it's expired
      await new Promise(resolve => setTimeout(resolve, 100));

      // Try to vote on expired poll
      await request(app.getHttpServer())
        .post(`/polls/${expiredPollId}/vote`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          optionId: expiredOptionId,
        })
        .expect(400);
    });

    it('should return 404 when poll does not exist', async () => {
      const nonExistentPollId = '00000000-0000-0000-0000-000000000000';
      
      await request(app.getHttpServer())
        .post(`/polls/${nonExistentPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: testOptionId,
        })
        .expect(404);
    });
  });

  describe('GET /polls/:id/results', () => {
    let votedPollId: string;
    let votedOptionId: string;

    beforeAll(async () => {
      // Create a new poll for results testing
      const pollResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Results Test Poll',
          description: 'Testing results endpoint',
          isPublic: true,
          expiresInMinutes: 60,
          options: [
            { text: 'Result Option 1' },
            { text: 'Result Option 2' },
          ],
        })
        .expect(201);

      votedPollId = pollResponse.body.id;
      votedOptionId = pollResponse.body.options[0].id;

      // Cast a vote
      await request(app.getHttpServer())
        .post(`/polls/${votedPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: votedOptionId,
        })
        .expect(201);
    });

    it('should return results when user has voted', async () => {
      const response = await request(app.getHttpServer())
        .get(`/polls/${votedPollId}/results`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', votedPollId);
      expect(response.body).toHaveProperty('title', 'Results Test Poll');
      expect(response.body).toHaveProperty('totalVotes', 1);
      expect(response.body).toHaveProperty('isExpired', false);
      expect(response.body.options).toHaveLength(2);
      expect(response.body.options[0]).toHaveProperty('voteCount');
      expect(response.body.options[0]).toHaveProperty('percentage');
    });

    it('should return 403 when user has not voted and poll is not expired', async () => {
      // Create a new user who hasn't voted
      const newUserResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'New User',
          email: `newuser-${Date.now()}@test.com`,
          password: 'NewUser123!',
          role: 'user',
        })
        .expect(201);

      const newUserToken = newUserResponse.body.access_token;

      await request(app.getHttpServer())
        .get(`/polls/${votedPollId}/results`)
        .set('Authorization', `Bearer ${newUserToken}`)
        .expect(403);
    });

    it('should return results for expired poll even if user has not voted', async () => {
      // Create an expired poll
      const expiredPollResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Expired Results Poll',
          description: 'Testing expired poll results',
          isPublic: true,
          expiresInMinutes: 0,
          options: [{ text: 'Expired Result Option' }],
        })
        .expect(201);

      const expiredPollId = expiredPollResponse.body.id;

      // Wait to ensure it's expired
      await new Promise(resolve => setTimeout(resolve, 100));

      const response = await request(app.getHttpServer())
        .get(`/polls/${expiredPollId}/results`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('isExpired', true);
      expect(response.body).toHaveProperty('totalVotes', 0);
    });

    it('should calculate percentages correctly', async () => {
      // Create a poll and cast multiple votes
      const multiVotePollResponse = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Multi Vote Poll',
          description: 'Testing percentage calculation',
          isPublic: true,
          expiresInMinutes: 60,
          options: [
            { text: 'Percentage Option 1' },
            { text: 'Percentage Option 2' },
          ],
        })
        .expect(201);

      const multiVotePollId = multiVotePollResponse.body.id;
      const option1Id = multiVotePollResponse.body.options[0].id;

      // Cast votes from multiple users
      const users: string[] = [];
      for (let i = 0; i < 3; i++) {
        const userResponse = await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            name: `Test User ${i}`,
            email: `testuser${i}-${Date.now()}@test.com`,
            password: 'Test123!',
            role: 'user',
          })
          .expect(201);

        users.push(userResponse.body.access_token);

        await request(app.getHttpServer())
          .post(`/polls/${multiVotePollId}/vote`)
          .set('Authorization', `Bearer ${userResponse.body.access_token}`)
          .send({
            optionId: option1Id,
          })
          .expect(201);
      }

      // Get results
      const response = await request(app.getHttpServer())
        .get(`/polls/${multiVotePollId}/results`)
        .set('Authorization', `Bearer ${users[0]}`)
        .expect(200);

      expect(response.body.totalVotes).toBe(3);
      expect(response.body.options[0].voteCount).toBe(3);
      expect(response.body.options[0].percentage).toBe(100);
      expect(response.body.options[1].voteCount).toBe(0);
      expect(response.body.options[1].percentage).toBe(0);
    });

    it('should return 401 when no authentication token is provided', async () => {
      await request(app.getHttpServer())
        .get(`/polls/${votedPollId}/results`)
        .expect(401);
    });

    it('should return 404 when poll does not exist', async () => {
      const nonExistentPollId = '00000000-0000-0000-0000-000000000000';
      
      await request(app.getHttpServer())
        .get(`/polls/${nonExistentPollId}/results`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });
  });

  describe('GET /polls/:id - Poll Details with Vote Counts', () => {
    it('should return poll details with vote counts', async () => {
      const response = await request(app.getHttpServer())
        .get(`/polls/${testPollId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', testPollId);
      expect(response.body).toHaveProperty('title', 'Test Vote Poll');
      expect(response.body.options).toHaveLength(3);
      expect(response.body.options[0]).toHaveProperty('voteCount');
      expect(response.body).toHaveProperty('isExpired');
    });
  });
});
