import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminService } from './admin.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { RequestRefundDto } from './dto/request-refund.dto';
import { CompleteRefundDto } from './dto/complete-refund.dto';
import { RejectRefundDto } from './dto/reject-refund.dto';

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

  @Get('refunds')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE)
  refunds(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.admin.refundsList(Number(page || 1), Number(pageSize || 25));
  }

  @Post('orders/:orderId/refunds')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE)
  requestRefund(@Param('orderId') orderId: string, @Body() dto: RequestRefundDto, @Req() request: AuthenticatedRequest) {
    const actorId = request.user?.id;
    if (typeof actorId !== 'string') throw new BadRequestException('Authenticated user context missing');
    return this.admin.requestRefund(actorId, orderId, dto.reason);
  }

  @Patch('refunds/:id/complete')
  @Roles(Role.SUPER_ADMIN, Role.FINANCE)
  completeRefund(@Param('id') id: string, @Body() dto: CompleteRefundDto, @Req() request: AuthenticatedRequest) {
    const actorId = request.user?.id;
    if (typeof actorId !== 'string') throw new BadRequestException('Authenticated user context missing');
    return this.admin.completeRefund(actorId, id, dto.providerReference);
  }

  @Patch('refunds/:id/reject')
  @Roles(Role.SUPER_ADMIN, Role.FINANCE)
  rejectRefund(@Param('id') id: string, @Body() dto: RejectRefundDto, @Req() request: AuthenticatedRequest) {
    const actorId = request.user?.id;
    if (typeof actorId !== 'string') throw new BadRequestException('Authenticated user context missing');
    return this.admin.rejectRefund(actorId, id, dto.reason);
  }

  @Get('audit-logs')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.FINANCE)
  auditLogs(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.admin.auditLogs(Number(page || 1), Number(pageSize || 50));
  }
}
