import { IsEmail, IsIn, IsNotEmpty, MinLength } from "class-validator";

export class CreateUserDto {
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;

  @IsIn(['admin', 'user'])
  role: 'admin' | 'user';
}


export class LoginDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  password: string;
}
