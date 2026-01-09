import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(10),
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_ORIGIN: z.string().min(1).default("http://localhost:3000"),
});

export const env = EnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.sqlite",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev_change_me_dev_change_me",
  PORT: process.env.PORT ?? "3001",
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",
});

























