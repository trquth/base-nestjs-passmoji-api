import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CHANNELS = ['email', 'inapp'] as const;

export class CreateUserDto {
  @IsString({ message: 'Enter a name.' })
  @IsNotEmpty({ message: 'Enter a name.' })
  name: string;

  @IsString({ message: 'Enter a valid email address.' })
  @Matches(EMAIL, { message: 'Enter a valid email address.' })
  email: string;

  @IsArray({ message: 'Pick at least one app.' })
  @ArrayMinSize(1, { message: 'Pick at least one app.' })
  @IsString({ each: true, message: 'Pick at least one app.' })
  appIds: string[];

  @IsOptional()
  @IsBoolean({ message: 'sendToken must be true or false.' })
  sendToken?: boolean;

  @IsOptional()
  @IsIn(CHANNELS, { message: 'Channel must be email or inapp.' })
  channel?: (typeof CHANNELS)[number];
}

export class ListUsersQuery {
  @IsOptional() @IsString() q?: string;

  @IsOptional()
  @IsIn(['all', 'active', 'revoked', 'none'], {
    message: 'Filter must be all, active, revoked or none.',
  })
  filter?: 'all' | 'active' | 'revoked' | 'none';
}

export class GenerateTokenDto {
  @IsOptional()
  @IsIn(['15m', '1h', '24h'], { message: 'expiresIn must be 15m, 1h or 24h.' })
  expiresIn?: '15m' | '1h' | '24h';
}

export class SendTokenDto {
  @IsIn(CHANNELS, { message: 'Channel must be email or inapp.' })
  channel: (typeof CHANNELS)[number];
}
