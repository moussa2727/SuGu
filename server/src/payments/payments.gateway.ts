import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import {
  UpdatePaymentDto,
  UpdatePaymentStatusDto,
} from './dto/update-payment.dto';
import { PaymentStatus } from '@prisma/client';

// WebSocket payload types
interface FindAllPaymentsPayload {
  page?: number;
  limit?: number;
  orderId?: string;
  status?: PaymentStatus;
}

interface UpdatePaymentPayload {
  id: string;
  dto: UpdatePaymentDto;
}

interface UpdateStatusPayload {
  id: string;
  dto: UpdatePaymentStatusDto;
}

@WebSocketGateway({
  namespace: '/payments',
})
export class PaymentsGateway {
  constructor(private readonly paymentsService: PaymentsService) {}

  @SubscribeMessage('createPayment')
  async create(@MessageBody() createDto: CreatePaymentDto) {
    return this.paymentsService.create(createDto);
  }

  @SubscribeMessage('findAllPayments')
  async findAll(@MessageBody() payload: FindAllPaymentsPayload) {
    return this.paymentsService.findAll({
      page: payload.page,
      limit: payload.limit,
      orderId: payload.orderId,
      status: payload.status,
    });
  }

  @SubscribeMessage('findOnePayment')
  async findOne(@MessageBody() id: string) {
    return this.paymentsService.findOne(id);
  }

  @SubscribeMessage('updatePayment')
  async update(@MessageBody() payload: UpdatePaymentPayload) {
    return this.paymentsService.update(payload.id, payload.dto);
  }

  @SubscribeMessage('updatePaymentStatus')
  async updateStatus(@MessageBody() payload: UpdateStatusPayload) {
    return this.paymentsService.updateStatus(payload.id, payload.dto);
  }

  @SubscribeMessage('removePayment')
  async remove(@MessageBody() id: string) {
    await this.paymentsService.remove(id);
    return { success: true, message: 'Paiement supprimé' };
  }
}
