import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { timingSafeEqual } from 'crypto';
import { AuditService } from '../audit/audit.module';
import { DtoConverter } from '../utility/dto-converter.utils';
import { ResponseUtility } from '../utility/response.utility';
import { Repository } from 'typeorm';
import { ChangePassword, CreateAdminDto, TeamMemberDto, UpdateMemberDto, UserLoginDto } from './dto/admin.dto';
import { JwtPayload } from './dto/jwt-payload';
import { Admin } from './entities/admin.entity';

// Compared when the username is unknown, so both failures take equally long.
const DUMMY_HASH = bcrypt.hashSync('no such account', 10);

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(Admin) private adminRepo: Repository<Admin>,
    private responseUtility: ResponseUtility,
    private jwtService: JwtService,
    private audit: AuditService,
  ) {}

  async createWithSecret(dto: CreateAdminDto) {
    const expected = Buffer.from(process.env.ADMIN_CREATE_SECRET || '');
    const given = Buffer.from(dto.secretKey);
    if (!expected.length || expected.length !== given.length || !timingSafeEqual(expected, given)) {
      throw new BadRequestException('Secret Key did not match');
    }
    return this.responseUtility.getSuccess('Admin created', DtoConverter.getOwnDetailDto(await this.insert({ ...dto, role: 'admin' })));
  }

  async loginUser({ username, password }: UserLoginDto) {
    const admin = await this.adminRepo.findOne({ where: { username } });
    const matches = await bcrypt.compare(password, admin ? admin.password : DUMMY_HASH);
    if (!admin || !matches || !admin.isActive) throw new UnauthorizedException('Username or password is incorrect');

    await this.adminRepo.update(admin.id, { lastSignIn: new Date() });
    await this.audit.record(admin, 'signed_in', admin.name);
    const payload: JwtPayload = { username: admin.username, v: admin.tokenVersion };
    return { username: admin.username, expiresIn: process.env.JWT_EXPIRY || '12h', accessToken: this.jwtService.sign(payload) };
  }

  async validateUser({ username, v }: JwtPayload): Promise<Admin> {
    const admin = username && (await this.adminRepo.findOne({ where: { username } }));
    if (!admin || !admin.isActive || (v ?? 0) !== admin.tokenVersion) throw new UnauthorizedException('Sign in again');
    return admin;
  }

  viewOwnDetail(admin: Admin) {
    return this.responseUtility.getSuccessData(DtoConverter.getOwnDetailDto(admin));
  }

  async changePassword({ oldPassword, newPassword }: ChangePassword, admin: Admin) {
    // 400, not 401: the session is fine, and a 401 would sign the person out.
    if (!(await bcrypt.compare(oldPassword, admin.password))) throw new BadRequestException('Current password is incorrect');
    if (oldPassword === newPassword) throw new BadRequestException('Choose a password you are not already using');
    await this.adminRepo.update(admin.id, { password: await bcrypt.hash(newPassword, 10), tokenVersion: admin.tokenVersion + 1 });
    await this.audit.record(admin, 'changed_password', admin.name);
    return this.responseUtility.getSuccessMessage('Password Changed');
  }

  async list() {
    const admins = await this.adminRepo.find({ order: { isActive: 'DESC', name: 'ASC' } });
    return this.responseUtility.getSuccessData(admins.map(DtoConverter.getOwnDetailDto));
  }

  async add(dto: TeamMemberDto, actor: Admin) {
    const admin = await this.insert(dto);
    await this.audit.record(actor, 'added_member', admin.name, null, [{ field: 'role', to: admin.role }]);
    return this.responseUtility.getSuccess('Team member added', DtoConverter.getOwnDetailDto(admin));
  }

  async updateMember(id: number, { role, isActive, newPassword }: UpdateMemberDto, actor: Admin) {
    const member = await this.adminRepo.findOneByOrFail({ id });
    // Also guarantees there is always at least one active admin: the one making the change.
    if (+member.id === +actor.id) throw new BadRequestException('You cannot change your own access. Ask another admin.');

    const patch: Partial<Admin> = {};
    const changes = [];
    if (role !== undefined && role !== member.role) {
      patch.role = role;
      changes.push({ field: 'role', from: member.role, to: role });
    }
    if (isActive !== undefined && isActive !== member.isActive) {
      patch.isActive = isActive;
      changes.push({ field: 'access', from: member.isActive ? 'active' : 'off', to: isActive ? 'active' : 'off' });
    }
    if (newPassword) {
      patch.password = await bcrypt.hash(newPassword, 10);
      changes.push({ field: 'password' });
    }
    if (newPassword || patch.isActive === false) patch.tokenVersion = member.tokenVersion + 1;
    if (changes.length) {
      await this.adminRepo.update(id, patch);
      await this.audit.record(actor, 'updated_member', member.name, null, changes);
    }
    return this.responseUtility.getSuccess('Team member updated', DtoConverter.getOwnDetailDto({ ...member, ...patch } as Admin));
  }

  private async insert(dto: TeamMemberDto) {
    const { username, password, name, email, phone, role } = dto;
    const admin = this.adminRepo.create({ username, password, name: name.trim(), email: email || null, phone: phone || null, role, isActive: true, tokenVersion: 0, createdDate: new Date() });
    try {
      return await this.adminRepo.save(admin);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw new BadRequestException('Username in use. Try another one');
      throw error;
    }
  }
}
