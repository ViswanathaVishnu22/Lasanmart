import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/index.js";
import { errorHandler } from "./middleware/error.middleware.js";

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "X-Dev-Uid", "X-Dev-Role"],
    }),
  );
  app.use(express.json({ limit: "15mb" }));

  app.use("/api/v1", apiRouter);

  app.use(errorHandler);

  return app;
};
