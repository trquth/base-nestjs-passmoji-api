import { Equals, IsBoolean, IsIn } from 'class-validator';

export const LIFETIMES = ['15m', '1h', '24h'] as const;
export const ATTEMPTS = [3, 5, 10] as const;
export const WINDOWS = [5, 15, 60] as const;
export const BLOCKS = [15, 60, 1440] as const;
export const INACTIVITY = ['15m', '30m', '1h', 'never'] as const;

export class TokenSettingsDto {
  @IsIn(LIFETIMES, { message: 'Token lifetime must be 15m, 1h or 24h.' })
  lifetime: (typeof LIFETIMES)[number];
}

export class AutoBlockDto {
  @IsIn(ATTEMPTS, {
    message: 'Block after must be 3, 5 or 10 failed attempts.',
  })
  attempts: (typeof ATTEMPTS)[number];

  @IsIn(WINDOWS, { message: 'Window must be 5, 15 or 60 minutes.' })
  window: (typeof WINDOWS)[number];

  @IsIn(BLOCKS, { message: 'Block for must be 15, 60 or 1440 minutes.' })
  block: (typeof BLOCKS)[number];

  @IsBoolean({ message: 'escalate must be true or false.' })
  escalate: boolean;
}

export class SessionSettingsDto {
  @IsIn(INACTIVITY, { message: 'Inactivity must be 15m, 30m, 1h or never.' })
  inactivity: (typeof INACTIVITY)[number];
}

export class RotatePasscodeDto {
  @Equals(true, { message: 'Confirm to make a new admin passcode.' })
  confirm: boolean;
}
