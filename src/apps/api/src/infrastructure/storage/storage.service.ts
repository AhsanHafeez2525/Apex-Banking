import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageService {
  async getPresignedUploadUrl(_key: string): Promise<string> {
    // TODO: S3 pre-signed URL
    return '';
  }

  async getPresignedDownloadUrl(_key: string): Promise<string> {
    // TODO: S3 pre-signed URL
    return '';
  }
}
