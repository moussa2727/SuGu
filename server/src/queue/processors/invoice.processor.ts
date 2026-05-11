// queue/processors/invoice.processor.ts
import { Processor, Process } from '@nestjs/bull';
import bull from 'bull';
import { Logger } from '@nestjs/common';
import { InvoiceService } from '@/common/invoice/invoice.service';

@Processor('critical')
export class InvoiceProcessor {
  private readonly logger = new Logger(InvoiceProcessor.name);

  constructor(private readonly invoiceService: InvoiceService) {}

  @Process('generate-invoice')
  async handleGenerateInvoice(
    job: bull.Job<{ orderId: string; userId: string }>,
  ) {
    const { orderId, userId } = job.data;

    this.logger.log(`Processing invoice generation for order ${orderId}`);

    try {
      const result = await this.invoiceService.generateInvoice(orderId, userId);
      this.logger.log(`Invoice generated: ${orderId} - ${result.url}`);
      return { success: true, ...result };
    } catch (error) {
      this.logger.error(
        `Failed to generate invoice for order ${orderId}:`,
        error,
      );
      throw error;
    }
  }
}
