import { Injectable } from '@nestjs/common';

@Injectable()
export class KmsService {
  async encrypt(_plaintext: Buffer): Promise<Buffer> {
    // TODO: KMS envelope encryption
    return Buffer.from('');
  }

  async decrypt(_ciphertext: Buffer): Promise<Buffer> {
    // TODO: KMS envelope decryption
    return Buffer.from('');
  }
}
