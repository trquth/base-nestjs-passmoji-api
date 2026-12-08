import { IsString, Matches } from 'class-validator';
import { EMAIL } from './users.dto.js';

export class AdminSigninDto {
  @IsString({ message: 'Enter a full email address, like name@example.com.' })
  @Matches(EMAIL, { message: 'Enter a full email address, like name@example.com.' })
  email: string;

  @IsString({ message: 'Enter your admin passcode.' })
  passcode: string;
}
