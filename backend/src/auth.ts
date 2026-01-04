import type { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; role: "OPERATOR" | "ADMIN" };
    user: { sub: string; role: "OPERATOR" | "ADMIN" };
  }
}

export type AuthUser = { userId: string; role: "OPERATOR" | "ADMIN" };

export const authPlugin = fp(async (app: FastifyInstance) => {
  app.decorate(
    "requireAuth",
    async (req: FastifyRequest): Promise<AuthUser> => {
      await req.jwtVerify();
      console.log("🔐 JWT verified - req.user:", req.user);
      return { userId: req.user.sub, role: req.user.role };
    },
  );
});

declare module "fastify" {
  interface FastifyInstance {
    requireAuth: (req: FastifyRequest) => Promise<AuthUser>;
  }
}