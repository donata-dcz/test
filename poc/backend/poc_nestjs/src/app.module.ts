import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HeartbeatService } from './heartbeat.service';
import { PingController } from './ping.controller';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [PingController],
  providers: [HeartbeatService],
})
export class AppModule {}
