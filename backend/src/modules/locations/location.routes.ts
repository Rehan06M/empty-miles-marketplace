
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

import {
  authenticate,
  requireRole,
} from "../../middleware/authenticate.js";

const router = Router();

router.use(
  authenticate,
  requireRole("SHIPPER", "CARRIER")
);

const searchLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many location searches. Try again shortly.",
  },
});

const querySchema = z.object({
  q: z.string().trim().min(3).max(120),
}).strict();

const featureSchema = z.object({
  geometry: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([
      z.number(),
      z.number(),
    ]),
  }),

  properties: z.object({
    label: z.string().optional(),
    name: z.string().optional(),
    locality: z.string().optional(),
    region: z.string().optional(),
    country: z.string().optional(),
  }).passthrough(),
}).passthrough();

const upstreamSchema = z.object({
  features: z.array(z.unknown()),
}).passthrough();

// GET /api/v1/locations/search?q=Chakan%20MIDC
router.get(
  "/search",
  searchLimiter,
  async (req, res, next) => {
    try {
      const parsed = querySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Enter a location of 3–120 characters",
        });
        return;
      }

      const key = process.env.ORS_API_KEY;

      if (!key) {
        res.status(503).json({
          success: false,
          message: "Location search is not configured",
        });
        return;
      }

      const url = new URL(
        "https://api.heigit.org/pelias/v1/autocomplete"
      );

      url.searchParams.set("text", parsed.data.q);
      url.searchParams.set("size", "8");
      url.searchParams.set("boundary.country", "IND");

      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(),
        8000
      );

      let response: Response;

      try {
        response = await fetch(url, {
          headers: {
            Authorization: key,
            Accept: "application/json",
          },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        console.error(
          "Location provider HTTP status:",
          response.status
        );

        res.status(503).json({
          success: false,
          message: "Location search is temporarily unavailable",
        });
        return;
      }

      const decoded = upstreamSchema.safeParse(
        await response.json()
      );

      if (!decoded.success) {
        res.status(503).json({
          success: false,
          message: "Unexpected location search response",
        });
        return;
      }

      const places = decoded.data.features.flatMap(
        (raw) => {
          const parsedFeature =
            featureSchema.safeParse(raw);

          if (!parsedFeature.success) {
            return [];
          }

          const [lng, lat] =
            parsedFeature.data.geometry.coordinates;

          if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            Math.abs(lat) > 90 ||
            Math.abs(lng) > 180
          ) {
            return [];
          }

          const properties =
            parsedFeature.data.properties;

          const label =
            properties.label ??
            [
              properties.name,
              properties.locality,
              properties.region,
              properties.country,
            ].filter(Boolean).join(", ");

          if (!label.trim()) {
            return [];
          }

          return [{
            label: label.slice(0, 150),
            lat,
            lng,
          }];
        }
      );

      res.json({
        success: true,
        data: places,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        res.status(503).json({
          success: false,
          message: "Location search timed out",
        });
        return;
      }

      next(error);
    }
  }
);

export default router;
