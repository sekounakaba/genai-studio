// ─── Background Worker ───────────────────────────────────────────────────
// Processes AI generation jobs from the Redis/BullMQ queue.
// Handles video generation, batch exports, and async tasks.
// © 2024 Sekouna KABA - DataSphere Innovation

import { Worker, Job } from "bullmq";
import IORedis from "ioredis";

// ─── Redis Connection ───────────────────────────────────────────────────

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

// ─── Queue Names ────────────────────────────────────────────────────────

const QUEUES = {
  VIDEO_GENERATION: "video-generation",
  BATCH_EXPORT: "batch-export",
  EMAIL_NOTIFICATION: "email-notification",
  USAGE_REPORT: "usage-report",
} as const;

// ─── Video Generation Worker ────────────────────────────────────────────

async function processVideoGeneration(job: Job) {
  const { generationId, prompt, parameters } = job.data;

  console.log(`[Worker] Processing video generation: ${generationId}`);
  job.updateProgress(10);

  // TODO: Integrate with actual video generation API
  // Steps:
  // 1. Validate prompt and parameters
  // 2. Call video generation API (e.g., RunwayML, Pika, Stability AI Video)
  // 3. Poll for completion (video generation can take minutes)
  // 4. Download result video
  // 5. Upload to S3 storage
  // 6. Update generation record in database
  // 7. Send notification to user

  // Simulated processing
  const steps = [
    { progress: 20, message: "Analyzing prompt..." },
    { progress: 40, message: "Generating keyframes..." },
    { progress: 60, message: "Rendering video frames..." },
    { progress: 80, message: "Encoding video..." },
    { progress: 90, message: "Uploading to storage..." },
    { progress: 100, message: "Complete!" },
  ];

  for (const step of steps) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    job.updateProgress(step.progress);
    job.log(`[Video] ${step.message} (${step.progress}%)`);
  }

  return {
    generationId,
    status: "completed",
    outputUrl: `s3://genai-studio/videos/${generationId}.mp4`,
  };
}

// ─── Batch Export Worker ────────────────────────────────────────────────

async function processBatchExport(job: Job) {
  const { userId, generationIds, format } = job.data;

  console.log(`[Worker] Processing batch export: ${generationIds.length} generations in ${format}`);
  job.updateProgress(5);

  // TODO: Implement batch export logic
  // 1. Fetch all generations from database
  // 2. Download output files from S3
  // 3. Convert to requested format (PNG, PDF, MP3, MP4, etc.)
  // 4. Create ZIP archive
  // 5. Upload ZIP to S3
  // 6. Update database with export record
  // 7. Send email with download link

  const totalGenerations = generationIds.length;

  for (let i = 0; i < totalGenerations; i++) {
    const progress = 5 + Math.round((i / totalGenerations) * 90);
    job.updateProgress(progress);
    job.log(`[Export] Processing generation ${i + 1}/${totalGenerations}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  job.updateProgress(95);
  job.log("[Export] Creating archive...");

  await new Promise((resolve) => setTimeout(resolve, 2000));

  job.updateProgress(100);
  job.log("[Export] Complete!");

  return {
    exportId: `export_${Date.now()}`,
    downloadUrl: `s3://genai-studio/exports/batch_${Date.now()}.zip`,
    format,
    count: totalGenerations,
  };
}

// ─── Email Notification Worker ──────────────────────────────────────────

async function processEmailNotification(job: Job) {
  const { to, subject, template, data } = job.data;

  console.log(`[Worker] Sending email to ${to}: ${subject}`);

  // TODO: Implement email sending
  // 1. Render email template with data
  // 2. Send via SMTP (Nodemailer) or email API (SendGrid, Resend)
  // 3. Log delivery status

  await new Promise((resolve) => setTimeout(resolve, 1000));

  return { success: true, to, subject };
}

// ─── Usage Report Worker ────────────────────────────────────────────────

async function processUsageReport(job: Job) {
  const { userId, periodStart, periodEnd } = job.data;

  console.log(`[Worker] Generating usage report for user ${userId}`);

  // TODO: Implement usage report generation
  // 1. Query usage records from database
  // 2. Aggregate by type, model, provider
  // 3. Calculate costs
  // 4. Generate PDF report
  // 5. Send via email

  await new Promise((resolve) => setTimeout(resolve, 2000));

  return { success: true, userId, periodStart, periodEnd };
}

// ─── Worker Setup ───────────────────────────────────────────────────────

console.log("[Worker] Starting GenAI Studio workers...");

const workers: Worker[] = [];

// Video generation worker (1 concurrent)
const videoWorker = new Worker(QUEUES.VIDEO_GENERATION, processVideoGeneration, {
  connection,
  concurrency: 1,
  limiter: { max: 5, duration: 60000 }, // Max 5 video generations per minute
});
workers.push(videoWorker);

// Batch export worker (3 concurrent)
const exportWorker = new Worker(QUEUES.BATCH_EXPORT, processBatchExport, {
  connection,
  concurrency: 3,
});
workers.push(exportWorker);

// Email notification worker (10 concurrent)
const emailWorker = new Worker(QUEUES.EMAIL_NOTIFICATION, processEmailNotification, {
  connection,
  concurrency: 10,
});
workers.push(emailWorker);

// Usage report worker (2 concurrent)
const reportWorker = new Worker(QUEUES.USAGE_REPORT, processUsageReport, {
  connection,
  concurrency: 2,
});
workers.push(reportWorker);

// ─── Event Handlers ─────────────────────────────────────────────────────

workers.forEach((worker) => {
  worker.on("completed", (job) => {
    console.log(`[Worker] Job ${job.id} completed in ${job.finishedOn! - job.processedOn!}ms`);
  });

  worker.on("failed", (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed:`, err.message);
    // TODO: Update generation status to FAILED in database
  });

  worker.on("stalled", (jobId) => {
    console.warn(`[Worker] Job ${jobId} stalled, will be retried`);
  });
});

// ─── Graceful Shutdown ──────────────────────────────────────────────────

async function gracefulShutdown(signal: string) {
  console.log(`\n[Worker] ${signal} received, shutting down gracefully...`);

  for (const worker of workers) {
    await worker.close();
  }

  await connection.quit();
  console.log("[Worker] All workers closed. Goodbye!");
  process.exit(0);
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

process.on("uncaughtException", (err) => {
  console.error("[Worker] Uncaught exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("[Worker] Unhandled rejection at:", promise, "reason:", reason);
});

console.log("[Worker] All workers started. Waiting for jobs...");
