import { IsString, MinLength, IsNotEmpty, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'oldPassword123',
    description: 'Ancien mot de passe',
  })
  @IsString()
  @IsNotEmpty({ message: "L'ancien mot de passe est requis" })
  old_password!: string;

  @ApiProperty({
    example: 'NewPassword123!',
    description: 'Nouveau mot de passe',
  })
  @IsString()
  @MinLength(8)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Le mot de passe doit contenir majuscule, minuscule, chiffre et caractère spécial',
    },
  )
  @IsNotEmpty({ message: 'Le nouveau mot de passe est requis' })
  new_password!: string;
}
