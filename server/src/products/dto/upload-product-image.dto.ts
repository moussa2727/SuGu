import { ApiProperty } from '@nestjs/swagger';

export class UploadProductImageDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Fichier image',
  })
  image!: any;
}

export class UploadProductImageResponseDto {
  @ApiProperty({ example: 'prod-img-uuid' })
  id!: string;

  @ApiProperty({ example: 'cloudinary_public_id' })
  publicId!: string;

  @ApiProperty({ example: 'https://res.cloudinary.com/...' })
  url!: string;

  @ApiProperty({ example: 'Photo principale', nullable: true })
  altText!: string | null;

  @ApiProperty({ example: true })
  isPrimary!: boolean;

  @ApiProperty({ example: 1 })
  sortOrder!: number;

  @ApiProperty({ example: 'prod-uuid' })
  productId!: string;
}

export class SetPrimaryImageDto {
  @ApiProperty({
    example: 'img-uuid',
    description: "ID de l'image à définir comme principale",
  })
  imageId!: string;
}

export class UpdateImageAltTextDto {
  @ApiProperty({ example: 'Photo avant du produit' })
  altText!: string;
}

export class ReorderImagesDto {
  @ApiProperty({
    example: ['img-1', 'img-2', 'img-3'],
    description: "Ordre des IDs d'images",
  })
  imageIds!: string[];
}

export class DeleteImageResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'img-uuid' })
  deletedId!: string;
}

export class ProductImagesListDto {
  @ApiProperty({ example: 'prod-uuid' })
  productId!: string;

  @ApiProperty({ type: [UploadProductImageResponseDto] })
  images!: UploadProductImageResponseDto[];

  @ApiProperty({ example: 5 })
  total!: number;
}
