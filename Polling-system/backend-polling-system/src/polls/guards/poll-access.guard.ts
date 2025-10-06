import { Injectable, CanActivate, ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Poll } from '../entities/poll.entity';
import { PrivatePollAccess } from '../entities/private-poll-access.entity';

@Injectable()
export class PollAccessGuard implements CanActivate {
  constructor(
    @InjectRepository(Poll)
    private pollRepository: Repository<Poll>,
    @InjectRepository(PrivatePollAccess)
    private privatePollAccessRepository: Repository<PrivatePollAccess>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const pollId = request.params.id;

    if (!pollId) {
      return true; // No poll ID in route, skip this guard
    }

    const poll = await this.pollRepository.findOne({
      where: { id: pollId },
      relations: ['createdBy'],
    });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    const now = new Date();
    const isExpired = poll.expiresAt < now;
    const isResultsEndpoint = request.url.includes('/results');

    // For expired polls, apply access control rules
    if (isExpired && user.role === 'user') {
      // Check if user can access this expired poll
      if (!poll.isPublic) {
        // For private expired polls, check if user had voting permission
        const hasAccess = await this.privatePollAccessRepository.findOne({
          where: {
            pollId: pollId,
            userId: user.userId,
          },
        });

        if (!hasAccess) {
          throw new ForbiddenException('You can only view expired polls you had permission to vote on');
        }
      }
      // Public expired polls are accessible to all users
    }

    // Public polls are accessible to everyone
    if (poll.isPublic) {
      return true;
    }

    // Admin who created the poll can access
    if (user.role === 'admin' && poll.createdById === user.userId) {
      return true;
    }

    // All admins can access any poll
    if (user.role === 'admin') {
      return true;
    }

    // Check if user has explicit access to private poll
    const hasAccess = await this.privatePollAccessRepository.findOne({
      where: {
        pollId: pollId,
        userId: user.userId,
      },
    });

    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this private poll');
    }

    return true;
  }
}
