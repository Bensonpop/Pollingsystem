import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PollsService } from './polls.service';
import { Poll } from './entities/poll.entity';
import { PollOption } from './entities/poll-option.entity';
import { Vote } from './entities/vote.entity';
import { PrivatePollAccess } from './entities/private-poll-access.entity';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { VoteDto } from './dto/vote.dto';

describe('PollsService - Vote Functionality', () => {
  let service: PollsService;
  let pollRepository: Repository<Poll>;
  let pollOptionRepository: Repository<PollOption>;
  let voteRepository: Repository<Vote>;
  let privatePollAccessRepository: Repository<PrivatePollAccess>;

  const mockPollRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockPollOptionRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  const mockVoteRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockPrivatePollAccessRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PollsService,
        {
          provide: getRepositoryToken(Poll),
          useValue: mockPollRepository,
        },
        {
          provide: getRepositoryToken(PollOption),
          useValue: mockPollOptionRepository,
        },
        {
          provide: getRepositoryToken(Vote),
          useValue: mockVoteRepository,
        },
        {
          provide: getRepositoryToken(PrivatePollAccess),
          useValue: mockPrivatePollAccessRepository,
        },
      ],
    }).compile();

    service = module.get<PollsService>(PollsService);
    pollRepository = module.get<Repository<Poll>>(getRepositoryToken(Poll));
    pollOptionRepository = module.get<Repository<PollOption>>(getRepositoryToken(PollOption));
    voteRepository = module.get<Repository<Vote>>(getRepositoryToken(Vote));
    privatePollAccessRepository = module.get<Repository<PrivatePollAccess>>(
      getRepositoryToken(PrivatePollAccess),
    );

    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('castVote', () => {
    const pollId = 'poll-uuid-123';
    const userId = 'user-uuid-456';
    const optionId = 'option-uuid-789';

    const mockPollOption: any = {
      id: optionId,
      text: 'Option 1',
      pollId: pollId,
      votes: [],
    };

    const mockVote: any = {
      id: 'vote-uuid-111',
      userId: userId,
      pollOptionId: optionId,
      pollOption: mockPollOption,
      createdAt: new Date(),
    };

    it('should successfully cast a vote when option is valid', async () => {
      const voteDto: VoteDto = { optionId };

      mockPollOptionRepository.findOne.mockResolvedValue(mockPollOption);
      mockVoteRepository.create.mockReturnValue(mockVote);
      mockVoteRepository.save.mockResolvedValue(mockVote);

      const result = await service.castVote(pollId, voteDto, userId);

      expect(mockPollOptionRepository.findOne).toHaveBeenCalledWith({
        where: { id: optionId, pollId },
      });
      expect(mockVoteRepository.create).toHaveBeenCalledWith({
        userId,
        pollOptionId: optionId,
      });
      expect(mockVoteRepository.save).toHaveBeenCalledWith(mockVote);
      expect(result).toEqual(mockVote);
    });

    it('should throw BadRequestException when option does not exist', async () => {
      const voteDto: VoteDto = { optionId: 'invalid-option-id' };

      mockPollOptionRepository.findOne.mockResolvedValue(null);

      await expect(service.castVote(pollId, voteDto, userId)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.castVote(pollId, voteDto, userId)).rejects.toThrow(
        'Invalid poll option',
      );

      expect(mockVoteRepository.create).not.toHaveBeenCalled();
      expect(mockVoteRepository.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when option belongs to different poll', async () => {
      const voteDto: VoteDto = { optionId };
      const differentPollId = 'different-poll-uuid';

      mockPollOptionRepository.findOne.mockResolvedValue(null);

      await expect(service.castVote(differentPollId, voteDto, userId)).rejects.toThrow(
        BadRequestException,
      );

      expect(mockPollOptionRepository.findOne).toHaveBeenCalledWith({
        where: { id: optionId, pollId: differentPollId },
      });
    });

    it('should create vote with correct userId and pollOptionId', async () => {
      const voteDto: VoteDto = { optionId };

      mockPollOptionRepository.findOne.mockResolvedValue(mockPollOption);
      mockVoteRepository.create.mockReturnValue(mockVote);
      mockVoteRepository.save.mockResolvedValue(mockVote);

      await service.castVote(pollId, voteDto, userId);

      expect(mockVoteRepository.create).toHaveBeenCalledWith({
        userId,
        pollOptionId: optionId,
      });
    });
  });

  describe('getPollResults', () => {
    const pollId = 'poll-uuid-123';
    const userId = 'user-uuid-456';

    const mockPoll: Poll = {
      id: pollId,
      title: 'Test Poll',
      description: 'Test Description',
      isPublic: true,
      expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
      createdById: 'creator-uuid',
      createdBy: {
        id: 'creator-uuid',
        name: 'Creator',
        email: 'creator@test.com',
        password_hash: 'hashed',
        role: 'admin',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      } as any,
      options: [
        {
          id: 'option-1',
          text: 'Option 1',
          pollId,
          votes: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
        {
          id: 'option-2',
          text: 'Option 2',
          pollId,
          votes: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
      ],
      privatePollAccess: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should return poll results when user has voted', async () => {
      const mockUserVote = { id: 'vote-1', userId, pollOptionId: 'option-1' };
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockUserVote),
        getCount: jest.fn().mockResolvedValue(10),
      };

      mockPollRepository.findOne.mockResolvedValue(mockPoll);
      mockVoteRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockVoteRepository.count.mockResolvedValueOnce(6).mockResolvedValueOnce(4);

      const result = await service.getPollResults(pollId, userId);

      expect(result).toHaveProperty('id', pollId);
      expect(result).toHaveProperty('title', 'Test Poll');
      expect(result).toHaveProperty('totalVotes', 10);
      expect(result.options).toHaveLength(2);
      expect(result.options[0]).toHaveProperty('voteCount', 6);
      expect(result.options[0]).toHaveProperty('percentage', 60);
      expect(result.options[1]).toHaveProperty('voteCount', 4);
      expect(result.options[1]).toHaveProperty('percentage', 40);
    });

    it('should return poll results when poll is expired', async () => {
      const expiredPoll = {
        ...mockPoll,
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
      };

      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
        getCount: jest.fn().mockResolvedValue(5),
      };

      mockPollRepository.findOne.mockResolvedValue(expiredPoll);
      mockVoteRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockVoteRepository.count.mockResolvedValueOnce(3).mockResolvedValueOnce(2);

      const result = await service.getPollResults(pollId, userId);

      expect(result.isExpired).toBe(true);
      expect(result.totalVotes).toBe(5);
    });

    it('should throw ForbiddenException when user has not voted and poll is not expired', async () => {
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockPollRepository.findOne.mockResolvedValue(mockPoll);
      mockVoteRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await expect(service.getPollResults(pollId, userId)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.getPollResults(pollId, userId)).rejects.toThrow(
        'You can only view results after the poll expires or if you have voted',
      );
    });

    it('should throw NotFoundException when poll does not exist', async () => {
      mockPollRepository.findOne.mockResolvedValue(null);

      await expect(service.getPollResults(pollId, userId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getPollResults(pollId, userId)).rejects.toThrow(
        'Poll not found',
      );
    });

    it('should calculate percentages correctly with zero votes', async () => {
      const mockUserVote = { id: 'vote-1', userId, pollOptionId: 'option-1' };
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockUserVote),
        getCount: jest.fn().mockResolvedValue(0),
      };

      mockPollRepository.findOne.mockResolvedValue(mockPoll);
      mockVoteRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockVoteRepository.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0);

      const result = await service.getPollResults(pollId, userId);

      expect(result.totalVotes).toBe(0);
      expect(result.options[0].percentage).toBe(0);
      expect(result.options[1].percentage).toBe(0);
    });
  });

  describe('getPollDetails', () => {
    const pollId = 'poll-uuid-123';

    const mockPoll: Poll = {
      id: pollId,
      title: 'Test Poll',
      description: 'Test Description',
      isPublic: true,
      expiresAt: new Date(Date.now() + 3600000),
      createdById: 'creator-uuid',
      createdBy: {
        id: 'creator-uuid',
        name: 'Creator',
        email: 'creator@test.com',
        password_hash: 'hashed',
        role: 'admin',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      options: [
        {
          id: 'option-1',
          text: 'Option 1',
          pollId,
          votes: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
      ],
      privatePollAccess: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should return poll details with vote counts', async () => {
      mockPollRepository.findOne.mockResolvedValue(mockPoll);
      mockVoteRepository.count.mockResolvedValue(5);

      const result = await service.getPollDetails(pollId);

      expect(result).toHaveProperty('id', pollId);
      expect(result).toHaveProperty('title', 'Test Poll');
      expect(result.options[0]).toHaveProperty('voteCount', 5);
      expect(result).toHaveProperty('isExpired', false);
    });

    it('should throw NotFoundException when poll does not exist', async () => {
      mockPollRepository.findOne.mockResolvedValue(null);

      await expect(service.getPollDetails(pollId)).rejects.toThrow(NotFoundException);
      await expect(service.getPollDetails(pollId)).rejects.toThrow('Poll not found');
    });

    it('should correctly identify expired polls', async () => {
      const expiredPoll = {
        ...mockPoll,
        expiresAt: new Date(Date.now() - 3600000),
      };

      mockPollRepository.findOne.mockResolvedValue(expiredPoll);
      mockVoteRepository.count.mockResolvedValue(3);

      const result = await service.getPollDetails(pollId);

      expect(result.isExpired).toBe(true);
    });
  });
});
