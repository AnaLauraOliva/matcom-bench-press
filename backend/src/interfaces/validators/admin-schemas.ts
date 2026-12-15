import { z } from "zod";
import { ADMIN_SORT_FIELDS } from "../../application/gateways/admin-gateway.js";
import { booleanQuery } from "./program-schemas.js";

export const listAdminsQuerySchema = z.object({
    search: z.string().trim().min(1).max(100).optional(),
    active: booleanQuery.optional(),
    sortBy: z.enum(ADMIN_SORT_FIELDS).optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});
