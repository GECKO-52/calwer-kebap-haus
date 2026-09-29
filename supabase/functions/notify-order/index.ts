import "jsr:@supabase/functions-js/edge-runtime.d.ts";
// deno-lint-ignore-file
declare const Deno: { env: { get(key: string): string | undefined }; serve(handler: (req: Request) => Response | Promise<Response>): void };

interface OrderItem {
  productId: number;
  quantity: number;
  priceAtOrder: number;
  variant?: string | null;
  extras?: string[];
}

interface NotifyOrderPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
}

const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY');
const RESTAURANT_EMAIL = Deno.env.get('RESTAURANT_EMAIL') ?? 'bestellung@calwer-kebap.de';
const RESTAURANT_NAME = 'Calwer Kebap Deluxe';

function formatTotal(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

function buildEmailHtml(payload: NotifyOrderPayload): string {
  const itemRows = payload.items
    .map(item => {
      const extras = item.extras?.length ? ` (${item.extras.join(', ')})` : '';
      const variant = item.variant ? ` – ${item.variant}` : '';
      return `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;">
            ${item.quantity}x Artikel #${item.productId}${variant}${extras}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;text-align:right;">
            ${formatTotal(item.priceAtOrder * item.quantity)}
          </td>
        </tr>`;
    })
    .join('');

  const paymentLabel = payload.paymentMethod === 'cash' ? 'Barzahlung bei Lieferung' : 'PayPal';

  return `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Segoe UI',Arial,sans-serif;color:#e5e5e5;">
  <div style="max-width:600px;margin:32px auto;background:#111;border:1px solid #22c55e33;border-radius:16px;overflow:hidden;">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#16a34a,#15803d);padding:32px 24px;text-align:center;">
      <h1 style="margin:0;font-size:28px;color:#fff;font-weight:900;letter-spacing:-0.5px;">
        🌯 ${RESTAURANT_NAME}
      </h1>
      <p style="margin:8px 0 0;color:#dcfce7;font-size:14px;">Inselgasse 3, 75365 Calw</p>
    </div>

    <!-- Body -->
    <div style="padding:32px 24px;">
      <h2 style="margin:0 0 4px;color:#22c55e;font-size:22px;">Bestellbestätigung</h2>
      <p style="margin:0 0 24px;color:#9ca3af;font-size:14px;">Bestellnummer: <strong style="color:#e5e5e5;">${payload.orderNumber}</strong></p>

      <p style="margin:0 0 24px;font-size:16px;">
        Hallo <strong>${payload.customerName}</strong>,<br>
        danke für deine Bestellung! Unser Grillmeister in Calw bereitet deinen Kebab jetzt frisch zu. 🔥
      </p>

      <!-- Items -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;background:#1a1a1a;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#22c55e20;">
            <th style="padding:12px;text-align:left;color:#22c55e;font-size:13px;font-weight:600;">Artikel</th>
            <th style="padding:12px;text-align:right;color:#22c55e;font-size:13px;font-weight:600;">Preis</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
        <tfoot>
          <tr style="background:#22c55e15;">
            <td style="padding:12px;font-weight:700;color:#22c55e;">Gesamt</td>
            <td style="padding:12px;font-weight:700;color:#22c55e;text-align:right;">${formatTotal(payload.total)}</td>
          </tr>
        </tfoot>
      </table>

      <!-- Details -->
      <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin-bottom:24px;">
        <div style="margin-bottom:8px;">
          <span style="color:#9ca3af;font-size:13px;">Lieferadresse</span><br>
          <span style="font-weight:600;">${payload.deliveryAddress}</span>
        </div>
        <div style="margin-bottom:8px;">
          <span style="color:#9ca3af;font-size:13px;">Telefon</span><br>
          <span style="font-weight:600;">${payload.customerPhone}</span>
        </div>
        <div>
          <span style="color:#9ca3af;font-size:13px;">Zahlung</span><br>
          <span style="font-weight:600;">${paymentLabel}</span>
        </div>
      </div>

      <div style="background:#22c55e15;border:1px solid #22c55e33;border-radius:8px;padding:16px;text-align:center;">
        <p style="margin:0;color:#22c55e;font-weight:600;">⏱ Geschätzte Lieferzeit: 30–45 Minuten</p>
        <p style="margin:8px 0 0;color:#9ca3af;font-size:13px;">Bei Fragen: <a href="tel:+4970519257587" style="color:#22c55e;">+49 7051 927587</a></p>
      </div>
    </div>

    <!-- Footer -->
    <div style="padding:16px 24px;border-top:1px solid #22c55e20;text-align:center;">
      <p style="margin:0;color:#6b7280;font-size:12px;">
        ${RESTAURANT_NAME} · Inselgasse 3, 75365 Calw ·
        <a href="https://calwer-kebap.de/impressum" style="color:#22c55e;">Impressum</a> ·
        <a href="https://calwer-kebap.de/datenschutz" style="color:#22c55e;">Datenschutz</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  let payload: NotifyOrderPayload;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
  }

  const recipients: { email: string; name: string }[] = [
    { email: RESTAURANT_EMAIL, name: RESTAURANT_NAME },
  ];
  if (payload.customerEmail) {
    recipients.push({ email: payload.customerEmail, name: payload.customerName });
  }

  if (!BREVO_API_KEY) {
    console.warn('[notify-order] BREVO_API_KEY not set – skipping email');
    return new Response(JSON.stringify({ success: true, skipped: true }), { status: 200 });
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: RESTAURANT_NAME, email: RESTAURANT_EMAIL },
        to: recipients,
        subject: `✅ Bestellung ${payload.orderNumber} bestätigt – ${RESTAURANT_NAME}`,
        htmlContent: buildEmailHtml(payload),
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('[notify-order] Brevo error:', res.status, text);
      return new Response(JSON.stringify({ error: 'Email delivery failed', details: text }), { status: 502 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error('[notify-order] Fetch error:', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
