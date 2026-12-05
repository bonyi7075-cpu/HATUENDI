import { BadRequestException, Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminService } from './admin.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('dashboard/summary')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE, Role.EVENT_OPERATIONS)
  summary() { return this.admin.summary(); }

  @Get('orders')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE, Role.EVENT_OPERATIONS)
  orders(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.admin.ordersList(Number(page || 1), Number(pageSize || 25));
  }

  @Get('payments')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE)
  payments(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.admin.paymentsList(Number(page || 1), Number(pageSize || 25));
  }

  @Get('users')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  users() { return this.admin.usersList(); }

  @Patch('users/:id')
  @Roles(Role.SUPER_ADMIN)
  updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() request: AuthenticatedRequest) {
    const actorId = request.user?.id;
    if (typeof actorId !== 'string') throw new BadRequestException('Authenticated user context missing');
    if (id === actorId && dto.isActive === false) throw new BadRequestException('You cannot deactivate your own account');
    return this.admin.updateUser(actorId, id, dto);
  }

  @Get('audit-logs')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE)
  auditLogs(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.admin.auditLogs(Number(page || 1), Number(pageSize || 50));
  }
}
