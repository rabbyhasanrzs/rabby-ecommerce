import { NextResponse } from "next/server";
import { z } from "zod";
import { settleSslcommerzPayment } from "@/lib/sslcommerz-settle";
import { ORDER_REFERENCE_PATTERN } from "@/lib/supabase/orders";

/**
 * GET + POST /checkout/payment/cancel — SSLCommerz cancel return (S-7).
 *
 * The gateway posts the customer back here when they cancel the
 * payment on the gateway page. The same URL also answers GET: a
 * user can land on it through a gateway redirect, a refresh, or a
 * bookmark, and a GET used to answer 405. Both methods run the
 * exact same settle path and redirect — GET reads tran_id / val_id
 * from the query string, POST reads them from the form body.
 *
 * Same rule as the fail return: the settle path confirms the
 * cancellation through the Transaction Query API before anything
 * is marked failed. An unconfirmed cancellation leaves the order
 * pending — there is no auto-expiry in v1, the admin cancels it
 * by hand. (The sandbox reports a cancelled transaction as
 * PROCESSING, so a sandbox cancellation stays pending by design;
 * this route only removes the 405, it does not change that.)
 *
 * Redirects (303, so a refresh never re-posts):
 * - already settled -> the confirmation page (it shows the order's
 *   real state)
 * - anything else -> the confirmation page with payment=cancelled
 * - no usable tran_id -> home
 */
async function handleCancel(
  values: { tran_id: unknown; val_id: unknown },
  origin: string,
): Promise<Response> {
  const parsed = z
    .object({
      tran_id: z
        .string()
        .trim()
        .regex(ORDER_REFERENCE_PATTERN),
      val_id: z.string().trim().min(1).optional(),
    })
    .safeParse(values);
  if (!parsed.success) {
    return NextResponse.redirect(new URL("/", origin), 303);
  }

  const outcome = await settleSslcommerzPayment({
    reference: parsed.data.tran_id,
    valId: parsed.data.val_id ?? null,
    ipnStatus: "CANCELLED",
  });

  const url = new URL(
    `/order/confirmation?ref=${encodeURIComponent(parsed.data.tran_id)}`,
    origin,
  );
  if (outcome === "already_settled") {
    return NextResponse.redirect(url, 303);
  }
  if (outcome === "not_found") {
    return NextResponse.redirect(new URL("/", origin), 303);
  }
  url.searchParams.set("payment", "cancelled");
  return NextResponse.redirect(url, 303);
}

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.redirect(new URL("/", origin), 303);
  }

  return handleCancel(
    {
      tran_id: form.get("tran_id"),
      val_id: form.get("val_id") ?? undefined,
    },
    origin,
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  return handleCancel(
    {
      tran_id: url.searchParams.get("tran_id"),
      val_id: url.searchParams.get("val_id") ?? undefined,
    },
    url.origin,
  );
}
