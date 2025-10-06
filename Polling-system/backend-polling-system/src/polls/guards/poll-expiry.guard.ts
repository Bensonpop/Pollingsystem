import { Injectable, CanActivate, ExecutionContext, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Poll } from '../entities/poll.entity';

@Injectable()
export class PollExpiryGuard implements CanActivate {
  constructor(
    @InjectRepository(Poll)
    private pollRepository: Repository<Poll>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const pollId = request.params.id;

    if (!pollId) {
      return true; // No poll ID, skip guard
    }

    const poll = await this.pollRepository.findOne({
      where: { id: pollId },
    });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    const now = new Date();
    const isExpired = poll.expiresAt < now;

    // Check if the route is for voting or editing
    const isVotingRoute = request.url.includes('/vote');
    const isEditRoute = request.method === 'PUT' || request.method === 'PATCH';

    if (isExpired && (isVotingRoute || isEditRoute)) {
      throw new BadRequestException('This poll has expired and cannot be modified or voted on');
    }

    return true;
  }
}
