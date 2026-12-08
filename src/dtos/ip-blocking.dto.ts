import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListIpsQuery {
  @IsOptional()
  @IsIn(['all', 'blocked', 'watch', 'trusted'], {
    message: 'Filter must be all, blocked, watch or trusted.',
  })
  filter?: 'all' | 'blocked' | 'watch' | 'trusted';
}

export class TrustIpDto {
  @IsString({ message: 'Enter a valid IPv4 or IPv6 address.' })
  ip: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
