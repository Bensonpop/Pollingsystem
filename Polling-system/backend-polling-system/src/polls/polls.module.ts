import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PollsController } from './polls.controller';
import { PollsService } from './polls.service';
import { Poll } from './entities/poll.entity';
import { PollOption } from './entities/poll-option.entity';
import { Vote } from './entities/vote.entity';
import { PrivatePollAccess } from './entities/private-poll-access.entity';
import { AuthModule } from '../auth/auth.module';
import { PollAccessGuard } from './guards/poll-access.guard';
import { PollExpiryGuard } from './guards/poll-expiry.guard';
import { VoteGuard } from './guards/vote.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Poll, PollOption, Vote, PrivatePollAccess]),
    AuthModule,
  ],
  controllers: [PollsController],
  providers: [PollsService, PollAccessGuard, PollExpiryGuard, VoteGuard],
})
export class PollsModule {}
