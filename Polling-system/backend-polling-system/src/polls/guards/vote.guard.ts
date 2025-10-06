import { Injectable, CanActivate, ExecutionContext, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vote } from '../entities/vote.entity';
import { Poll } from '../entities/poll.entity';
import { PollOption } from '../entities/poll-option.entity';

@Injectable()
export class VoteGuard implements CanActivate {
  constructor(
    @InjectRepository(Vote)
    private voteRepository: Repository<Vote>,
    @InjectRepository(Poll)
    private pollRepository: Repository<Poll>,
    @InjectRepository(PollOption)
    private pollOptionRepository: Repository<PollOption>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const pollId = request.params.id;

    if (!pollId) {
      return true;
    }

    const poll = await this.pollRepository.findOne({
      where: { id: pollId },
      relations: ['options'],
    });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    // Check if user has already voted in this poll
    const existingVote = await this.voteRepository
      .createQueryBuilder('vote')
      .innerJoin('vote.pollOption', 'pollOption')
      .where('pollOption.pollId = :pollId', { pollId })
      .andWhere('vote.userId = :userId', { userId: user.userId })
      .getOne();

    if (existingVote) {
      throw new BadRequestException('You have already voted in this poll');
    }

    return true;
  }
}
