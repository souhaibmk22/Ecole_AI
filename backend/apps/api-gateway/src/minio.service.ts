import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import * as Minio from 'minio';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

export const ALLOWED_BUCKETS = [
  'ecole-courses',
  'ecole-assignments',
  'ecole-documents',
  'ecole-avatars',
] as const;

export type AllowedBucket = (typeof ALLOWED_BUCKETS)[number];

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
};

@Injectable()
export class MinioStorageService implements OnModuleInit {
  private readonly logger = new Logger(MinioStorageService.name);
  private client: Minio.Client;
  private readonly fallbackDir = '/tmp/ecole_ai_minio_fallback';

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
      for (const bucket of ALLOWED_BUCKETS) {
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

  private sanitizeBucket(bucket?: string): AllowedBucket {
    const b = (bucket || 'ecole-courses') as AllowedBucket;
    if (!ALLOWED_BUCKETS.includes(b)) {
      throw new BadRequestException(`Bucket non autorisé : ${bucket}`);
    }
    return b;
  }

  private sanitizeFileName(originalName: string): string {
    return (originalName || 'document.pdf')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(-100);
  }

  private inferMime(fileName: string, fallback?: string): string {
    if (fallback && fallback !== 'application/octet-stream') return fallback;
    const ext = path.extname(fileName).toLowerCase();
    return MIME_MAP[ext] || 'application/octet-stream';
  }

  async uploadBuffer(params: {
    bucket?: string;
    originalName: string;
    buffer: Buffer;
    mimeType?: string;
  }): Promise<{
    bucket: AllowedBucket;
    objectKey: string;
    fileKey: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    url: string;
  }> {
    const bucket = this.sanitizeBucket(params.bucket);
    const cleanName = this.sanitizeFileName(params.originalName);
    const objectKey = `${Date.now()}-${randomUUID().slice(0, 8)}-${cleanName}`;
    const fileKey = `${bucket}/${objectKey}`;
    const mimeType = this.inferMime(cleanName, params.mimeType);

    try {
      const exists = await this.client.bucketExists(bucket);
      if (!exists) {
        await this.client.makeBucket(bucket, 'us-east-1');
      }
      await this.client.putObject(bucket, objectKey, params.buffer, params.buffer.length, {
        'Content-Type': mimeType,
      });
    } catch (err: any) {
      this.logger.warn(`MinIO putObject fallback local (${err?.message})`);
      const dir = path.join(this.fallbackDir, bucket);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, objectKey), params.buffer);
    }

    return {
      bucket,
      objectKey,
      fileKey,
      fileName: params.originalName || cleanName,
      fileSize: params.buffer.length,
      mimeType,
      url: `/storage/file/${bucket}/${encodeURIComponent(objectKey)}`,
    };
  }

  async getObjectStream(bucketParam: string, objectKey: string): Promise<{
    stream: NodeJS.ReadableStream;
    mimeType: string;
    fileName: string;
  }> {
    const bucket = this.sanitizeBucket(bucketParam);
    const safeKey = path.basename(objectKey);
    const mimeType = this.inferMime(safeKey);

    try {
      const stat = await this.client.statObject(bucket, safeKey);
      const stream = await this.client.getObject(bucket, safeKey);
      return {
        stream,
        mimeType: stat?.metaData?.['content-type'] || mimeType,
        fileName: safeKey,
      };
    } catch {
      const localPath = path.join(this.fallbackDir, bucket, safeKey);
      if (fs.existsSync(localPath)) {
        return {
          stream: fs.createReadStream(localPath),
          mimeType,
          fileName: safeKey,
        };
      }
      throw new NotFoundException('Fichier introuvable dans le stockage objet');
    }
  }
}
