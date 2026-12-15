import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as http from 'http';
import * as https from 'https';
import * as path from 'path';

export interface Generate3DTaskResult {
  taskId: string;
  status: string;
  progress: number;
  url?: string;
  filename?: string;
  provider?: string;
  error?: string;
}

const TRIPO_API_BASE = 'https://openapi.tripo3d.ai/v3';

function sanitizeSlug(name?: string) {
  return (
    (name || 'generated-shoe')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'generated-shoe'
  );
}

function guessMimeType(ext: string) {
  switch (ext.toLowerCase()) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.avif':
      return 'image/avif';
    default:
      return 'image/png';
  }
}

function extractGlbUrl(data: unknown): string | null {
  const candidates: string[] = [];
  const visit = (val: unknown) => {
    if (!val) return;
    if (typeof val === 'string') {
      if (/^https?:\/\//i.test(val)) candidates.push(val);
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) visit(item);
      return;
    }
    if (typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      if (typeof obj.url === 'string' && /^https?:\/\//i.test(obj.url)) {
        candidates.push(obj.url);
      }
      if (typeof obj.value === 'object' && obj.value) visit(obj.value);
    }
  };
  visit(data);

  // Prefer .glb URLs (textured usually appears last or explicitly ends in .glb)
  const glbUrls = candidates.filter((u) => /\.glb(\?|$)/i.test(u));
  if (glbUrls.length > 0) return glbUrls[glbUrls.length - 1];
  return candidates[0] ?? null;
}

@Injectable()
export class Tripo3dService {
  private readonly logger = new Logger(Tripo3dService.name);
  private readonly completedTasks = new Map<string, { url: string; filename: string }>();
  private readonly freeJobs = new Map<string, Generate3DTaskResult>();

  private getTripoApiKey(): string | null {
    const key = process.env.TRIPO_API_KEY?.trim();
    return key ? key : null;
  }

  private async loadImageBlob(imageUrl: string): Promise<{ blob: Blob; filename: string }> {
    const trimmed = imageUrl.trim();
    if (!trimmed) {
      throw new BadRequestException('Please upload or enter a product image URL first.');
    }

    let localRelPath: string | null = null;
    if (trimmed.startsWith('/uploads/')) {
      localRelPath = trimmed.slice(1);
    } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/uploads\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      localRelPath = parsed.pathname.replace(/^\/+/, '');
    }

    if (localRelPath) {
      const uploadsRoot = path.resolve(process.cwd(), 'uploads');
      const fullPath = path.resolve(process.cwd(), localRelPath);
      if (!fullPath.startsWith(uploadsRoot + path.sep)) {
        throw new BadRequestException('Invalid local image path.');
      }

      let fileBuf: Buffer;
      try {
        fileBuf = await fs.readFile(fullPath);
      } catch {
        throw new BadRequestException(`Image file not found on server: ${trimmed}`);
      }

      const filename = path.basename(fullPath);
      const mime = guessMimeType(path.extname(filename));
      return { blob: new Blob([new Uint8Array(fileBuf)], { type: mime }), filename };
    }

    if (/^https?:\/\//i.test(trimmed)) {
      const res = await fetch(trimmed);
      if (!res.ok) {
        throw new BadRequestException(`Unable to fetch image URL (HTTP ${res.status})`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get('content-type') || 'image/png';
      return { blob: new Blob([new Uint8Array(buf)], { type: contentType }), filename: 'shoe.png' };
    }

    throw new BadRequestException(
      'Image URL must be an uploaded /uploads/... file or a valid http(s):// URL.',
    );
  }

  private downloadToBuffer(
    urlStr: string,
    headers: Record<string, string>,
    redirects = 0,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      if (redirects > 5) {
        reject(new Error('Too many redirects while downloading .glb'));
        return;
      }
      const parsed = new URL(urlStr);
      const client = parsed.protocol === 'http:' ? http : https;
      const req = client.get(
        parsed,
        { headers, family: 4, timeout: 60_000 },
        (res) => {
          const code = res.statusCode ?? 0;
          if (code >= 300 && code < 400 && res.headers.location) {
            const nextUrl = new URL(res.headers.location, parsed).toString();
            res.resume();
            this.downloadToBuffer(nextUrl, headers, redirects + 1).then(resolve, reject);
            return;
          }
          if (code < 200 || code >= 300) {
            res.resume();
            reject(new BadGatewayException(`Failed to download generated .glb (HTTP ${code})`));
            return;
          }
          const chunks: Buffer[] = [];
          res.on('data', (c: Buffer) => chunks.push(c));
          res.on('end', () => resolve(Buffer.concat(chunks)));
          res.on('error', reject);
        },
      );
      req.on('timeout', () => {
        req.destroy(new Error('Download timed out'));
      });
      req.on('error', reject);
    });
  }

  private async saveRemoteGlb(remoteUrl: string, name?: string): Promise<{ url: string; filename: string }> {
    const hfToken = process.env.HF_TOKEN?.trim();
    const headers: Record<string, string> = {};
    if (hfToken && remoteUrl.includes('hf.space')) {
      headers.Authorization = `Bearer ${hfToken}`;
    }

    let fileBuf: Buffer | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        fileBuf = await this.downloadToBuffer(remoteUrl, headers);
        if (fileBuf.length > 0) break;
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    if (!fileBuf || fileBuf.length === 0) {
      throw new BadGatewayException('Downloaded .glb file was empty');
    }

    const modelsDir = path.resolve(process.cwd(), 'uploads', 'models');
    await fs.mkdir(modelsDir, { recursive: true });

    const filename = `${Date.now()}-${sanitizeSlug(name)}.glb`;
    const destPath = path.join(modelsDir, filename);
    await fs.writeFile(destPath, fileBuf);

    return { url: `/uploads/models/${filename}`, filename };
  }

  private async runFreeHfGeneration(taskId: string, imageBlob: Blob, name?: string) {
    const update = (patch: Partial<Generate3DTaskResult>) => {
      const cur = this.freeJobs.get(taskId);
      if (cur) this.freeJobs.set(taskId, { ...cur, ...patch });
    };

    const progressTimer = setInterval(() => {
      const cur = this.freeJobs.get(taskId);
      if (!cur || cur.status === 'success' || cur.status === 'failed') {
        clearInterval(progressTimer);
        return;
      }
      if (cur.progress < 88) {
        update({ progress: Math.min(88, cur.progress + 6) });
      }
    }, 3500);

    try {
      const { Client } = await import('@gradio/client');
      const hfToken = process.env.HF_TOKEN?.trim();
      const connectOpts = hfToken ? { token: hfToken as `hf_${string}` } : undefined;

      const errors: string[] = [];

      // Primary Free Provider: TRELLIS (Full-color PBR textured .glb — matches shoe colors & materials!)
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          update({
            status:
              attempt === 1
                ? 'Connecting to TRELLIS (Full-Color 3D AI)...'
                : 'Retrying TRELLIS connection...',
            progress: attempt === 1 ? 14 : 22,
            provider: 'TRELLIS',
          });
          const client = await Client.connect('trellis-community/TRELLIS', connectOpts);
          update({ status: 'Preprocessing shoe image on TRELLIS...', progress: 28, provider: 'TRELLIS' });
          await client.predict('/start_session', {});
          const pre = await client.predict('/preprocess_image', { image: imageBlob });
          const preImg = Array.isArray(pre.data) && pre.data[0] ? pre.data[0] : imageBlob;

          update({
            status: 'Generating full-color PBR 3D mesh via TRELLIS...',
            progress: 45,
            provider: 'TRELLIS',
          });
          const res = await client.predict('/generate_and_extract_glb', {
            image: preImg,
            multiimages: [],
            seed: Math.floor(Math.random() * 100000),
            ss_guidance_strength: 7.5,
            ss_sampling_steps: 12,
            slat_guidance_strength: 3,
            slat_sampling_steps: 12,
            multiimage_algo: 'stochastic',
            mesh_simplify: 0.95,
            texture_size: 1024,
          });

          const glbUrl = extractGlbUrl(res.data);
          if (glbUrl) {
            update({ status: 'Downloading full-color .glb to studio...', progress: 92 });
            const saved = await this.saveRemoteGlb(glbUrl, name);
            try {
              client.close();
            } catch {
              // ignore
            }
            this.logger.log(`Free TRELLIS full-color 3D saved -> ${saved.url}`);
            update({
              status: 'success',
              progress: 100,
              url: saved.url,
              filename: saved.filename,
              provider: 'TRELLIS',
            });
            return;
          }
          try {
            client.close();
          } catch {
            // ignore
          }
          errors.push('TRELLIS returned no .glb URL');
          break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          this.logger.warn(`TRELLIS attempt ${attempt} failed: ${msg}`);
          if (msg.toLowerCase().includes('quota') || attempt === 2) {
            errors.push(`TRELLIS: ${msg}`);
            break;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }
      }

      // Fallback Free Provider: Tencent Hunyuan3D-2 /shape_generation (untextured geometry fallback if TRELLIS is out of quota)
      try {
        update({
          status: 'TRELLIS busy — generating shape via Hunyuan3D-2...',
          progress: 60,
          provider: 'Hunyuan3D-2',
        });
        const client = await Client.connect('tencent/Hunyuan3D-2', connectOpts);

        const res = await client.predict('/shape_generation', {
          caption: null,
          image: imageBlob,
          steps: 20,
          guidance_scale: 5,
          seed: 1234,
          octree_resolution: 128,
          check_box_rembg: true,
          num_chunks: 8000,
          randomize_seed: true,
        });
        try {
          client.close();
        } catch {
          // ignore
        }

        const glbUrl = extractGlbUrl(res.data);
        if (glbUrl) {
          update({ status: 'Downloading .glb to studio...', progress: 92 });
          const saved = await this.saveRemoteGlb(glbUrl, name);
          this.logger.log(`Free Hunyuan3D-2 fallback 3D saved -> ${saved.url}`);
          update({
            status: 'success',
            progress: 100,
            url: saved.url,
            filename: saved.filename,
            provider: 'Hunyuan3D-2',
          });
          return;
        }
        errors.push('Hunyuan3D-2 returned no .glb URL');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Hunyuan3D-2 fallback failed: ${msg}`);
        errors.push(`Hunyuan3D-2: ${msg}`);
      }

      update({
        status: 'failed',
        error: `Free 3D Spaces are currently busy or rate-limited (${errors.join(' | ')}). Try again in a moment or add a free HF_TOKEN in .env for higher quota.`,
      });
    } finally {
      clearInterval(progressTimer);
    }
  }

  async startImageTo3D(imageUrl: string, name?: string): Promise<Generate3DTaskResult> {
    const { blob, filename } = await this.loadImageBlob(imageUrl);
    const tripoKey = this.getTripoApiKey();

    // Default: 100% FREE Hugging Face Spaces (TRELLIS + Hunyuan3D-2 fallback, zero API key needed)
    if (!tripoKey) {
      const taskId = `free-${crypto.randomUUID()}`;
      const initial: Generate3DTaskResult = {
        taskId,
        status: 'queued',
        progress: 8,
        provider: 'TRELLIS (Free)',
      };
      this.freeJobs.set(taskId, initial);
      void this.runFreeHfGeneration(taskId, blob, name);
      return initial;
    }

    // Optional paid Tripo3D v3 path if TRIPO_API_KEY is configured
    const formData = new FormData();
    formData.append('file', blob, filename);

    const uploadRes = await fetch(`${TRIPO_API_BASE}/files`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tripoKey}` },
      body: formData,
    });
    const uploadJson = (await uploadRes.json().catch(() => ({}))) as {
      message?: string;
      data?: { file_token?: string; image_token?: string };
    };
    const token = uploadJson.data?.file_token || uploadJson.data?.image_token;
    if (!uploadRes.ok || !token) {
      throw new BadGatewayException(
        uploadJson.message || `Tripo3D file upload failed (HTTP ${uploadRes.status})`,
      );
    }

    const model = process.env.TRIPO_MODEL_VERSION?.trim() || 'v3.1-20260211';
    const genRes = await fetch(`${TRIPO_API_BASE}/generation/image-to-model`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tripoKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: token, model, texture: true, pbr: true }),
    });
    const genJson = (await genRes.json().catch(() => ({}))) as {
      message?: string;
      data?: { task_id?: string };
    };
    const taskId = genJson.data?.task_id;
    if (!genRes.ok || !taskId) {
      throw new BadGatewayException(
        genJson.message || `Tripo3D generation failed to start (HTTP ${genRes.status})`,
      );
    }

    return { taskId, status: 'queued', progress: 5, provider: 'Tripo3D' };
  }

  async pollImageTo3D(taskId: string, name?: string): Promise<Generate3DTaskResult> {
    if (taskId.startsWith('free-')) {
      const job = this.freeJobs.get(taskId);
      if (!job) {
        return { taskId, status: 'failed', progress: 0, error: '3D generation job expired' };
      }
      return job;
    }

    const cached = this.completedTasks.get(taskId);
    if (cached) {
      return {
        taskId,
        status: 'success',
        progress: 100,
        url: cached.url,
        filename: cached.filename,
        provider: 'Tripo3D',
      };
    }

    const tripoKey = this.getTripoApiKey();
    if (!tripoKey) {
      throw new BadRequestException('TRIPO_API_KEY is not configured');
    }

    const pollRes = await fetch(`${TRIPO_API_BASE}/tasks/${encodeURIComponent(taskId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tripoKey}` },
    });
    const pollJson = (await pollRes.json().catch(() => ({}))) as {
      message?: string;
      data?: {
        status?: string;
        progress?: number;
        output?: { model_url?: string; pbr_model?: string; model?: string; base_model?: string };
      };
    };
    if (!pollRes.ok || !pollJson.data) {
      throw new BadGatewayException(
        pollJson.message || `Failed to check Tripo3D task status (HTTP ${pollRes.status})`,
      );
    }

    const status = (pollJson.data.status || 'running').toLowerCase();
    const progress = typeof pollJson.data.progress === 'number' ? pollJson.data.progress : 20;

    if (['failed', 'cancelled', 'banned', 'expired'].includes(status)) {
      return {
        taskId,
        status: 'failed',
        progress,
        error: pollJson.message || `Tripo3D task ended with status: ${status}`,
      };
    }

    if (status === 'success') {
      const out = pollJson.data.output;
      const remoteUrl = out?.model_url || out?.pbr_model || out?.model || out?.base_model;
      if (!remoteUrl) {
        throw new BadGatewayException('Tripo3D succeeded but returned no GLB download URL.');
      }
      const saved = await this.saveRemoteGlb(remoteUrl, name);
      this.completedTasks.set(taskId, saved);
      return {
        taskId,
        status: 'success',
        progress: 100,
        url: saved.url,
        filename: saved.filename,
        provider: 'Tripo3D',
      };
    }

    return { taskId, status, progress, provider: 'Tripo3D' };
  }
}
