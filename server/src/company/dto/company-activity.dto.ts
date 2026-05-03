import { ApiProperty } from '@nestjs/swagger';

export class CompanyActivityDto {
  @ApiProperty({ example: 5 })
  productsCreated!: number;

  @ApiProperty({ example: 12 })
  productsUpdated!: number;

  @ApiProperty({ example: 1250 })
  views!: number;

  @ApiProperty({ example: 45 })
  orders!: number;

  @ApiProperty({ example: 30 })
  periodDays!: number;
}
