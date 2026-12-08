import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { EMAIL } from './users.dto.js';

export class SigninDto {
  @IsString({ message: 'Enter the client ID.' })
  @IsNotEmpty({ message: 'Enter the client ID.' })
  clientId: string;

  @IsString({ message: 'Enter a full email address, like name@example.com.' })
  @Matches(EMAIL, { message: 'Enter a full email address, like name@example.com.' })
  email: string;

  @IsString({ message: 'Enter your passcode.' })
  @IsNotEmpty({ message: 'Enter your passcode.' })
  passcode: string;
}
