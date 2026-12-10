import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';

export class PingResponse {
  @ApiProperty({ example: 'ok' })
  status!: string;
}

@ApiTags('health')
@Controller()
export class PingController {
  @Get('ping')
  @ApiOkResponse({ type: PingResponse })
  ping(): PingResponse {
    return { status: 'ok' };
  }
}
