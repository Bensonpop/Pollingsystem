import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { PollsService } from './polls.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { VoteDto } from './dto/vote.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PollAccessGuard } from './guards/poll-access.guard';
import { PollExpiryGuard } from './guards/poll-expiry.guard';
import { VoteGuard } from './guards/vote.guard';

@Controller('polls')
@UseGuards(JwtAuthGuard)
export class PollsController {
  constructor(private readonly pollsService: PollsService) {}

  // ==================== ADMIN ONLY ROUTES ====================

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  async createPoll(
    @Body() createPollDto: CreatePollDto,
    @CurrentUser() user: any,
  ) {
    return this.pollsService.createPoll(createPollDto, user.userId);
  }

  @Put(':id')
  @UseGuards(RolesGuard, PollExpiryGuard)
  @Roles('admin')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async updatePoll(
    @Param('id') id: string,
    @Body() updatePollDto: UpdatePollDto,
    @CurrentUser() user: any,
  ) {
    try {
      console.log('🎯 Controller: updatePoll called for poll:', id, 'by user:', user.userId);
      const result = await this.pollsService.updatePoll(id, updatePollDto, user.userId, user.role);
      console.log('✅ Controller: updatePoll completed successfully');
      return result;
    } catch (error) {
      console.error('❌ Controller: updatePoll error:', error);
      throw error;
    }
  }

  @Put(':id/public')
  @UseGuards(RolesGuard)
  @Roles('admin')
  async setPollPublic(
    @Param('id') id: string,
    @Body() body: { isPublic: boolean },
    @CurrentUser() user: any,
  ) {
    const poll = await this.pollsService.updatePoll(id, { isPublic: body.isPublic } as any, user.userId, user.role);
    return poll;
  }

  @Get('my')
  @UseGuards(RolesGuard)
  @Roles('admin')
  async getMyPolls(@CurrentUser() user: any) {
    return this.pollsService.getMyPolls(user.userId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePoll(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    await this.pollsService.deletePoll(id, user.userId, user.role);
  }

  // ==================== USER ROUTES ====================

  @Get()
  async getAllActivePolls(@CurrentUser() user: any) {
    return this.pollsService.getAllActivePolls(user.userId, user.role);
  }

  @Get('test/simple')
  async testSimple() {
    try {
      console.log('🧪 Testing simple endpoint without auth...');
      return { 
        message: 'Simple test endpoint working',
        timestamp: new Date().toISOString(),
        status: 'success'
      };
    } catch (error) {
      console.error('❌ Error in simple test:', error);
      throw error;
    }
  }

  @Get('debug/all')
  async getAllPollsDebug(@CurrentUser() user: any) {
    try {
      console.log('🧪 Debug endpoint called by user:', user?.userId || user?.id);
      // Debug endpoint to see all polls and their status
      const allPolls = await this.pollsService.debugGetAllPolls();
      const now = new Date();
      
      return allPolls.map(poll => ({
        id: poll.id,
        title: poll.title,
        isPublic: poll.isPublic,
        expiresAt: poll.expiresAt,
        isExpired: poll.expiresAt <= now,
        createdBy: poll.createdBy?.name || 'Unknown'
      }));
    } catch (error) {
      console.error('❌ Error in debug endpoint:', error);
      throw error;
    }
  }

  @Get('expired')
  async getExpiredPolls(@CurrentUser() user: any) {
    try {
      console.log('🔍 Raw user object:', JSON.stringify(user, null, 2));
      console.log('🔍 User ID:', user?.userId || user?.id || user?.sub);
      console.log('🔍 User Role:', user?.role);
      
      // Ensure we have a valid user
      if (!user) {
        console.error('❌ No user found in request');
        throw new Error('User not authenticated');
      }
      
      const userRole = user.role || 'user';
      const userId = user.userId || user.id || user.sub;
      
      console.log('🔍 Fetching expired polls for user:', userId, 'role:', userRole);
      
      if (userRole === 'admin') {
        console.log('📈 Admin user - getting all expired polls');
        const polls = await this.pollsService.getAllExpiredPolls();
        console.log('📊 Admin - Found', polls.length, 'expired polls');
        return polls;
      } else {
        console.log('📈 Regular user - getting expired polls they have access to');
        const polls = await this.pollsService.getExpiredPollsForUser(userId);
        console.log('📊 User - Found', polls.length, 'accessible expired polls');
        return polls;
      }
    } catch (error) {
      console.error('❌ Error fetching expired polls:', error);
      console.error('❌ Error stack:', error.stack);
      
      // Return a more detailed error response
      throw new Error(`Failed to fetch expired polls: ${error.message}`);
    }
  }

  @Get(':id')
  @UseGuards(PollAccessGuard)
  async getPollDetails(@Param('id') id: string) {
    return this.pollsService.getPollDetails(id);
  }

  @Post(':id/vote')
  @UseGuards(PollAccessGuard, PollExpiryGuard, VoteGuard)
  @HttpCode(HttpStatus.CREATED)
  async castVote(
    @Param('id') id: string,
    @Body() voteDto: VoteDto,
    @CurrentUser() user: any,
  ) {
    return this.pollsService.castVote(id, voteDto, user.userId);
  }

  @Get(':id/results')
  @UseGuards(PollAccessGuard)
  async getPollResults(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.pollsService.getPollResults(id, user.userId, user.role);
  }

  // ==================== ADMIN VISIBILITY CONTROL ====================

  @Put(':id/visibility')
  @UseGuards(RolesGuard)
  @Roles('admin')
  async togglePollVisibility(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.pollsService.togglePollVisibility(id, user.userId, user.role);
  }
}
