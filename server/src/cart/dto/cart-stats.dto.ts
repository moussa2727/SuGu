import { ApiProperty } from '@nestjs/swagger';

export class CartStatsDto {
  @ApiProperty({
    description: 'Nombre total de paniers actifs',
    example: 1250,
  })
  totalCarts!: number;

  @ApiProperty({
    description: "Nombre total d'articles dans tous les paniers",
    example: 4580,
  })
  totalItems!: number;

  @ApiProperty({
    description: 'Valeur totale de tous les paniers',
    example: 125750.5,
  })
  totalValue!: number;

  @ApiProperty({
    description: 'Valeur moyenne par panier',
    example: 100.6,
  })
  averageCartValue!: number;

  @ApiProperty({
    description: "Nombre moyen d'articles par panier",
    example: 3.66,
  })
  averageItemsPerCart!: number;

  @ApiProperty({
    description: "Nombre de paniers convertis en commandes aujourd'hui",
    example: 45,
  })
  cartsConvertedToday!: number;

  @ApiProperty({
    description: 'Taux de conversion panier -> commande',
    example: 3.6,
  })
  conversionRate!: number;

  @ApiProperty({
    description: 'Top 5 des produits les plus ajoutés aux paniers',
    type: [Object],
    example: [
      { productId: 'prod-1', productName: 'iPhone 15', count: 156 },
      { productId: 'prod-2', productName: 'MacBook Pro', count: 89 },
      { productId: 'prod-3', productName: 'AirPods', count: 78 },
      { productId: 'prod-4', productName: 'iPad Pro', count: 67 },
      { productId: 'prod-5', productName: 'Apple Watch', count: 45 },
    ],
  })
  topProducts!: Array<{
    productId: string;
    productName: string;
    count: number;
  }>;

  @ApiProperty({
    description: "Répartition des paniers par nombre d'articles",
    type: [Object],
    example: [
      { itemsRange: '1-2', count: 450, percentage: 36.0 },
      { itemsRange: '3-5', count: 520, percentage: 41.6 },
      { itemsRange: '6-10', count: 230, percentage: 18.4 },
      { itemsRange: '10+', count: 50, percentage: 4.0 },
    ],
  })
  itemsDistribution!: Array<{
    itemsRange: string;
    count: number;
    percentage: number;
  }>;
}
