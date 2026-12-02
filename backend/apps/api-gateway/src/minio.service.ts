import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as Minio from 'minio';

const REQUIRED_BUCKETS = [
  'ecole-courses',
  'ecole-assignments',
  'ecole-documents',
  'ecole-avatars',
];

@Injectable()
export class MinioStorageService implements OnModuleInit {
  private readonly logger = new Logger(MinioStorageService.name);
  private client: Minio.Client;

  constructor() {
    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: Number(process.env.MINIO_PORT || 9000),
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin2027',
    });
  }

  async onModuleInit() {
    try {
      for (const bucket of REQUIRED_BUCKETS) {
        const exists = await this.client.bucketExists(bucket);
        if (!exists) {
          await this.client.makeBucket(bucket, 'us-east-1');
          this.logger.log(`Bucket MinIO créé : ${bucket}`);
        }
      }
    } catch (err: any) {
      this.logger.warn(`Initialisation MinIO différée (${err?.message})`);
    }
  }

  async checkHealth(): Promise<{ connected: boolean; buckets: string[] }> {
    try {
      const buckets = await this.client.listBuckets();
      return {
        connected: true,
        buckets: buckets.map((b) => b.name),
      };
    } catch (err: any) {
      this.logger.warn(`MinIO indisponible: ${err?.message}`);
      return { connected: false, buckets: [] };
    }
  }
}
