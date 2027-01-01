import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { uuid } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentUser } from '../auth/access.js';
import { PERMISSION_GROUPS } from '../auth/permissions.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { memberInput, newMemberInput, roleInput, TeamService, type MemberInput, type NewMemberInput, type RoleInput } from './team.service.js';

const idParam = new ZodPipe(uuid);

@Controller('admin')
@Allow('team.manage')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get('permissions')
  permissions() {
    return PERMISSION_GROUPS;
  }

  @Get('members')
  members() {
    return this.team.members();
  }

  @Post('members')
  addMember(@Body(new ZodPipe(newMemberInput)) body: NewMemberInput, @CurrentUser() by: SignedInUser) {
    return this.team.addMember(body, by);
  }

  @Put('members/:id')
  @HttpCode(204)
  updateMember(@Param('id', idParam) id: string, @Body(new ZodPipe(memberInput)) body: MemberInput, @CurrentUser() by: SignedInUser) {
    return this.team.updateMember(id, body, by);
  }

  @Delete('members/:id')
  @HttpCode(204)
  removeMember(@Param('id', idParam) id: string, @CurrentUser() by: SignedInUser) {
    return this.team.removeMember(id, by);
  }

  @Get('roles')
  roles() {
    return this.team.roles();
  }

  @Post('roles')
  addRole(@Body(new ZodPipe(roleInput)) body: RoleInput, @CurrentUser() by: SignedInUser) {
    return this.team.addRole(body, by);
  }

  @Put('roles/:id')
  updateRole(@Param('id', idParam) id: string, @Body(new ZodPipe(roleInput)) body: RoleInput, @CurrentUser() by: SignedInUser) {
    return this.team.updateRole(id, body, by);
  }

  @Delete('roles/:id')
  @HttpCode(204)
  removeRole(@Param('id', idParam) id: string, @CurrentUser() by: SignedInUser) {
    return this.team.removeRole(id, by);
  }
}
