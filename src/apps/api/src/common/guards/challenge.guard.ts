import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class ChallengeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const challengeToken = request.headers['x-challenge-token'];
    if (!challengeToken) return false;
    // TODO: verify step-up challenge
    return true;
  }
}
