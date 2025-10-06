import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, MoreThan, LessThanOrEqual, DataSource } from 'typeorm';
import { Poll } from './entities/poll.entity';
import { PollOption } from './entities/poll-option.entity';
import { Vote } from './entities/vote.entity';
import { PrivatePollAccess } from './entities/private-poll-access.entity';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto, UpdatePollOptionDto } from './dto/update-poll.dto';
import { VoteDto } from './dto/vote.dto';

@Injectable()
export class PollsService {
  constructor(
    @InjectRepository(Poll)
    private pollRepository: Repository<Poll>,
    @InjectRepository(PollOption)
    private pollOptionRepository: Repository<PollOption>,
    @InjectRepository(Vote)
    private voteRepository: Repository<Vote>,
    @InjectRepository(PrivatePollAccess)
    private privatePollAccessRepository: Repository<PrivatePollAccess>,
    private dataSource: DataSource,
  ) { }

  async createPoll(createPollDto: CreatePollDto, userId: string): Promise<Poll> {
    const { title, description, isPublic, expiresInMinutes, options, invitedUserIds } = createPollDto;

    // Calculate expiry time
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    // Create poll
    const poll = this.pollRepository.create({
      title,
      description,
      isPublic,
      expiresAt,
      createdById: userId,
    });

    const savedPoll = await this.pollRepository.save(poll);

    // Create poll options
    const pollOptions = options.map((option) =>
      this.pollOptionRepository.create({
        text: option.text,
        pollId: savedPoll.id,
      }),
    );

    await this.pollOptionRepository.save(pollOptions);

    // If private poll, add invited users
    if (!isPublic && invitedUserIds && invitedUserIds.length > 0) {
      const accessRecords = invitedUserIds.map((invitedUserId) =>
        this.privatePollAccessRepository.create({
          pollId: savedPoll.id,
          userId: invitedUserId,
        }),
      );
      await this.privatePollAccessRepository.save(accessRecords);
    }

    const result = await this.pollRepository.findOne({
      where: { id: savedPoll.id },
      relations: ['options', 'createdBy'],
    });

    if (!result) {
      throw new NotFoundException('Failed to create poll');
    }

    return result;
  }

  async updatePoll(pollId: string, updatePollDto: UpdatePollDto, userId: string, userRole?: string): Promise<Poll | null> {
    try {
      console.log('🔧 Updating poll:', pollId, 'by user:', userId, 'role:', userRole);
      console.log('🔧 Update data:', JSON.stringify(updatePollDto, null, 2));
      
      const poll = await this.pollRepository.findOne({
        where: { id: pollId },
        relations: ['options'],
      });

      if (!poll) {
        console.error('❌ Poll not found:', pollId);
        throw new NotFoundException('Poll not found');
      }

      console.log('✅ Poll found:', poll.title);

      // Check permissions: Admin can edit any poll, regular users can only edit their own
      const isOwner = poll.createdById === userId;
      const isAdmin = userRole === 'admin';
      
      console.log('🔍 Permission check - isOwner:', isOwner, 'isAdmin:', isAdmin);
      
      if (!isAdmin && !isOwner) {
        console.error('Permission denied - User:', userId, 'is not admin and not owner of poll:', pollId);
        throw new ForbiddenException('You can only edit your own polls');
      }

      const now = new Date();
      if (poll.expiresAt < now) {
        console.error('❌ Cannot edit expired poll:', pollId);
        throw new BadRequestException('Cannot edit an expired poll');
      }

      console.log('✅ Permission granted for poll update');

      // Validate update data
      if (updatePollDto.title !== undefined && (!updatePollDto.title || updatePollDto.title.trim().length === 0)) {
        throw new BadRequestException('Poll title cannot be empty');
      }

      if (updatePollDto.options && updatePollDto.options.length > 0) {
        const validOptions = updatePollDto.options.filter(opt => opt.text && opt.text.trim().length > 0);
        if (validOptions.length < 2) {
          throw new BadRequestException('Poll must have at least 2 valid options');
        }
        // Update the options array to only include valid options
        updatePollDto.options = validOptions;
      }

      // Update basic fields
      if (updatePollDto.title !== undefined) {
        console.log('🔧 Updating title from:', poll.title, 'to:', updatePollDto.title);
        poll.title = updatePollDto.title.trim();
      }

      if (updatePollDto.description !== undefined) {
        console.log('🔧 Updating description from:', poll.description, 'to:', updatePollDto.description);
        poll.description = updatePollDto.description;
      }

      if (updatePollDto.isPublic !== undefined) {
        console.log('🔧 Updating isPublic from:', poll.isPublic, 'to:', updatePollDto.isPublic);
        poll.isPublic = updatePollDto.isPublic;
      }

      // Use transaction for data consistency
      await this.dataSource.transaction(async (manager) => {
        console.log('💾 Saving poll basic fields...');
        await manager.save(Poll, poll);
        console.log('✅ Poll basic fields saved');

        // Update options if provided
        if (updatePollDto.options && updatePollDto.options.length > 0) {
          console.log('🔧 Updating options. Current count:', poll.options?.length, 'New count:', updatePollDto.options.length);
          
          // SIMPLIFIED APPROACH: Replace all options with new ones
          // This supports: add new options, edit existing options, remove options (with votes)
          
          // Step 1: First delete all votes for existing options
          console.log('🗑️ Deleting all votes for existing options...');
          const existingOptions = await manager.find(PollOption, {
            where: { pollId: poll.id },
            select: ['id']
          });
          
          if (existingOptions.length > 0) {
            const optionIds = existingOptions.map(opt => opt.id);
            await manager.delete(Vote, { pollOptionId: In(optionIds) });
            console.log('✅ All votes deleted for', optionIds.length, 'options');
          }
          
          // Step 2: Now delete all existing options
          console.log('🗑️ Deleting all existing options...');
          await manager.delete(PollOption, { pollId: poll.id });
          console.log('✅ All existing options deleted');
          
          // Step 3: Create all new options from the update request
          console.log('➕ Creating new options...');
          const newOptions = updatePollDto.options.map((option) => {
            console.log('Creating new option:', option.text);
            return manager.create(PollOption, {
              text: option.text,
              pollId: poll.id,
            });
          });
          
          await manager.save(PollOption, newOptions);
          console.log('✅ All new options created successfully');
          
          console.log('✅ Options update completed - Admin can now:');
          console.log('   ✓ Add new options');
          console.log('   ✓ Edit existing options');
          console.log('   ✓ Remove options (votes automatically deleted)');
        }
      });

      console.log('🔍 Fetching updated poll...');
      const updatedPoll = await this.pollRepository.findOne({
        where: { id: pollId },
        relations: ['options', 'createdBy'],
      });

      console.log('✅ Poll updated successfully');
      return updatedPoll || poll;
      
    } catch (error) {
      console.error('❌ Error in updatePoll:', error);
      console.error('❌ Error stack:', error.stack);
      
      // Re-throw known exceptions
      if (error instanceof NotFoundException || 
          error instanceof ForbiddenException || 
          error instanceof BadRequestException) {
        throw error;
      }
      
      // Wrap unknown errors
      throw new BadRequestException(`Failed to update poll: ${error.message}`);
    }
  }

  async deletePoll(pollId: string, userId: string, userRole?: string): Promise<void> {
    try {
      console.log('🗑️ Deleting poll:', pollId, 'by user:', userId, 'role:', userRole);

      const poll = await this.pollRepository.findOne({
        where: { id: pollId },
        relations: ['options'],
      });

      if (!poll) {
        throw new NotFoundException('Poll not found');
      }

      const isAdmin = userRole === 'admin';
      const isOwner = poll.createdById === userId;

      // Allow deletion if user is admin or poll owner
      if (!isAdmin && !isOwner) {
        throw new ForbiddenException('You can only delete your own polls or you must be an admin');
      }

      console.log('✅ Permission granted for poll deletion');

      // Use transaction to ensure all deletions succeed or fail together
      await this.dataSource.transaction(async (manager) => {
        console.log('🗑️ Starting poll deletion transaction...');

        // Step 1: Delete all votes for this poll's options
        if (poll.options && poll.options.length > 0) {
          const optionIds = poll.options.map(option => option.id);
          console.log('🗑️ Deleting votes for options:', optionIds);
          
          const deletedVotes = await manager.delete(Vote, { 
            pollOptionId: In(optionIds) 
          });
          console.log('✅ Deleted', deletedVotes.affected || 0, 'votes');
        }

        // Step 2: Delete all poll options
        console.log('🗑️ Deleting poll options...');
        const deletedOptions = await manager.delete(PollOption, { 
          pollId: pollId 
        });
        console.log('✅ Deleted', deletedOptions.affected || 0, 'poll options');

        // Step 3: Delete private poll access records (if any)
        console.log('🗑️ Deleting private poll access records...');
        const deletedAccess = await manager.delete(PrivatePollAccess, { 
          pollId: pollId 
        });
        console.log('✅ Deleted', deletedAccess.affected || 0, 'private poll access records');

        // Step 4: Finally delete the poll itself
        console.log('🗑️ Deleting poll...');
        const deletedPoll = await manager.delete(Poll, { id: pollId });
        console.log('✅ Deleted', deletedPoll.affected || 0, 'poll');

        console.log('✅ Poll deletion transaction completed successfully');
      });

      console.log('✅ Poll deleted successfully with all related data');

    } catch (error) {
      console.error('❌ Error in deletePoll:', error);
      console.error('❌ Error stack:', error.stack);
      
      // Re-throw known exceptions
      if (error instanceof NotFoundException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      
      // Wrap unknown errors
      throw new BadRequestException(`Failed to delete poll: ${error.message}`);
    }
  }

  async getMyPolls(userId: string): Promise<Poll[]> {
    return this.pollRepository.find({
      where: { createdById: userId },
      relations: ['options', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllActivePolls(userId: string, userRole: string): Promise<Poll[]> {
    const now = new Date();

    if (userRole === 'admin') {
      // Admins can see all active polls
      return this.pollRepository
        .createQueryBuilder('poll')
        .leftJoinAndSelect('poll.options', 'options')
        .leftJoinAndSelect('poll.createdBy', 'createdBy')
        .where('poll.expiresAt > :now', { now })
        .orderBy('poll.createdAt', 'DESC')
        .getMany();
    }

    // For regular users, only show active polls they can access
    // Get public active polls
    const publicPolls = await this.pollRepository
      .createQueryBuilder('poll')
      .leftJoinAndSelect('poll.options', 'options')
      .leftJoinAndSelect('poll.createdBy', 'createdBy')
      .where('poll.isPublic = :isPublic', { isPublic: true })
      .andWhere('poll.expiresAt > :now', { now })
      .orderBy('poll.createdAt', 'DESC')
      .getMany();

    // Get private active polls where user has access
    const privatePollAccess = await this.privatePollAccessRepository.find({
      where: { userId },
      relations: ['poll', 'poll.options', 'poll.createdBy'],
    });

    const privatePolls = privatePollAccess
      .map((access) => access.poll)
      .filter((poll) => poll.expiresAt > now);

    return [...publicPolls, ...privatePolls];
  }

  async getPollDetails(pollId: string): Promise<any> {
    const poll = await this.pollRepository.findOne({
      where: { id: pollId },
      relations: ['options', 'createdBy'],
    });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    // Get vote counts for each option
    const optionsWithCounts = await Promise.all(
      poll.options.map(async (option) => {
        const voteCount = await this.voteRepository.count({
          where: { pollOptionId: option.id },
        });
        return {
          id: option.id,
          text: option.text,
          voteCount,
        };
      }),
    );

    return {
      id: poll.id,
      title: poll.title,
      description: poll.description,
      isPublic: poll.isPublic,
      expiresAt: poll.expiresAt,
      createdAt: poll.createdAt,
      createdBy: {
        id: poll.createdBy.id,
        name: poll.createdBy.name,
        email: poll.createdBy.email,
      },
      options: optionsWithCounts,
      isExpired: poll.expiresAt < new Date(),
    };
  }

  async castVote(pollId: string, voteDto: VoteDto, userId: string): Promise<any> {
    try {
      console.log('🗳️ Casting vote - pollId:', pollId, 'userId:', userId, 'optionId:', voteDto.optionId);

      const { optionId } = voteDto;

      // Verify option belongs to poll
      const option = await this.pollOptionRepository.findOne({
        where: { id: optionId, pollId },
      });

      if (!option) {
        console.error('❌ Invalid poll option:', optionId, 'for poll:', pollId);
        throw new BadRequestException('Invalid poll option');
      }

      console.log('✅ Valid option found:', option.text);

      // Create vote
      const vote = this.voteRepository.create({
        userId,
        pollOptionId: optionId,
      });

      await this.voteRepository.save(vote);
      console.log('✅ Vote saved successfully');

      // Return success message with vote details
      return {
        message: 'Vote recorded successfully',
        pollId,
        optionId,
        success: true,
      };

    } catch (error) {
      console.error('❌ Error in castVote:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`Failed to cast vote: ${error.message}`);
    }
  }

  async getExpiredPollsForUser(userId: string): Promise<Poll[]> {
    try {
      const now = new Date();
      console.log('🔍 Getting expired polls for user:', userId, 'Current time:', now.toISOString());
      
      // Get all expired polls
      const allPolls = await this.pollRepository.find({
        relations: ['options', 'createdBy'],
        order: { createdAt: 'DESC' },
      });
      
      console.log('🔍 Total polls found:', allPolls.length);
      
      const expiredPolls = allPolls.filter(poll => poll.expiresAt <= now);
      console.log('🔍 Total expired polls:', expiredPolls.length);
      
      // Get user's private poll access
      const privatePollAccess = await this.privatePollAccessRepository.find({
        where: { userId },
      });
      
      const accessiblePollIds = new Set(privatePollAccess.map(access => access.pollId));
      console.log('🔍 User has access to private polls:', Array.from(accessiblePollIds));
      
      const accessibleExpiredPolls = expiredPolls.filter(poll => {
        const isPublic = poll.isPublic;
        const hasPrivateAccess = accessiblePollIds.has(poll.id);
        
        console.log(`🔍 Poll "${poll.title}": isPublic=${isPublic}, hasPrivateAccess=${hasPrivateAccess}`);
        
        // User can see expired polls if:
        // 1. Poll is public, OR
        // 2. User had permission to vote on the poll (private access)
        return isPublic || hasPrivateAccess;
      });
      
      console.log('✅ Found', accessibleExpiredPolls.length, 'accessible expired polls for user');
      return accessibleExpiredPolls;
    } catch (error) {
      console.error('❌ Error in getExpiredPollsForUser:', error);
      console.error('❌ Error details:', error.message);
      console.error('❌ Error stack:', error.stack);
      throw error;
    }
  }

  async getExpiredPublicPolls(): Promise<Poll[]> {
    try {
      const now = new Date();
      console.log('🔍 Getting expired public polls. Current time:', now.toISOString());
      
      // Use simple find and filter approach for reliability
      console.log('🔍 Fetching all polls from database...');
      const allPolls = await this.pollRepository.find({
        relations: ['options', 'createdBy'],
        order: { createdAt: 'DESC' },
      });
      
      console.log('🔍 Total polls found:', allPolls.length);
      
      const expiredPublicPolls = allPolls.filter(poll => {
        const isExpired = poll.expiresAt <= now;
        const isPublic = poll.isPublic;
        
        console.log(`🔍 Poll "${poll.title}": isPublic=${isPublic}, isExpired=${isExpired}, expiresAt=${poll.expiresAt}`);
        
        return isPublic && isExpired;
      });
      
      console.log('✅ Found', expiredPublicPolls.length, 'expired public polls');
      return expiredPublicPolls;
    } catch (error) {
      console.error('❌ Error in getExpiredPublicPolls:', error);
      console.error('❌ Error details:', error.message);
      console.error('❌ Error stack:', error.stack);
      throw error;
    }
  }

  async getAllExpiredPolls(): Promise<Poll[]> {
    try {
      const now = new Date();
      console.log('🔍 Getting all expired polls. Current time:', now.toISOString());
      
      // Use simple find and filter approach for reliability
      console.log('🔍 Fetching all polls from database...');
      const allPolls = await this.pollRepository.find({
        relations: ['options', 'createdBy'],
        order: { createdAt: 'DESC' },
      });
      
      console.log('🔍 Total polls found:', allPolls.length);
      
      const expiredPolls = allPolls.filter(poll => {
        const isExpired = poll.expiresAt <= now;
        console.log(`🔍 Poll "${poll.title}": isExpired=${isExpired}, expiresAt=${poll.expiresAt}`);
        return isExpired;
      });
      
      console.log('✅ Found', expiredPolls.length, 'expired polls');
      return expiredPolls;
    } catch (error) {
      console.error('❌ Error in getAllExpiredPolls:', error);
      console.error('❌ Error details:', error.message);
      console.error('❌ Error stack:', error.stack);
      throw error;
    }
  }

  async debugGetAllPolls(): Promise<Poll[]> {
    try {
      console.log('🔍 Debug: Getting all polls from database');
      
      const polls = await this.pollRepository.find({
        relations: ['options', 'createdBy'],
        order: { createdAt: 'DESC' },
      });
      
      console.log('✅ Debug: Found', polls.length, 'total polls in database');
      return polls;
    } catch (error) {
      console.error('❌ Error in debugGetAllPolls:', error);
      throw error;
    }
  }

  async togglePollVisibility(pollId: string, userId: string, userRole?: string): Promise<Poll> {
    const poll = await this.pollRepository.findOne({
      where: { id: pollId },
      relations: ['createdBy'],
    });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    // Check permissions: Admin can modify any poll, regular users can only modify their own
    const isOwner = poll.createdById === userId;
    const isAdmin = userRole === 'admin';
    
    if (!isAdmin && !isOwner) {
      throw new ForbiddenException('You can only modify your own polls');
    }

    const now = new Date();
    if (poll.expiresAt < now) {
      throw new BadRequestException('Cannot modify expired polls');
    }

    poll.isPublic = !poll.isPublic;
    await this.pollRepository.save(poll);

    return poll;
  }

  async getPollResults(pollId: string, userId: string, userRole: string): Promise<any> {
    try {
      console.log('📊 Fetching poll results for pollId:', pollId, 'userId:', userId);

      const poll = await this.pollRepository.findOne({
        where: { id: pollId },
        relations: ['options', 'createdBy'],
      });

      if (!poll) {
        console.error('❌ Poll not found:', pollId);
        throw new NotFoundException('Poll not found');
      }

      console.log('✅ Poll found:', poll.title, 'with', poll.options?.length || 0, 'options');

      const now = new Date();
      const isExpired = poll.expiresAt < now;

      // For regular users, restrict access to expired polls
      if (userRole === 'user' && isExpired && !poll.isPublic) {
        // Check if user had voting permission for this private poll
        const hasAccess = await this.privatePollAccessRepository.findOne({
          where: {
            pollId: pollId,
            userId: userId,
          },
        });

        if (!hasAccess) {
          throw new ForbiddenException('You can only view results of expired polls you had permission to vote on');
        }
      }

      // Check if user has voted
      const userVote = await this.voteRepository
        .createQueryBuilder('vote')
        .innerJoin('vote.pollOption', 'pollOption')
        .where('pollOption.pollId = :pollId', { pollId })
        .andWhere('vote.userId = :userId', { userId })
        .getOne();

      console.log('🗳️ User vote status:', userVote ? 'Voted' : 'Not voted');

      // Get total votes
      const totalVotes = await this.voteRepository
        .createQueryBuilder('vote')
        .innerJoin('vote.pollOption', 'pollOption')
        .where('pollOption.pollId = :pollId', { pollId })
        .getCount();

      console.log('📈 Total votes:', totalVotes);

      // Calculate percentages based on poll type
      let baseCount = totalVotes;

      if (!poll.isPublic) {
        // For private polls, base percentage on total assigned users
        const assignedUsersCount = await this.privatePollAccessRepository.count({
          where: { pollId },
        });
        baseCount = assignedUsersCount > 0 ? assignedUsersCount : totalVotes;
        console.log('🔒 Private poll - base count:', baseCount, '(assigned users)');
      }

      // Handle empty options array
      if (!poll.options || poll.options.length === 0) {
        console.warn('⚠️ Poll has no options');
        return {
          id: poll.id,
          title: poll.title,
          description: poll.description || '',
          isPublic: poll.isPublic,
          expiresAt: poll.expiresAt,
          isExpired,
          totalVotes: 0,
          baseCount: 0,
          options: [],
          userVoted: false,
          userVotedOptionId: null,
          createdBy: poll.createdBy ? {
            id: poll.createdBy.id,
            name: poll.createdBy.name,
          } : { id: 'unknown', name: 'Unknown' },
        };
      }

      const optionsWithResults = await Promise.all(
        poll.options.map(async (option) => {
          const voteCount = await this.voteRepository.count({
            where: { pollOptionId: option.id },
          });
          const percentage = baseCount > 0 ? ((voteCount / baseCount) * 100) : 0;
          return {
            id: option.id,
            text: option.text,
            voteCount,
            percentage: parseFloat(percentage.toFixed(2)),
          };
        }),
      );

      const result = {
        id: poll.id,
        title: poll.title,
        description: poll.description || '',
        isPublic: poll.isPublic,
        expiresAt: poll.expiresAt,
        isExpired,
        totalVotes,
        baseCount,
        options: optionsWithResults,
        userVoted: !!userVote,
        userVotedOptionId: userVote?.pollOptionId || null,
        createdBy: poll.createdBy ? {
          id: poll.createdBy.id,
          name: poll.createdBy.name,
        } : { id: 'unknown', name: 'Unknown' },
      };

      console.log('✅ Returning poll results:', JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      console.error('❌ Error in getPollResults:', error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to fetch poll results: ${error.message}`);
    }
  }
}
