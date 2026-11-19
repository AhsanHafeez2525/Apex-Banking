import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  providers: [
    {
      provide: 'REDIS',
      useFactory: () => {
        // TODO: create ioredis instance from config
        return {};
      },
    },
  ],
  exports: ['REDIS'],
})
export class RedisModule {}
