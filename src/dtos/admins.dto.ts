import { IsIn, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { EMAIL } from './users.dto.js';

export const ROLES = ['owner', 'admin'] as const;

export class AddAdminDto {
  @IsString({ message: 'Enter a name.' })
  @IsNotEmpty({ message: 'Enter a name.' })
  @MaxLength(100)
  name: string;

  @IsString({ message: 'Enter a valid email address.' })
  @Matches(EMAIL, { message: 'Enter a valid email address.' })
  email: string;

  @IsIn(ROLES, { message: 'Role must be owner or admin.' })
  role: (typeof ROLES)[number];

  /** The calling owner's own passcode: only the owner can change who has admin access. */
  @IsString({ message: 'Enter your passcode.' })
  @IsNotEmpty({ message: 'Enter your passcode.' })
  ownerPasscode: string;
}

export class RemoveAdminDto {
  @IsString({ message: 'Enter your passcode.' })
  @IsNotEmpty({ message: 'Enter your passcode.' })
  ownerPasscode: string;
}
