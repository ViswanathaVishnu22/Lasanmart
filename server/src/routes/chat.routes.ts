import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { ApiError } from "../middleware/error.middleware.js";
import {
  countTotalUnreadForUser,
  getConversationForUser,
  getOrCreateConversationByBusinessOwner,
  listConversationsForUser,
  listMessages,
  markConversationRead,
  sendMessage,
} from "../services/chat.service.js";

export const chatRouter = Router();

chatRouter.use(requireAuth);

/** List conversations for the signed-in user. */
chatRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.q === "string" ? req.query.q : undefined;
    const conversations = await listConversationsForUser(
      req.user!.uid,
      req.userRole,
      search,
    );
    res.json({ conversations });
  } catch (error) {
    next(error);
  }
});

/** Total unread messages across all conversations. */
chatRouter.get("/unread-count", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const count = await countTotalUnreadForUser(req.user!.uid, req.userRole);
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

/** Find or create a conversation with a business owner (admin/provider). */
chatRouter.get(
  "/by-business/:businessOwnerId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const conversation = await getOrCreateConversationByBusinessOwner(
        String(req.params.businessOwnerId),
        req.user!.uid,
        req.userRole,
      );
      res.json({ conversation });
    } catch (error) {
      next(error);
    }
  },
);

chatRouter.get("/:conversationId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversation = await getConversationForUser(
      String(req.params.conversationId),
      req.user!.uid,
      req.userRole,
    );
    res.json({ conversation });
  } catch (error) {
    next(error);
  }
});

chatRouter.get(
  "/:conversationId/messages",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = Number(req.query.limit ?? 50);
      const messages = await listMessages(
        String(req.params.conversationId),
        req.user!.uid,
        req.userRole,
        Number.isFinite(limit) ? limit : 50,
      );
      res.json({ messages });
    } catch (error) {
      next(error);
    }
  },
);

chatRouter.post(
  "/:conversationId/messages",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = req.body as { body?: string };
      if (!body?.trim()) throw new ApiError(400, "body is required");

      const message = await sendMessage(
        String(req.params.conversationId),
        req.user!.uid,
        req.userRole,
        body,
      );
      res.status(201).json({ message });
    } catch (error) {
      next(error);
    }
  },
);

chatRouter.post(
  "/:conversationId/read",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await markConversationRead(
        String(req.params.conversationId),
        req.user!.uid,
        req.userRole,
      );
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);
