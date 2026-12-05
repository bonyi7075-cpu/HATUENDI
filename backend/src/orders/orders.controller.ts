import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Body() dto: CreateOrderDto, @Req() request: AuthenticatedRequest) {
    return this.orders.create(this.customerId(request), dto);
  }

  @Get('me')
  listMine(@Req() request: AuthenticatedRequest) {
    return this.orders.listMine(this.customerId(request));
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.orders.cancel(this.customerId(request), id);
  }

  private customerId(request: AuthenticatedRequest): string {
    const id = request.user?.id;
    if (typeof id !== 'string') throw new Error('Authenticated user context missing');
    return id;
  }
}
