import { pool } from "../db/pool.js";
import { getBusinessOwnerContext, getStaffUserIds } from "./platform.service.js";
import { notifyStaff, notifyUser } from "./notification.service.js";

export const recordCategoryView = async (
  businessOwnerId: string,
  categoryName: string,
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const body = `${ctx.contactName} from ${ctx.companyName} is looking for ${categoryName} services`;

  await notifyStaff({
    type: "lead",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/notifications",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityType: "category",
    metadata: { source: "client", companyName: ctx.companyName, categoryName },
  });
};

export const recordServiceViewInterest = async (
  businessOwnerId: string,
  categoryName: string,
  serviceName: string,
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const body = `${ctx.contactName} from ${ctx.companyName} is looking for ${serviceName} from ${categoryName} service`;

  await notifyStaff({
    type: "lead",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/notifications",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityType: "service",
    metadata: { source: "client", companyName: ctx.companyName, categoryName, serviceName },
  });
};

export const recordServiceEnquiry = async (
  businessOwnerId: string,
  input: {
    categoryId: number;
    serviceIndex: number;
    categoryName: string;
    serviceName: string;
    planName: string;
  },
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const staffIds = await getStaffUserIds();
  const providerId = staffIds[0] ?? businessOwnerId;
  const body = `${ctx.contactName} from ${ctx.companyName} raised enquiry for ${input.serviceName} from ${input.categoryName} service - ${input.planName}`;

  await pool.query(
    `INSERT INTO leads (
      business_owner_id, provider_id, service_id, client_name, contact_name, company_name,
      service_name, category_name, package_name, location, platform_lead, status, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'new', $11)`,
    [
      businessOwnerId,
      providerId,
      `service-${input.categoryId}-${input.serviceIndex}`,
      ctx.contactName,
      ctx.contactName,
      ctx.companyName,
      `${input.serviceName} - ${input.planName}`,
      input.categoryName,
      input.planName,
      ctx.location,
      body,
    ],
  );

  await notifyStaff({
    type: "lead",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/leads",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityType: "lead",
    metadata: {
      source: "client",
      companyName: ctx.companyName,
      serviceName: input.serviceName,
      categoryName: input.categoryName,
      planName: input.planName,
    },
  });

  await notifyUser(businessOwnerId, {
    type: "enquiry",
    title: "Enquiry Sent Successfully",
    body: `Your enquiry for ${input.serviceName} (${input.planName}) has been received.`,
    link: "/business/orders",
    senderName: "LaSan Mart",
    metadata: { source: "system", serviceName: input.serviceName, planName: input.planName },
  });
};
