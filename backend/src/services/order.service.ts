import {
  AttachmentKind,
  Order,
  OrderStatus,
  OrderType,
  Prisma,
  Role,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequest, Forbidden, NotFound } from '../utils/errors';
import { emitToAdmins, emitToCustomer } from '../socket/socket.server';
import { SOCKET_EVENTS, STATUS_EVENT_MAP } from '../socket/socket.events';
import { createNotification } from './notification.service';
import { UploadResult } from './cloudinary.service';

const ORDER_INCLUDE = {
  items: true,
  attachments: true,
  tracking: { orderBy: { createdAt: 'asc' } },
  customer: { select: { id: true, name: true, email: true, phone: true } },
} satisfies Prisma.OrderInclude;

async function nextOrderNumber(tx: Prisma.TransactionClient): Promise<string> {
  const count = await tx.order.count();
  return `ORD-${(3420 + count + 1).toString().padStart(4, '0')}`;
}

interface TextOrderInput {
  customerId: string;
  items: { vegetableId: string; quantity: number }[];
  notes?: string;
  deliveryAddress?: string;
}

/** Create a TEXT order from catalog items; decrements stock atomically. */
export async function createTextOrder(input: TextOrderInput): Promise<Order> {
  const order = await prisma.$transaction(async (tx) => {
    const vegIds = input.items.map((i) => i.vegetableId);
    const vegs = await tx.vegetable.findMany({ where: { id: { in: vegIds }, isActive: true } });
    const vegMap = new Map(vegs.map((v) => [v.id, v]));

    let subtotal = 0;
    const itemData = input.items.map((item) => {
      const veg = vegMap.get(item.vegetableId);
      if (!veg) throw BadRequest(`Vegetable ${item.vegetableId} is unavailable`);
      if (Number(veg.stockQty) < item.quantity) {
        throw BadRequest(`Insufficient stock for ${veg.name}`);
      }
      const unitPrice = Number(veg.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      return {
        vegetableId: veg.id,
        nameSnapshot: veg.name,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      };
    });

    for (const item of input.items) {
      await tx.vegetable.update({
        where: { id: item.vegetableId },
        data: { stockQty: { decrement: item.quantity } },
      });
    }

    return tx.order.create({
      data: {
        orderNumber: await nextOrderNumber(tx),
        customerId: input.customerId,
        type: OrderType.TEXT,
        status: OrderStatus.SUBMITTED,
        notes: input.notes,
        deliveryAddress: input.deliveryAddress,
        subtotal,
        total: subtotal,
        items: { create: itemData },
        tracking: { create: { status: OrderStatus.SUBMITTED, note: 'Order submitted' } },
      },
      include: ORDER_INCLUDE,
    });
  });

  emitToAdmins(SOCKET_EVENTS.NEW_ORDER, order);
  emitToAdmins(SOCKET_EVENTS.NEW_TEXT_ORDER, order);
  return order;
}

interface MediaOrderInput {
  customerId: string;
  type: Extract<OrderType, 'VOICE' | 'PHOTO'>;
  notes?: string;
  deliveryAddress?: string;
  uploads: UploadResult[];
}

/** Create a VOICE or PHOTO order with Cloudinary attachments. */
export async function createMediaOrder(input: MediaOrderInput): Promise<Order> {
  if (input.uploads.length === 0) throw BadRequest('At least one media file is required');

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: await nextOrderNumber(tx),
        customerId: input.customerId,
        type: input.type,
        status: OrderStatus.SUBMITTED,
        notes: input.notes,
        deliveryAddress: input.deliveryAddress,
        subtotal: 0,
        total: 0,
        tracking: {
          create: {
            status: OrderStatus.SUBMITTED,
            note: input.type === OrderType.VOICE ? 'Voice order submitted' : 'Photo order submitted',
          },
        },
      },
    });

    await tx.attachment.createMany({
      data: input.uploads.map((u) => ({
        orderId: created.id,
        kind: input.type === OrderType.VOICE ? AttachmentKind.AUDIO : AttachmentKind.IMAGE,
        url: u.url,
        publicId: u.publicId,
        format: u.format,
        bytes: u.bytes,
        width: u.width,
        height: u.height,
        duration: u.duration,
      })),
    });

    return tx.order.findUniqueOrThrow({ where: { id: created.id }, include: ORDER_INCLUDE });
  });

  emitToAdmins(SOCKET_EVENTS.NEW_ORDER, order);
  emitToAdmins(
    input.type === OrderType.VOICE ? SOCKET_EVENTS.NEW_VOICE_ORDER : SOCKET_EVENTS.NEW_PHOTO_ORDER,
    order,
  );
  return order;
}

export async function getOrder(
  id: string,
  requester: { id: string; role: Role },
): Promise<Order> {
  const order = await prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  if (!order) throw NotFound('Order not found');
  const privileged = requester.role === Role.ADMIN || requester.role === Role.STAFF;
  if (!privileged && order.customerId !== requester.id) {
    throw Forbidden('You cannot access this order');
  }
  return order;
}

export async function listOrders(params: {
  requester: { id: string; role: Role };
  status?: OrderStatus;
  type?: OrderType;
  page: number;
  pageSize: number;
}): Promise<{ items: Order[]; total: number; page: number; pageSize: number }> {
  const privileged = params.requester.role === Role.ADMIN || params.requester.role === Role.STAFF;
  const where: Prisma.OrderWhereInput = {
    ...(privileged ? {} : { customerId: params.requester.id }),
    ...(params.status ? { status: params.status } : {}),
    ...(params.type ? { type: params.type } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.order.count({ where }),
  ]);
  return { items, total, page: params.page, pageSize: params.pageSize };
}

const NOTIFICATION_COPY: Record<string, { title: string; body: string }> = {
  VIEWED: { title: 'Order viewed', body: 'A team member is reviewing your order.' },
  APPROVED: { title: 'Order approved', body: 'Your order has been approved.' },
  PREPARING: { title: 'Preparing your order', body: 'We are packing your fresh veggies.' },
  OUT_FOR_DELIVERY: { title: 'Out for delivery', body: 'Your order is on the way!' },
  DELIVERED: { title: 'Delivered', body: 'Your order has been delivered. Enjoy!' },
  CANCELLED: { title: 'Order cancelled', body: 'Your order was cancelled.' },
};

/**
 * Update order status (admin/staff). Persists tracking, pushes the mapped
 * realtime event + a notification to the customer.
 */
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actor: { id: string; role: Role },
  note?: string,
): Promise<Order> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw NotFound('Order not found');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.orderTracking.create({
      data: { orderId, status, note, actorId: actor.id },
    });
    return tx.order.update({
      where: { id: orderId },
      data: { status },
      include: ORDER_INCLUDE,
    });
  });

  // Emit the status-specific event to the customer's room.
  const event = STATUS_EVENT_MAP[status];
  if (event) emitToCustomer(order.customerId, event, updated);

  // Media review convenience events.
  if (status === OrderStatus.VIEWED && order.type === OrderType.VOICE) {
    emitToCustomer(order.customerId, SOCKET_EVENTS.VOICE_REVIEWED, updated);
  }
  if (status === OrderStatus.VIEWED && order.type === OrderType.PHOTO) {
    emitToCustomer(order.customerId, SOCKET_EVENTS.PHOTO_REVIEWED, updated);
  }

  const copy = NOTIFICATION_COPY[status];
  if (copy) {
    await createNotification({
      userId: order.customerId,
      type: event ?? `order_${status.toLowerCase()}`,
      title: copy.title,
      body: copy.body,
      data: { orderId, orderNumber: updated.orderNumber, status },
    });
  }

  return updated;
}

/** Customer dashboard summary. */
export async function customerSummary(customerId: string): Promise<{
  totalOrders: number;
  activeOrders: number;
  recentOrders: Order[];
}> {
  const [totalOrders, activeOrders, recentOrders] = await Promise.all([
    prisma.order.count({ where: { customerId } }),
    prisma.order.count({
      where: { customerId, status: { notIn: [OrderStatus.DELIVERED, OrderStatus.CANCELLED] } },
    }),
    prisma.order.findMany({
      where: { customerId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);
  return { totalOrders, activeOrders, recentOrders };
}
