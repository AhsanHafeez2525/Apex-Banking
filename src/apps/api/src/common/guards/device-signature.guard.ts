import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class DeviceSignatureGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const signature = request.headers['x-device-signature'];
    if (!signature) return false;
    // TODO: verify device signature
    return true;
  }
}
