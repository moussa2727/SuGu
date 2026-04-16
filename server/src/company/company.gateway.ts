import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { CompanyService } from './company.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CompanyQueryDto } from './dto/company-query.dto';
import { UserRole } from '@prisma/client';

// WebSocket events payload types
interface CreateCompanyPayload {
  dto: CreateCompanyDto;
  userId: string;
}

interface UpdateCompanyPayload {
  id: string;
  dto: UpdateCompanyDto;
  userId: string;
  userRole: UserRole;
}

interface RemoveCompanyPayload {
  id: string;
  userId: string;
  userRole: UserRole;
}

@WebSocketGateway({
  namespace: '/companies',
})
export class CompanyGateway {
  constructor(private readonly companyService: CompanyService) {}

  @SubscribeMessage('createCompany')
  async create(@MessageBody() payload: CreateCompanyPayload) {
    return this.companyService.create(payload.dto, payload.userId);
  }

  @SubscribeMessage('findAllCompany')
  async findAll(@MessageBody() query: CompanyQueryDto) {
    return this.companyService.findAll(query);
  }

  @SubscribeMessage('findOneCompany')
  async findOne(@MessageBody() id: string) {
    return this.companyService.findOne(id);
  }

  @SubscribeMessage('updateCompany')
  async update(@MessageBody() payload: UpdateCompanyPayload) {
    return this.companyService.update(
      payload.id,
      payload.dto,
      payload.userId,
      payload.userRole,
    );
  }

  @SubscribeMessage('removeCompany')
  async remove(@MessageBody() payload: RemoveCompanyPayload) {
    await this.companyService.remove(
      payload.id,
      payload.userId,
      payload.userRole,
    );
    return { success: true, message: 'Société supprimée' };
  }

  @SubscribeMessage('findMyCompany')
  async findMyCompany(@MessageBody() userId: string) {
    return this.companyService.findByUserId(userId);
  }
}
