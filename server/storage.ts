import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const UPLOADS_BUCKET = 'uploads';

let s3Client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true, // required: Neon Object Storage uses path-style addressing
    });
  }
  return s3Client;
}

export async function uploadObject(
  key: string,
  body: Buffer | Uint8Array | string,
  contentType = 'application/octet-stream',
) {
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
  return { bucket: UPLOADS_BUCKET, key };
}

export async function getPresignedDownloadUrl(key: string, expiresIn = 3600) {
  const s3 = getS3Client();
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    }),
    { expiresIn },
  );
}

export async function listBucketObjects(prefix = '') {
  const s3 = getS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: UPLOADS_BUCKET,
      Prefix: prefix,
    }),
  );
  return res.Contents ?? [];
}

export async function deleteBucketObject(key: string) {
  const s3 = getS3Client();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    }),
  );
}
