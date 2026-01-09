import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import sensible from "@fastify/sensible";
import bcrypt from "bcryptjs";
import { z } from "zod";

console.log("🔍 Environment variables:");
console.log("FRONTEND_ORIGIN:", process.env.FRONTEND_ORIGIN);
console.log("PORT:", process.env.PORT);

import { prisma } from "./db.js";
import { env } from "./env.js";
import { haversineMeters } from "./geo.js";
import { authPlugin } from "./auth.js";

const app = Fastify({ logger: true });

await app.register(sensible);
await app.register(cors, {
  origin: (origin, cb) => {
    // Разрешаем несколько origins для разработки
    const allowedOrigins = [
      env.FRONTEND_ORIGIN,
      'http://localhost:3000',
      'https://localhost:3000',
      'http://192.168.60.238:3000',
      'https://192.168.60.238:3000',
    ];
    
    // Если origin не указан (например, запрос из мобильного приложения или same-origin), разрешаем
    if (!origin || allowedOrigins.includes(origin)) {
      cb(null, true);
    } else {
      console.warn('CORS blocked origin:', origin);
      cb(new Error('Not allowed by CORS'), false);
    }
  },
  credentials: true,
});
console.log("✅ CORS configured for origins:", env.FRONTEND_ORIGIN, "and localhost variants");
await app.register(jwt, { secret: env.JWT_SECRET });
await app.register(authPlugin);

app.get("/health", async () => ({ ok: true }));

app.post("/auth/login", async (req, reply) => {
  console.log("🔐 Login attempt - body:", req.body);
  
  const Body = z
    .object({
      email: z.string().email(),
      password: z.string().min(1),
    })
    .parse(req.body);

  console.log("📧 Looking for user:", Body.email);
  const user = await prisma.user.findUnique({ where: { email: Body.email } });
  
  if (!user) {
    console.log("❌ User not found");
    return reply.unauthorized("Invalid credentials");
  }

  console.log("✅ User found, checking password...");
  console.log("🔑 Input password:", Body.password);
  console.log("🔒 Stored hash:", user.passwordHash.substring(0, 20) + "...");
  
  const ok = await bcrypt.compare(Body.password, user.passwordHash);
  console.log("🔍 Password match:", ok);
  
  if (!ok) {
    console.log("❌ Password mismatch");
    return reply.unauthorized("Invalid credentials");
  }

  console.log("👤 User found - ID:", user.id, "Role:", user.role);
  const token = await reply.jwtSign({ sub: user.id, role: user.role });
  console.log("🔑 Generated token payload:", { role: user.role, sub: user.id });
  console.log("✅ Login successful, token generated");
  return { token };
});

app.post("/auth/register-org", async (req, reply) => {
  console.log("🔐 Register organization attempt - body:", req.body);

  const Body = z
    .object({
      email: z.string().email(),
      password: z.string().min(6),
      orgName: z.string().min(1),
      orgDescription: z.string().optional(),
      orgAddress: z.string().min(1),
      orgLat: z.coerce.number().min(-90).max(90),
      orgLng: z.coerce.number().min(-180).max(180),
      telegramUrl: z.string().optional().transform((val) => {
        if (!val || val === "") return null;
        try {
          new URL(val);
          return val;
        } catch {
          return null;
        }
      }),
      vkUrl: z.string().optional().transform((val) => {
        if (!val || val === "") return null;
        try {
          new URL(val);
          return val;
        } catch {
          return null;
        }
      }),
      imageUrl: z.string().optional().transform((val) => {
        if (!val || val === "") return null;
        try {
          new URL(val);
          return val;
        } catch {
          return null;
        }
      }),
    })
    .parse(req.body);

  console.log("📧 Checking email uniqueness:", Body.email);
  const existingUser = await prisma.user.findUnique({
    where: { email: Body.email }
  });

  if (existingUser) {
    console.log("❌ Email already exists");
    return reply.badRequest("Email уже используется");
  }

  console.log("🔐 Hashing password...");
  const passwordHash = await bcrypt.hash(Body.password, 10);

  console.log("🏢 Creating organization and user...");
  const result = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: Body.orgName,
        description: Body.orgDescription || null,
        address: Body.orgAddress,
        lat: Body.orgLat,
        lng: Body.orgLng,
        telegramUrl: Body.telegramUrl,
        vkUrl: Body.vkUrl,
        imageUrl: Body.imageUrl,
        totalCapacity: 0,
        occupiedNow: 0,
      },
    });

    const user = await tx.user.create({
      data: {
        email: Body.email,
        passwordHash,
        role: "OPERATOR",
        orgId: org.id,
      },
    });

    return { org, user };
  });

  console.log("✅ Organization and user created - User ID:", result.user.id, "Org ID:", result.org.id);
  const token = await reply.jwtSign({
    sub: result.user.id,
    role: result.user.role
  });
  console.log("🔑 Generated token for new user");

  return { token, message: "Организация зарегистрирована" };
});

app.get("/operator/me", async (req, reply) => {
  console.log("🔐 /operator/me - checking auth...");
  const authData = await app.requireAuth(req);
  console.log("🔑 Auth data:", authData);
  
  const { userId } = authData;  // Правильно! userId, а не sub:userId
  console.log("👤 User ID from JWT:", userId);
  
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { org: true },
  });
  if (!user) {
    console.log("❌ User not found in DB");
    return reply.unauthorized();
  }
  if (!user.org) {
    console.log("❌ User has no organization");
    return reply.forbidden("Operator has no organization");
  }

  console.log("✅ Operator data loaded successfully");
  return {
    user: { id: user.id, email: user.email, role: user.role },
    organization: user.org,
  };
});

app.get("/orgs/nearby", async (req) => {
  const Query = z
    .object({
      lat: z.coerce.number(),
      lng: z.coerce.number(),
      radiusMeters: z.coerce.number().positive().default(5000),
    })
    .parse(req.query);

  const orgs = await prisma.organization.findMany();
  const filtered = orgs
    .map((o: any) => ({
      ...o,
      distanceMeters: haversineMeters(Query.lat, Query.lng, o.lat, o.lng),
    }))
    .filter((o: any) => o.distanceMeters <= Query.radiusMeters)
    .sort((a: any, b: any) => a.distanceMeters - b.distanceMeters)
    .slice(0, 200)
    .map((o: any) => {
      const freeNow = Math.max(0, o.totalCapacity - o.occupiedNow);
      return {
        id: o.id,
        name: o.name,
        description: o.description,
        address: o.address,
        lat: o.lat,
        lng: o.lng,
        totalCapacity: o.totalCapacity,
        occupiedNow: o.occupiedNow,
        freeNow,
        updatedAt: o.updatedAt,
        telegramUrl: o.telegramUrl,
        vkUrl: o.vkUrl,
        imageUrl: o.imageUrl,
        distanceMeters: Math.round(o.distanceMeters),
      };
    });

  return { items: filtered };
});

app.get("/orgs/:id", async (req, reply) => {
  const Params = z.object({ id: z.string().min(1) }).parse(req.params);
  const org = await prisma.organization.findUnique({ where: { id: Params.id } });
  if (!org) return reply.notFound();

  const freeNow = Math.max(0, org.totalCapacity - org.occupiedNow);
  return { ...org, freeNow };
});

app.patch("/operator/orgs/:id/live", async (req, reply) => {
  const { userId, role } = await app.requireAuth(req);
  const Params = z.object({ id: z.string().min(1) }).parse(req.params);
  const Body = z
    .object({
      totalCapacity: z.coerce.number().int().min(0).optional(),
      occupiedNow: z.coerce.number().int().min(0).optional(),
    })
    .refine((b) => b.totalCapacity !== undefined || b.occupiedNow !== undefined, {
      message: "No fields to update",
    })
    .parse(req.body);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return reply.unauthorized();

  if (role !== "ADMIN") {
    if (!user.orgId) return reply.forbidden("Operator has no organization");
    if (user.orgId !== Params.id) return reply.forbidden("Not your organization");
  }

  const existing = await prisma.organization.findUnique({
    where: { id: Params.id },
  });
  if (!existing) return reply.notFound();

  const totalCapacity =
    Body.totalCapacity !== undefined ? Body.totalCapacity : existing.totalCapacity;
  const occupiedNow =
    Body.occupiedNow !== undefined ? Body.occupiedNow : existing.occupiedNow;

  const clampedOccupied = Math.min(occupiedNow, totalCapacity);

  const updated = await prisma.organization.update({
    where: { id: Params.id },
    data: {
      totalCapacity,
      occupiedNow: clampedOccupied,
    },
  });

  return { ...updated, freeNow: Math.max(0, updated.totalCapacity - updated.occupiedNow) };
});

app.patch("/operator/org", async (req, reply) => {
  const { userId } = await app.requireAuth(req);

  const Body = z
    .object({
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      address: z.string().min(1).optional(),
      lat: z.coerce.number().min(-90).max(90).optional(),
      lng: z.coerce.number().min(-180).max(180).optional(),
      telegramUrl: z.string().url().optional().or(z.literal("")),
      vkUrl: z.string().url().optional().or(z.literal("")),
    })
    .refine((b) => Object.keys(b).length > 0, {
      message: "No fields to update",
    })
    .parse(req.body);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return reply.unauthorized();
  if (!user.orgId) return reply.forbidden("Operator has no organization");

  const updated = await prisma.organization.update({
    where: { id: user.orgId },
    data: Body,
  });

  return updated;
});

await app.listen({ port: env.PORT, host: "0.0.0.0" });


