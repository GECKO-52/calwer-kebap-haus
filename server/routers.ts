import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { supabaseDb } from "./supabase";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { printKitchenTicket } from "./_core/printer";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  menu: router({
    categories: publicProcedure.query(async () => {
      return await supabaseDb.getCategories();
    }),
    
    products: publicProcedure
      .input(z.object({ categoryId: z.number().optional() }).optional())
      .query(async ({ input }) => {
        return await supabaseDb.getProducts(input?.categoryId);
      }),

    productBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return await supabaseDb.getProductBySlug(input.slug);
      }),

    featured: publicProcedure.query(async () => {
      return await supabaseDb.getFeaturedProducts(6);
    }),

    search: publicProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return await supabaseDb.searchProducts(input.query);
      }),
  }),

  orders: router({
    create: publicProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().optional(),
        customerPhone: z.string(),
        orderType: z.enum(["delivery", "pickup"]).optional(),
        deliveryStreet: z.string(),
        deliveryHouseNumber: z.string(),
        deliveryFloor: z.string().optional(),
        deliveryPostalCode: z.string(),
        deliveryCity: z.string(),
        deliveryNotes: z.string().optional(),
        items: z.array(z.object({
          productId: z.number(),
          productName: z.string().optional(),
          quantity: z.number(),
          variant: z.string().optional(),
          extras: z.array(z.string()).optional(),
          priceAtOrder: z.number(),
        })),
        totalAmount: z.number(),
        paymentMethod: z.enum(["cash", "paypal"]),
      }))
      .mutation(async ({ input }) => {
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        
        const order = await supabaseDb.createOrder({
          orderNumber,
          status: "pending",
          customerName: input.customerName,
          customerEmail: input.customerEmail || undefined,
          customerPhone: input.customerPhone,
          deliveryStreet: input.deliveryStreet,
          deliveryHouseNumber: input.deliveryHouseNumber,
          deliveryFloor: input.deliveryFloor || undefined,
          deliveryPostalCode: input.deliveryPostalCode,
          deliveryCity: input.deliveryCity,
          deliveryNotes: input.deliveryNotes || undefined,
          subtotal: input.totalAmount,
          deliveryFee: 0,
          discount: 0,
          total: input.totalAmount,
          paymentMethod: input.paymentMethod,
          paymentStatus: "pending",
        });

        const orderItemsData = await Promise.all(
          input.items.map(async (item) => {
            const product = await supabaseDb.getProductById(item.productId);
            return {
              orderId: order.id,
              productId: item.productId,
              productName: product?.name || "Unknown Product",
              variant: item.variant || undefined,
              quantity: item.quantity,
              unitPrice: item.priceAtOrder,
              totalPrice: item.priceAtOrder * item.quantity,
            };
          })
        );

        await supabaseDb.createOrderItems(orderItemsData);

        const itemsList = await Promise.all(
          input.items.map(async (item, idx) => {
            const product = await supabaseDb.getProductById(item.productId);
            const productName = product?.name || `Produkt #${item.productId}`;
            const variantInfo = item.variant ? ` (${item.variant})` : "";
            const extrasInfo = item.extras && item.extras.length > 0 
              ? `\n   Extras: ${item.extras.join(", ")}` 
              : "";
            return `${idx + 1}. ${item.quantity}x ${productName}${variantInfo}${extrasInfo}`;
          })
        );

        const itemsListStr = itemsList.join("\n");
        const notificationMessage = 
          `🍕 NEUE BESTELLUNG #${orderNumber}\n\n` +
          `👤 Kunde: ${input.customerName}\n` +
          `📞 Telefon: ${input.customerPhone}\n` +
          `📍 Adresse: ${input.deliveryStreet} ${input.deliveryHouseNumber}, ${input.deliveryPostalCode} ${input.deliveryCity}\n` +
          (input.deliveryFloor ? `🏢 Etage: ${input.deliveryFloor}\n` : "") +
          (input.deliveryNotes ? `📝 Hinweise: ${input.deliveryNotes}\n` : "") +
          `\n📦 Bestellung:\n${itemsListStr}\n\n` +
          `💰 Gesamt: ${(input.totalAmount / 100).toFixed(2)} €\n` +
          `💳 Zahlung: ${input.paymentMethod === "cash" ? "Bar bei Lieferung" : "PayPal"}`;

        await notifyOwner({
          title: "🍕 Neue Bestellung eingegangen!",
          content: notificationMessage,
        });

        printKitchenTicket({
          orderNumber,
          orderType: input.orderType ?? "delivery",
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          deliveryStreet: input.deliveryStreet,
          deliveryHouseNumber: input.deliveryHouseNumber,
          deliveryPostalCode: input.deliveryPostalCode,
          deliveryCity: input.deliveryCity,
          paymentMethod: input.paymentMethod,
          totalAmount: input.totalAmount,
          items: input.items.map(item => ({
            quantity: item.quantity,
            productName: item.productName ?? `Produkt #${item.productId}`,
            variant: item.variant ?? undefined,
            extras: item.extras ?? undefined,
          })),
          notes: input.deliveryNotes,
        });

        return {
          success: true,
          orderNumber,
          orderId: order.id,
        };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new Error("Unauthorized");
      }
      return await supabaseDb.getOrders();
    }),

    updateStatus: protectedProcedure
      .input(z.object({
        orderId: z.number(),
        status: z.enum(["pending", "confirmed", "preparing", "delivering", "delivered", "cancelled"]),
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        await supabaseDb.updateOrderStatus(input.orderId, input.status);
        return { success: true };
      }),
  }),

  immersion: router({
    getPersonalizedRecommendations: publicProcedure
      .input(z.object({ userId: z.string().optional() }).optional())
      .query(async () => {
        const featured = await supabaseDb.getFeaturedProducts(3);
        return featured.map(p => ({
          id: p.id,
          name: p.name,
          reason: "Beliebtes Produkt",
          confidence: 0.9
        }));
      }),

    getUserPresence: publicProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async () => {
        return {
          position: { x: 0, y: 0, z: 5 },
          viewingProduct: null,
          timeSpent: Date.now(),
          interactionLevel: "browsing",
        };
      }),

    anticipateIntent: publicProcedure
      .input(z.object({ 
        currentPage: z.string(),
        timeOnPage: z.number(),
        scrollDepth: z.number(),
      }))
      .query(async ({ input }) => {
        const suggestions = [];

        if (input.currentPage === "menu" && input.timeOnPage > 30000) {
          suggestions.push({
            type: "quick_order",
            message: "Möchtest du wie letztes Mal bestellen?",
            action: "repeat_last_order",
          });
        }

        if (input.scrollDepth > 0.7) {
          suggestions.push({
            type: "cart_reminder",
            message: "Du hast Produkte im Warenkorb. Jetzt abschließen?",
            action: "go_to_checkout",
          });
        }

        return suggestions;
      }),
  }),
});

export type AppRouter = typeof appRouter;
