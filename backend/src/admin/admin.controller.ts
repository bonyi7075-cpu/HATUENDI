import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminService } from './admin.service';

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
}
