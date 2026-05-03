import {
  IsEmail,
  IsString,
  MinLength,
  IsNotEmpty,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Jean', description: 'Prénom' })
  @IsString()
  @MinLength(2)
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: 'Dupont', description: 'Nom' })
  @IsString()
  @MinLength(2)
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({ example: 'jean.dupont@example.com', description: 'Email' })
  @IsEmail({}, { message: 'Email invalide' })
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'Password123!', description: 'Mot de passe' })
  @IsString()
  @MinLength(8)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Le mot de passe doit contenir majuscule, minuscule, chiffre et caractère spécial',
    },
  )
  @IsNotEmpty()
  password!: string;

  @ApiProperty({ example: '+33612345678', description: 'Téléphone' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[\d\s.\-()]{7,20}$/, {
    message: 'Format de téléphone invalide',
  })
  phone!: string;
}
