import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminOnly, AnyRole, Public } from '../auth/access';
import { AdminsService } from './admins.service';
import { ChangePassword, CreateAdminDto, TeamMemberDto, UpdateMemberDto, UserLoginDto } from './dto/admin.dto';

@Controller('admins')
@ApiTags('admins')
@ApiBearerAuth()
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Post('sign-in')
  @Public()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  signIn(@Body() dto: UserLoginDto) {
    return this.adminsService.loginUser(dto);
  }

  /** First account on a new installation. Off unless ADMIN_CREATE_SECRET is set. */
  @Post('create')
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@Body() dto: CreateAdminDto) {
    return this.adminsService.createWithSecret(dto);
  }

  @Get('own-detail')
  viewOwnDetail(@Req() req: any) {
    return this.adminsService.viewOwnDetail(req.user);
  }

  @Put('change-password')
  @AnyRole()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  changePassword(@Body() dto: ChangePassword, @Req() req: any) {
    return this.adminsService.changePassword(dto, req.user);
  }

  @Get()
  @AdminOnly()
  list() {
    return this.adminsService.list();
  }

  @Post()
  @AdminOnly()
  add(@Body() dto: TeamMemberDto, @Req() req: any) {
    return this.adminsService.add(dto, req.user);
  }

  @Patch(':id')
  @AdminOnly()
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMemberDto, @Req() req: any) {
    return this.adminsService.updateMember(id, dto, req.user);
  }
}
