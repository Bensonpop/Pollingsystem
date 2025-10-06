import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../src/auth/entities/auth.entity';
import { Poll } from '../src/polls/entities/poll.entity';
import { Vote } from '../src/polls/entities/vote.entity';

/**
 * Complete Polling Workflow E2E Test
 * 
 * This test simulates the full workflow:
 * 1. Admin logs in and creates a poll
 * 2. User logs in and votes on the poll
 * 3. Verifies vote is recorded and user cannot vote again
 */
describe('Complete Polling Workflow (e2e)', () => {
  let app: INestApplication;
  let userRepository: Repository<User>;
  let pollRepository: Repository<Poll>;
  let voteRepository: Repository<Vote>;

  // Test data
  let adminToken: string;
  let userToken: string;
  let adminUserId: string;
  let regularUserId: string;
  let createdPollId: string;
  let pollOptionIds: string[] = [];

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

    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    pollRepository = moduleFixture.get<Repository<Poll>>(getRepositoryToken(Poll));
    voteRepository = moduleFixture.get<Repository<Vote>>(getRepositoryToken(Vote));
  });

  afterAll(async () => {
    // Cleanup: Remove test data
    if (createdPollId) {
      await pollRepository.delete({ id: createdPollId });
    }
    if (adminUserId) {
      await userRepository.delete({ id: adminUserId });
    }
    if (regularUserId) {
      await userRepository.delete({ id: regularUserId });
    }
    
    await app.close();
  });

  describe('Step 1: Admin Login and Poll Creation', () => {
    it('should register admin user (admin@admin.com)', async () => {
      const timestamp = Date.now();
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Admin User',
          email: `admin-${timestamp}@admin.com`,
          password: 'admin@123',
          role: 'admin',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email');
      expect(response.body.role).toBe('admin');
      
      adminUserId = response.body.id;
      
      console.log('✅ Admin user registered:', response.body.email);
    });

    it('should login as admin', async () => {
      const admin = await userRepository.findOne({ where: { id: adminUserId } });
      
      if (!admin) {
        throw new Error('Admin user not found');
      }
      
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: 'admin@123',
        })
        .expect(201);

      expect(response.body).toHaveProperty('access_token');
      adminToken = response.body.access_token;
      
      console.log('✅ Admin logged in successfully');
    });

    it('should create a new poll with all required fields', async () => {
      const pollData = {
        title: 'Favorite Programming Language 2025',
        description: 'Vote for your favorite programming language',
        isPublic: true,
        expiresInMinutes: 120, // 2 hours
        options: [
          { text: 'JavaScript' },
          { text: 'TypeScript' },
          { text: 'Python' },
          { text: 'Go' },
        ],
      };

      const response = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(pollData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe(pollData.title);
      expect(response.body.description).toBe(pollData.description);
      expect(response.body.isPublic).toBe(true);
      expect(response.body.options).toHaveLength(4);
      
      createdPollId = response.body.id;
      pollOptionIds = response.body.options.map((opt: any) => opt.id);
      
      console.log('✅ Poll created successfully');
      console.log('   Poll ID:', createdPollId);
      console.log('   Options:', response.body.options.map((opt: any) => `${opt.text} (${opt.id})`));
    });

    it('should verify poll was created correctly', async () => {
      const poll = await pollRepository.findOne({
        where: { id: createdPollId },
        relations: ['options', 'createdBy'],
      });

      expect(poll).toBeDefined();
      if (!poll) {
        throw new Error('Poll not found');
      }
      expect(poll.title).toBe('Favorite Programming Language 2025');
      expect(poll.options).toHaveLength(4);
      expect(poll.createdById).toBe(adminUserId);
      
      console.log('✅ Poll verified in database');
    });
  });

  describe('Step 2: User Login and Voting', () => {
    it('should register regular user (user@gmail.com)', async () => {
      const timestamp = Date.now();
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Regular User',
          email: `user-${timestamp}@gmail.com`,
          password: 'user@123',
          role: 'user',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email');
      expect(response.body.role).toBe('user');
      
      regularUserId = response.body.id;
      
      console.log('✅ Regular user registered:', response.body.email);
    });

    it('should login as user', async () => {
      const user = await userRepository.findOne({ where: { id: regularUserId } });
      
      if (!user) {
        throw new Error('User not found');
      }
      
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: user.email,
          password: 'user@123',
        })
        .expect(201);

      expect(response.body).toHaveProperty('access_token');
      userToken = response.body.access_token;
      
      console.log('✅ User logged in successfully');
    });

    it('should fetch list of available polls', async () => {
      const response = await request(app.getHttpServer())
        .get('/polls')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      const createdPoll = response.body.find((poll: any) => poll.id === createdPollId);
      expect(createdPoll).toBeDefined();
      expect(createdPoll.title).toBe('Favorite Programming Language 2025');
      
      console.log('✅ User can see the poll in their list');
      console.log('   Total polls available:', response.body.length);
    });

    it('should successfully vote for the poll', async () => {
      const selectedOptionId = pollOptionIds[1]; // Vote for TypeScript
      
      const response = await request(app.getHttpServer())
        .post(`/polls/${createdPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: selectedOptionId,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.userId).toBe(regularUserId);
      expect(response.body.pollOptionId).toBe(selectedOptionId);
      
      console.log('✅ Vote cast successfully');
      console.log('   Vote ID:', response.body.id);
      console.log('   User ID:', response.body.userId);
      console.log('   Option ID:', response.body.pollOptionId);
    });

    it('should verify vote was inserted into votes table', async () => {
      const vote = await voteRepository.findOne({
        where: {
          userId: regularUserId,
          pollOptionId: pollOptionIds[1],
        },
      });

      expect(vote).toBeDefined();
      if (!vote) {
        throw new Error('Vote not found');
      }
      expect(vote.userId).toBe(regularUserId);
      
      console.log('✅ Vote verified in database');
    });

    it('should prevent user from voting again on the same poll', async () => {
      const selectedOptionId = pollOptionIds[2]; // Try to vote for Python
      
      const response = await request(app.getHttpServer())
        .post(`/polls/${createdPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: selectedOptionId,
        })
        .expect(400);

      expect(response.body.message).toContain('already voted');
      
      console.log('✅ Duplicate vote prevented successfully');
      console.log('   Error message:', response.body.message);
    });

    it('should verify only one vote exists for this user in this poll', async () => {
      const votes = await voteRepository
        .createQueryBuilder('vote')
        .innerJoin('vote.pollOption', 'pollOption')
        .where('pollOption.pollId = :pollId', { pollId: createdPollId })
        .andWhere('vote.userId = :userId', { userId: regularUserId })
        .getMany();

      expect(votes).toHaveLength(1);
      
      console.log('✅ Verified only one vote exists for user');
    });
  });

  describe('Step 3: Verify Poll Results', () => {
    it('should allow user to view results after voting', async () => {
      const response = await request(app.getHttpServer())
        .get(`/polls/${createdPollId}/results`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', createdPollId);
      expect(response.body).toHaveProperty('totalVotes');
      expect(response.body.totalVotes).toBeGreaterThan(0);
      expect(response.body.options).toHaveLength(4);
      
      // Find the option that was voted for
      const votedOption = response.body.options.find(
        (opt: any) => opt.id === pollOptionIds[1]
      );
      expect(votedOption.voteCount).toBeGreaterThan(0);
      
      console.log('✅ Poll results retrieved successfully');
      console.log('   Total votes:', response.body.totalVotes);
      console.log('   Results:', response.body.options.map(
        (opt: any) => `${opt.text}: ${opt.voteCount} votes (${opt.percentage}%)`
      ));
    });

    it('should show poll details with vote counts', async () => {
      const response = await request(app.getHttpServer())
        .get(`/polls/${createdPollId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', createdPollId);
      expect(response.body.options).toHaveLength(4);
      expect(response.body.options[0]).toHaveProperty('voteCount');
      
      console.log('✅ Poll details retrieved successfully');
    });
  });

  describe('Step 4: Private Poll Workflow', () => {
    let privatePollId: string;
    let privateOptionIds: string[] = [];
    let anotherUserId: string;
    let anotherUserToken: string;

    it('should create a private poll with invited users', async () => {
      // First, get the regular user ID to invite them
      const pollData = {
        title: 'Private Team Survey',
        description: 'Internal team feedback survey',
        isPublic: false,
        expiresInMinutes: 60,
        options: [
          { text: 'Strongly Agree' },
          { text: 'Agree' },
          { text: 'Neutral' },
          { text: 'Disagree' },
        ],
        invitedUserIds: [regularUserId], // Invite the regular user
      };

      const response = await request(app.getHttpServer())
        .post('/polls')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(pollData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.isPublic).toBe(false);
      
      privatePollId = response.body.id;
      privateOptionIds = response.body.options.map((opt: any) => opt.id);
      
      console.log('✅ Private poll created successfully');
      console.log('   Poll ID:', privatePollId);
    });

    it('should allow invited user to see the private poll', async () => {
      const response = await request(app.getHttpServer())
        .get('/polls')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const privatePoll = response.body.find((poll: any) => poll.id === privatePollId);
      expect(privatePoll).toBeDefined();
      
      console.log('✅ Invited user can see private poll');
    });

    it('should allow invited user to vote on private poll', async () => {
      const response = await request(app.getHttpServer())
        .post(`/polls/${privatePollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: privateOptionIds[0],
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      
      console.log('✅ Invited user voted on private poll');
    });

    it('should prevent non-invited user from accessing private poll', async () => {
      // Create another user
      const timestamp = Date.now();
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Another User',
          email: `another-${timestamp}@test.com`,
          password: 'test123',
          role: 'user',
        })
        .expect(201);

      anotherUserId = registerResponse.body.id;

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: registerResponse.body.email,
          password: 'test123',
        })
        .expect(201);

      anotherUserToken = loginResponse.body.access_token;

      // Try to access private poll
      const response = await request(app.getHttpServer())
        .get(`/polls/${privatePollId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(403);

      expect(response.body.message).toContain('access');
      
      console.log('✅ Non-invited user blocked from private poll');
      
      // Cleanup
      await userRepository.delete({ id: anotherUserId });
    });
  });

  describe('Step 5: Edge Cases and Validation', () => {
    it('should reject vote with invalid poll option ID', async () => {
      const invalidOptionId = '00000000-0000-0000-0000-000000000000';
      
      // Create a new user for this test
      const timestamp = Date.now();
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Test User',
          email: `test-${timestamp}@test.com`,
          password: 'test123',
          role: 'user',
        })
        .expect(201);

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: registerResponse.body.email,
          password: 'test123',
        })
        .expect(201);

      const testToken = loginResponse.body.access_token;

      await request(app.getHttpServer())
        .post(`/polls/${createdPollId}/vote`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          optionId: invalidOptionId,
        })
        .expect(400);

      console.log('✅ Invalid option ID rejected');
      
      // Cleanup
      await userRepository.delete({ id: registerResponse.body.id });
    });

    it('should reject vote without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/polls/${createdPollId}/vote`)
        .send({
          optionId: pollOptionIds[0],
        })
        .expect(401);

      console.log('✅ Unauthenticated vote rejected');
    });

    it('should reject vote on non-existent poll', async () => {
      const nonExistentPollId = '00000000-0000-0000-0000-000000000000';
      
      await request(app.getHttpServer())
        .post(`/polls/${nonExistentPollId}/vote`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          optionId: pollOptionIds[0],
        })
        .expect(404);

      console.log('✅ Vote on non-existent poll rejected');
    });
  });

  describe('Summary', () => {
    it('should display workflow summary', async () => {
      console.log('\n' + '='.repeat(60));
      console.log('COMPLETE POLLING WORKFLOW - SUMMARY');
      console.log('='.repeat(60));
      console.log('✅ Admin registered and logged in');
      console.log('✅ Admin created a public poll');
      console.log('✅ User registered and logged in');
      console.log('✅ User fetched available polls');
      console.log('✅ User voted on the poll');
      console.log('✅ Vote was recorded in database');
      console.log('✅ Duplicate vote was prevented');
      console.log('✅ User can view poll results');
      console.log('✅ Private poll workflow tested');
      console.log('✅ Edge cases validated');
      console.log('='.repeat(60));
      console.log('All workflow steps completed successfully! 🎉');
      console.log('='.repeat(60) + '\n');
      
      expect(true).toBe(true);
    });
  });
});
