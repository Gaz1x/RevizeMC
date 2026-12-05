import '../lib/env.js';
import { Router } from 'express';
import crypto from 'node:crypto';
import dbPool from '../lib/db.js';
import { consumePromocode } from './promocode.js';
import { deliverPaidOrder } from './delivery.js';

const MILLIDA_API = 'https://api.millida.net/v2/merchant';

const MILLIDA_API_KEY = process.env.MILLIDA_API_KEY;
const MILLIDA_WEBHOOK_SECRET = process.env.MILLIDA_WEBHOOK_SECRET;
const MILLIDA_SUCCESS_URL = process.env.MILLIDA_SUCCESS_URL;
const MILLIDA_FAILURE_URL = process.env.MILLIDA_FAILURE_URL;

if (
  !MILLIDA_API_KEY ||
  !MILLIDA_WEBHOOK_SECRET ||
  !MILLIDA_SUCCESS_URL ||
  !MILLIDA_FAILURE_URL
) {
  throw new Error(
    'Не заданы MILLIDA_API_KEY, MILLIDA_WEBHOOK_SECRET, ' +
    'MILLIDA_SUCCESS_URL или MILLIDA_FAILURE_URL'
  );
}

/*
 * ---------------------------------------------------------------------------
 * Создание счёта Millida
 * ---------------------------------------------------------------------------
 *
 * Сумма передаётся в копейках. Скидку по нашему промокоду уже применил
 * orders.js, поэтому promoCode сюда НЕ передаётся: коды живут в нашей
 * таблице codes, а не в кабинете Millida. Иначе Millida ответила бы 400
 * на незнакомый код.
 */
export async function createMillidaInvoice({
  externalId,
  amountKopecks,
  description,
  username,
  email
}) {
  const response = await fetch(`${MILLIDA_API}/invoices`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${MILLIDA_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      externalId: String(externalId),
      amountKopecks,
      description,
      playerNickname: username,
      customerEmail: email,
      successUrl: MILLIDA_SUCCESS_URL,
      failureUrl: MILLIDA_FAILURE_URL
    }),
    signal: AbortSignal.timeout(10_000)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.paymentUrl || !data.id) {
    const message =
      data.message ||
      data.error ||
      'не удалось создать счёт';

    throw new Error(`Millida ${response.status}: ${message}`);
  }

  return data;
}

/*
 * Подпись вебхука — HMAC-SHA256 от «сырого» тела запроса.
 * Сравнение constant-time, иначе по времени ответа можно подбирать хеш.
 */
function verifyWebhookSignature(rawBody, header) {
  if (!Buffer.isBuffer(rawBody) || typeof header !== 'string') {
    return false;
  }

  const expected = `sha256=${crypto
    .createHmac('sha256', MILLIDA_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex')}`;

  const received = header.trim().toLowerCase();
  const target = expected.toLowerCase();

  if (received.length !== target.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(received),
    Buffer.from(target)
  );
}

/*
 * ---------------------------------------------------------------------------
 * Вебхук Millida:  https://api.revizemc.net/millida/webhook
 * ---------------------------------------------------------------------------
 *
 * Millida ждёт ответ за 5 секунд и повторяет доставку при не-2xx.
 * Поэтому тяжёлую выдачу токенов делаем уже после res.sendStatus(200),
 * а идемпотентность держим на статусе заказа под FOR UPDATE.
 */
const millidaRouter = Router();

millidaRouter.post('/webhook', async (req, res) => {
  if (
    !verifyWebhookSignature(
      req.rawBody,
      req.get('X-Millida-Signature')
    )
  ) {
    return res.sendStatus(401);
  }

  /*
   * Событие приходит и в заголовке X-Millida-Event, и в теле.
   * Берём заголовок как основной источник, тело — как запасной:
   * так обработчик не зависит от того, продублировал ли Millida
   * поле event внутри JSON.
   */
  const eventName = req.get('X-Millida-Event') || req.body?.event;
  const data = req.body?.data;

  if (eventName !== 'invoice.paid' || !data) {
    return res.sendStatus(200);
  }

  const externalId =
    typeof data.externalId === 'string' ||
    typeof data.externalId === 'number'
      ? String(data.externalId)
      : null;

  const millidaInvoiceId =
    typeof data.id === 'string' ||
    typeof data.id === 'number'
      ? String(data.id)
      : null;

  if (!externalId) {
    console.error('Millida: вебхук без externalId', data);
    return res.sendStatus(200);
  }

  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `
      SELECT
        id,
        invoice_id,
        username,
        promocode,
        token_amount,
        amount,
        status
      FROM revizemc_api.orders
      WHERE invoice_id = ?
        AND payment_provider = 'millida'
      FOR UPDATE
      `,
      [externalId]
    );

    /*
     * Заказ не найден — ретраи Millida не помогут, поэтому отвечаем 200.
     * Это может быть счёт, созданный другим ключом или удалённый заказ.
     */
    if (rows.length === 0) {
      await connection.rollback();

      console.error('Millida: заказ не найден', {
        externalId,
        invoiceId: data.id
      });

      return res.sendStatus(200);
    }

    const order = rows[0];

    /*
     * Повторная доставка того же события: токены уже выданы либо
     * заказ помечен для повторной выдачи фоновым дозором.
     */
    if (order.status !== 'pending') {
      await connection.commit();
      return res.sendStatus(200);
    }

    const expectedKopecks = Math.round(Number(order.amount) * 100);

    if (
      !Number.isFinite(expectedKopecks) ||
      Number(data.amountKopecks) !== expectedKopecks
    ) {
      await connection.rollback();

      console.error('Millida: сумма платежа не совпадает', {
        externalId,
        expectedKopecks,
        receivedKopecks: data.amountKopecks
      });

      /*
       * Не выдаём токены и не просим ретрай: повторная сумма
       * не изменится, а разбираться нужно вручную.
       */
      return res.sendStatus(200);
    }

    await connection.query(
      `
      UPDATE revizemc_api.orders
      SET
        status = 'paid',
        paid_at = NOW(),
        millida_invoice_id = ?
      WHERE invoice_id = ?
      `,
      [millidaInvoiceId, order.invoice_id]
    );

    /*
     * Списание промокода — ВНУТРИ транзакции, до commit: код
     * списывается ровно в тот момент, когда заказ становится
     * оплаченным, либо не списывается вовсе вместе с откатом.
     */
    await consumePromocode(
      connection,
      order.promocode,
      order.username
    );

    await connection.commit();

    res.sendStatus(200);

    deliverPaidOrder({
      invoiceId: order.invoice_id,
      username: order.username,
      tokenAmount: order.token_amount
    }).catch((error) => {
      console.error('Millida: выдача токенов не удалась', error);
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch {}

    console.error('Millida webhook:', error);

    if (!res.headersSent) {
      res.sendStatus(500);
    }
  } finally {
    connection.release();
  }
});

export default millidaRouter;
