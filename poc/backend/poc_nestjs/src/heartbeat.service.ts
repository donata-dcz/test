import { Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';

@Injectable()
export class HeartbeatService {
  ticks = 0;

  @Interval(5000)
  tick(): void {
    this.ticks += 1;
  }
}
