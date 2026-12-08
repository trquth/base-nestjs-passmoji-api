import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export const PLATFORMS = ['macOS app', 'Web', 'iOS', 'Android'] as const;
export const SCOPES = ['profile', 'email'] as const;

// https:// or the app's own scheme (dicto://...). Plain http:// is refused.
const SAFE_URI = /^(?!http:\/\/)[a-z][a-z0-9+.-]*:\/\/\S+$/i;
export const UNSAFE_URI =
  "Use an https:// address or the app's own scheme. Plain http:// is not safe.";

export class CreateAppDto {
  @IsString({ message: 'Enter the app name.' })
  @IsNotEmpty({ message: 'Enter the app name.' })
  @MaxLength(60)
  name: string;

  @IsOptional()
  @IsIn(PLATFORMS, { message: 'Pick macOS app, Web, iOS or Android.' })
  platform?: (typeof PLATFORMS)[number];

  @IsString({ message: UNSAFE_URI })
  @Matches(SAFE_URI, { message: UNSAFE_URI })
  redirectUri: string;

  @IsArray({ message: 'Pick at least one thing the app can read.' })
  @ArrayMinSize(1, { message: 'Pick at least one thing the app can read.' })
  @IsIn(SCOPES, { each: true, message: 'Scopes can be profile or email.' })
  scopes: (typeof SCOPES)[number][];
}

export class UpdateAppDto {
  @IsBoolean({ message: 'enabled must be true or false.' })
  enabled: boolean;
}
