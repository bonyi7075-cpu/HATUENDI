import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OperationsService } from './operations.service';
import { CreateReadinessTaskDto, UpdateReadinessTaskDto } from './dto/readiness.dto';
import { CreateRunOfShowItemDto, UpdateRunOfShowItemDto } from './dto/run-of-show.dto';
import { AssignEventStaffDto } from './dto/staff.dto';
import { CreateIncidentDto, UpdateIncidentDto } from './dto/incident.dto';
import { CreateEventZoneDto } from './dto/zone.dto';

type AuthRequest = Request & { user: { sub: string } };
@UseGuards(JwtAuthGuard)
@Controller('events/:eventId')
export class OperationsController {
  constructor(private readonly operations: OperationsService) {}
  @Get('operations') dashboard(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.dashboard(req.user.sub, id); }
  @Get('readiness') tasks(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.listTasks(req.user.sub, id); }
  @Post('readiness') createTask(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: CreateReadinessTaskDto) { return this.operations.createTask(req.user.sub, id, dto); }
  @Patch('readiness/:taskId') updateTask(@Req() req: AuthRequest, @Param('eventId') id: string, @Param('taskId') taskId: string, @Body() dto: UpdateReadinessTaskDto) { return this.operations.updateTask(req.user.sub, id, taskId, dto); }
  @Get('run-of-show') runOfShow(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.listRunOfShow(req.user.sub, id); }
  @Post('run-of-show') createRunOfShow(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: CreateRunOfShowItemDto) { return this.operations.createRunOfShowItem(req.user.sub, id, dto); }
  @Patch('run-of-show/:itemId') updateRunOfShow(@Req() req: AuthRequest, @Param('eventId') id: string, @Param('itemId') itemId: string, @Body() dto: UpdateRunOfShowItemDto) { return this.operations.updateRunOfShowItem(req.user.sub, id, itemId, dto); }
  @Post('staff/:assignmentId/revoke') revokeStaff(@Req() req: AuthRequest, @Param('eventId') id: string, @Param('assignmentId') assignmentId: string) { return this.operations.revokeStaff(req.user.sub, id, assignmentId); }
  @Get('staff') staff(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.listStaff(req.user.sub, id); }
  @Post('staff') assignStaff(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: AssignEventStaffDto) { return this.operations.assignStaff(req.user.sub, id, dto); }
  @Get('incidents') incidents(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.listIncidents(req.user.sub, id); }
  @Post('incidents') reportIncident(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: CreateIncidentDto) { return this.operations.reportIncident(req.user.sub, id, dto); }
  @Patch('incidents/:incidentId') updateIncident(@Req() req: AuthRequest, @Param('eventId') id: string, @Param('incidentId') incidentId: string, @Body() dto: UpdateIncidentDto) { return this.operations.updateIncident(req.user.sub, id, incidentId, dto); }
  @Get('zones') zones(@Req() req: AuthRequest, @Param('eventId') id: string) { return this.operations.listZones(req.user.sub, id); }
  @Post('zones') createZone(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: CreateEventZoneDto) { return this.operations.createZone(req.user.sub, id, dto); }
}
