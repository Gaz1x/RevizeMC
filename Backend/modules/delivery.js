import '../lib/env.js';
import { Router } from 'express';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import dbPool from '../lib/db.js';
import {
  safeUsername,
  safeTokenAmount
} from '../lib/validators.js';
import { updateLatestsCache } from './cache.js';

const execFileAsync = promisify(execFile);

/*
 * ---------------------------------------------------------------------------
 * Выдача токенов в Minecraft
 * ---------------------------------------------------------------------------
 *
 * Вынесено из старой интеграции с Robokassa, потому что теперь заказы
 * приходят от Millida. Логика команды не изменилась.
 *
 * ВАЖНО: argv передаются как отдельные аргументы tmux.
 * Поэтому username и tokenAmount не теряются
 * и не могут изменить структуру команды.
 */
export async function giveTokens(username, tokenAmount) {
  if (!safeUsername(username)) {
    throw new Error('Некорректный username');
  }

  if (!safeTokenAmount(tokenAmount)) {
    throw new Error('Некорректное количество токенов');
  }

  const command = [
    'sync spigot skript_token_action',
    username,
    String(tokenAmount),
    'Покупка'
  ].join(' ');

  await execFileAsync('tmux', [
    'send-keys',
    '-t',
    'lobby',
    command,
    'Enter'
  ]);
}

/*
 * Выдаёт токены по уже оплаченному заказу и обновляет его состояние.
 *
 * Вызывается из вебхука Millida после ответа 200, а также из фонового
 * дозора и ручного /delivery/retry. На успехе ставит command_sent_at,
 * на ошибке — delivery_failed и last_error, чтобы заказ можно было
 * добрать повторно.
 */
export async function deliverPaidOrder({
  invoiceId,
  username,
  tokenAmount
}) {
  try {
    await giveTokens(username, tokenAmount);

    await dbPool.query(
      `
      UPDATE revizemc_api.orders
      SET
        status = 'paid',
        command_sent_at = NOW(),
        last_error = NULL
      WHERE invoice_id = ?
      `,
      [invoiceId]
    );

    /*
     * Обновление кэша «последние покупки» — косметика.
     * Его сбой не должен помечать заказ как не выданный:
     * токены через tmux уже ушли, а повторная выдача дала бы дубль.
     */
    try {
      await updateLatestsCache();
    } catch (cacheError) {
      console.error('Не удалось обновить кэш покупок:', cacheError);
    }
  } catch (error) {
    console.error('Команда не отправлена на Minecraft:', error);

    await dbPool.query(
      `
      UPDATE revizemc_api.orders
      SET
        status = 'delivery_failed',
        last_error = ?
      WHERE invoice_id = ?
      `,
      [
        String(error.message || error),
        invoiceId
      ]
    );

    throw error;
  }
}

/*
 * ---------------------------------------------------------------------------
 * Фоновая добивка выдач
 * ---------------------------------------------------------------------------
 *
 * Вебхук Millida обязан ответить за 5 секунд, поэтому токены выдаются
 * уже после ответа. Если процесс упадёт между ответом и выдачей,
 * заказ останется оплаченным, но без command_sent_at. Этот дозор
 * раз в минуту добирает такие заказы (и те, где tmux не сработал).
 *
 * Порог в 5 минут защищает от гонки с ещё идущей выдачей из вебхука.
 */
const RETRY_INTERVAL_MS = 60 * 1000;
const RETRY_AFTER_MINUTES = 5;

async function retryPendingDeliveries() {
  try {
    const [rows] = await dbPool.query(
      `
      SELECT
        invoice_id,
        username,
        token_amount
      FROM revizemc_api.orders
      WHERE command_sent_at IS NULL
        AND paid_at IS NOT NULL
        AND status IN ('paid', 'delivery_failed')
        AND paid_at < NOW() - INTERVAL ${RETRY_AFTER_MINUTES} MINUTE
      LIMIT 10
      `
    );

    for (const order of rows) {
      try {
        await deliverPaidOrder({
          invoiceId: order.invoice_id,
          username: order.username,
          tokenAmount: order.token_amount
        });
      } catch {
        /*
         * Ошибка уже залогирована внутри deliverPaidOrder.
         * Следующая итерация попробует снова.
         */
      }
    }
  } catch (error) {
    console.error('Ошибка фоновой выдачи токенов:', error);
  }
}

setInterval(retryPendingDeliveries, RETRY_INTERVAL_MS).unref();

/*
 * ---------------------------------------------------------------------------
 * Ручная повторная доставка
 * ---------------------------------------------------------------------------
 */
const deliveryRouter = Router();

deliveryRouter.post('/retry', async (req, res) => {
  const {
    invoiceId,
    secret
  } = req.body;

  if (
    secret !== process.env.INTERNAL_RETRY_SECRET ||
    !invoiceId
  ) {
    return res.status(403).json({
      error: 'Forbidden'
    });
  }

  try {
    const [rows] = await dbPool.query(
      `
      SELECT invoice_id, username, token_amount
      FROM revizemc_api.orders
      WHERE invoice_id = ?
        AND status = 'delivery_failed'
        AND command_sent_at IS NULL
      LIMIT 1
      `,
      [invoiceId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: 'Заказ не найден'
      });
    }

    const order = rows[0];

    await deliverPaidOrder({
      invoiceId: order.invoice_id,
      username: order.username,
      tokenAmount: order.token_amount
    });

    return res.json({
      success: true
    });
  } catch (error) {
    console.error('Ошибка повторной выдачи:', error);

    return res.status(500).json({
      error: 'Не удалось повторить выдачу'
    });
  }
});

export { deliveryRouter };
