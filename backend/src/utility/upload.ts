import { applyDecorators, BadRequestException, CallHandler, ExecutionContext, Injectable, NestInterceptor, NotFoundException, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { del, get, put } from '@vercel/blob';
import { randomBytes } from 'crypto';
import { createReadStream, unlink } from 'fs';
import { diskStorage } from 'multer';
import { tmpdir } from 'os';
import { extname, join } from 'path';
import { from, throwError } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';
import { Readable } from 'stream';

const IMAGES = ['.jpg', '.jpeg', '.jfif', '.png', '.webp'];
const DOCUMENTS = [...IMAGES, '.pdf', '.doc', '.docx'];
const MAX_BYTES = 10 * 1024 * 1024;

// Vercel wipes its disk between runs, so there files go to a connected Blob store. Everywhere else they stay in ./files.
const inBlob = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const diskRoot = () => (inBlob() ? join(tmpdir(), 'swan-files') : './files');

/** Keeps the uploaded file, and removes it again if the request is then rejected (say, an archived student). */
@Injectable()
class StoreFile implements NestInterceptor {
  constructor(private folder: string) {}
  intercept(context: ExecutionContext, next: CallHandler) {
    const { file } = context.switchToHttp().getRequest();
    if (!file) throw new BadRequestException('Choose a file to upload');
    const discard = () => unlink(file.path, () => undefined);
    if (!inBlob()) {
      return next.handle().pipe(
        catchError((error) => {
          discard();
          return throwError(() => error);
        }),
      );
    }
    const key = `${this.folder}/${file.filename}`;
    return from(put(key, createReadStream(file.path), { access: 'private' })).pipe(
      switchMap(() =>
        next.handle().pipe(
          catchError(async (error) => {
            await del(key).catch(() => undefined);
            throw error;
          }),
        ),
      ),
      finalize(discard),
    );
  }
}

export function Upload(folder: string, kind: 'image' | 'document') {
  const allowed = kind === 'image' ? IMAGES : DOCUMENTS;
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    UseInterceptors(
      FileInterceptor('file', {
        limits: { fileSize: MAX_BYTES },
        storage: diskStorage({
          destination: join(diskRoot(), folder),
          filename: (_req, file, done) => done(null, randomBytes(20).toString('hex') + extname(file.originalname).toLowerCase()),
        }),
        // The extension decides the served content type, and nosniff holds browsers to it.
        fileFilter: (_req, file, done) =>
          allowed.includes(extname(file.originalname).toLowerCase())
            ? done(null, true)
            : done(new BadRequestException(kind === 'image' ? 'Use a JPG, PNG or WebP image' : 'Use a JPG, PNG, WebP, PDF or Word file'), false),
      }),
      new StoreFile(folder),
    ),
  );
}

export async function sendStored(res: any, folder: string, name: string): Promise<void> {
  const cache = 'private, max-age=3600';
  if (inBlob()) {
    const found = /^[\w-]+\.\w+$/.test(name) && (await get(`${folder}/${name}`, { access: 'private' }));
    if (!found || found.statusCode !== 200) throw new NotFoundException('File not found');
    res.type(extname(name)).set('Cache-Control', cache);
    Readable.fromWeb(found.stream as any).on('error', () => res.destroy()).pipe(res);
    return;
  }
  return new Promise((resolve, reject) =>
    res.sendFile(name, { root: `./files/${folder}`, headers: { 'Cache-Control': cache } }, (error) =>
      error && !res.headersSent ? reject(new NotFoundException('File not found')) : resolve(),
    ),
  );
}
