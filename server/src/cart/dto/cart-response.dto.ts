import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  productName!: string;

  @ApiProperty({ nullable: true })
  productImage!: string | null;

  @ApiProperty()
  quantity!: number;

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  subtotal!: number;

  @ApiProperty()
  currentPrice!: number;

  @ApiProperty()
  priceChanged!: boolean;

  @ApiProperty()
  isUnavailable!: boolean;

  @ApiProperty()
  stockChanged!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class CartResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId?: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items!: CartItemResponseDto[];

  @ApiProperty()
  totalItems!: number;

  @ApiProperty()
  totalAmount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class CartConflictDto {
  @ApiProperty()
  productId!: string;

  @ApiProperty()
  productName!: string;

  @ApiProperty()
  localQuantity!: number;

  @ApiProperty()
  serverQuantity!: number;

  @ApiProperty()
  resolvedQuantity!: number;
}

export class CartItemValidationDto {
  @ApiProperty()
  valid!: boolean;

  @ApiProperty({ type: CartItemResponseDto })
  item!: CartItemResponseDto;

  @ApiProperty({ type: [String], required: false })
  errors?: string[];

  @ApiProperty({ type: [String], required: false })
  warnings?: string[];
}

export class CartValidationResultDto {
  @ApiProperty()
  valid!: boolean;

  @ApiProperty({ type: [CartItemValidationDto] })
  items!: CartItemValidationDto[];

  @ApiProperty({ type: [String] })
  totalErrors!: string[];

  @ApiProperty({ type: [String] })
  totalWarnings!: string[];

  @ApiProperty()
  canCheckout!: boolean;
}

export class CartSyncResultDto {
  @ApiProperty()
  success!: boolean;

  @ApiProperty()
  syncedItems!: number;

  @ApiProperty({ type: [CartItemResponseDto] })
  updatedItems!: CartItemResponseDto[];

  @ApiProperty({ type: [String] })
  removedItems!: string[];

  @ApiProperty({ type: [CartConflictDto] })
  conflicts!: CartConflictDto[];
}

export class CartListResponseDto {
  @ApiProperty({ type: [CartResponseDto] })
  data!: CartResponseDto[];

  @ApiProperty()
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class CartImportResultDto {
  @ApiProperty()
  success!: boolean;

  @ApiProperty()
  importedItems!: number;

  @ApiProperty()
  skippedItems!: number;

  @ApiProperty({ type: [String] })
  errors!: string[];

  @ApiProperty({ required: false })
  cart?: CartResponseDto;
}
