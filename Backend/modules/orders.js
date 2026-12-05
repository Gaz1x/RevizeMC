import { Router } from 'express';
import dbPool from '../lib/db.js';
import {
  safeUsername,
  safeEmail,
  safeTokenAmount,
  PROMOCODE_FORMAT,
  MIN_TOKENS,
  MAX_TOKENS
} from '../lib/validators.js';
import { createMillidaInvoice } from './millida.js';
import { linkCodeBelongsTo } from './promocode.js';

const ordersRouter = Router();

/*
 * Считает итоговую сумму с учётом скидки в процентах.
 * Скидка приходит из БД, клиенту она не доверяется.
 */
function applyDiscount(amount, discount) {
  if (!discount) return amount;

  /*
   * Формула обязана совпадать с фронтом (TokenBlock.tsx):
   * (amount * (100 - discount)) / 100. Иначе на границе округления
   * кнопка и счёт Millida могли бы разойтись на рубль.
   */
  return (amount * (100 - discount)) / 100;
}

/*
 * Ищет промокод в БД и возвращает его скидку вместе с типом бонуса.
 * bonus нужен, чтобы понять, привязан ли код к конкретному игроку.
 * null — если код не задан, пустой или не подошёл.
 */
async function findPromo(code) {
  const [rows] = await dbPool.query(
    `
    SELECT
      discount,
      bonus
    FROM revizemc_api.codes
    WHERE code = ?
      AND remain > 0
    LIMIT 1
    `,
    [code]
  );

  if (rows.length === 0) return null;

  return {
    discount: rows[0].discount,
    bonus: rows[0].bonus
  };
}

/*
 * Создание заказа.
 *
 * Этот endpoint НЕ выдаёт токены.
 * Он только создаёт pending-заказ и возвращает ссылку Millida.
 *
 * Скидка применяется к сумме заказа здесь, а списание remain
 * происходит позже — в вебхуке Millida, когда оплата подтверждена.
 */
ordersRouter.post('/', async (req, res) => {
  const {
    username,
    email,
    tokens,
    promocode
  } = req.body;

  if (!safeUsername(username)) {
    return res.status(400).json({
      error: 'Некорректный никнейм',
      code: 'USERNAME_INVALID'
    });
  }

  /*
   * Почта обязательна: на неё уходит чек и к ней привязан заказ.
   * Повторяем проверку на сервере, даже если фронт уже проверял
   * поле через /email — клиенту доверять нельзя.
   */
  const safeMail = safeEmail(email);

  if (safeMail === null) {
    return res.status(400).json({
      error: 'Некорректная почта',
      code: 'EMAIL_INVALID'
    });
  }

  if (!safeTokenAmount(tokens)) {
    return res.status(400).json({
      error: `Количество токенов должно быть от ${MIN_TOKENS} до ${MAX_TOKENS}`,
      code: 'TOKENS_INVALID'
    });
  }

  /*
   * Промокод необязателен, но если передан — обязан быть корректным
   * по формату. Это отсекает мусор до обращения к БД.
   */
  const code =
    typeof promocode === 'string' ? promocode.trim() : '';

  if (code !== '' && !PROMOCODE_FORMAT.test(code)) {
    return res.status(400).json({
      error: 'Некорректный промокод',
      code: 'PROMO_INVALID'
    });
  }

  try {
    const tokenAmount = Number(tokens);

    /*
     * База считается так же, как на кнопке во фронте:
     * tokens / 10 - 10. Раньше здесь было tokens / 10, из-за чего
     * платёжная система получала на 10 рублей больше, чем видел покупатель.
     * Math.max защищает от отрицательной базы на маленьких заказах.
     */
    const baseAmount = Math.max(0, tokenAmount / 10 - 10);

    /*
     * Скидка пересчитывается на сервере по свежей строке из БД.
     * Фронт присылает только код — размер скидки ему не доверяем,
     * иначе сумму можно подделать прямо в консоли браузера.
     */
    let discount = null;

    if (code !== '') {
      const promo = await findPromo(code);

      /*
       * Код есть, но не найден или исчерпан — заказ не создаём.
       * Иначе человек увидит цену со скидкой на кнопке,
       * а спишется полная.
       */
      if (promo === null) {
        return res.status(400).json({
          error: 'Промокод недействителен',
          code: 'PROMO_INVALID'
        });
      }

      /*
       * LINK-код привязан к конкретному игроку.
       *
       * Проверка стоит именно здесь, а не только на фронте: фронт
       * её спокойно обходится прямым вызовом API, а отказ на этом
       * этапе ещё ничего не стоит — заказ не создан, денег не
       * потрачено. Позже отказать уже нельзя: скидка зашита в сумму,
       * и Millida спишет утверждённую величину.
       */
      if (promo.bonus === 'LINK') {
        const belongs = await linkCodeBelongsTo(code, username.trim());

        if (!belongs) {
          return res.status(400).json({
            error: 'Этот промокод выдан другому игроку',
            code: 'PROMO_NOT_OWNED'
          });
        }
      }

      discount = promo.discount;
    }

    const amount = Math.round(applyDiscount(baseAmount, discount));

    /*
     * При 100 токенах база была бы 0 рублей, а стопроцентный промокод
     * обнулил бы и любой другой заказ. Millida не умеет выставлять
     * счёт на 0, поэтому такой заказ не создаём.
     */
    if (amount <= 0) {
      return res.status(400).json({
        error: 'Сумма заказа должна быть больше нуля',
        code: 'AMOUNT_TOO_LOW'
      });
    }

    const invoiceId = Number(
      `${Date.now()}${Math.floor(Math.random() * 1000)}`
    );

    /*
     * Код кладём в заказ даже при нулевой скидке: на момент оплаты
     * в вебхуке Millida именно отсюда берётся, что списать.
     * Пустой ввод превращается в NULL — так в таблице отражено
     * «промокода не было».
     */
    await dbPool.query(
      `
      INSERT INTO revizemc_api.orders
        (
          invoice_id,
          payment_provider,
          username,
          email,
          promocode,
          token_amount,
          amount,
          status
        )
      VALUES
        (?, 'millida', ?, ?, ?, ?, ?, 'pending')
      `,
      [
        invoiceId,
        username.trim(),
        safeMail,
        code !== '' ? code : null,
        tokenAmount,
        amount.toFixed(2)
      ]
    );

    /*
     * Заказ сначала пишем в БД, и только потом создаём счёт.
     * Если Millida ответит ошибкой, в базе останется pending-строка
     * с last_error — по ней видно, что заказ не дошёл до оплаты.
     */
    let millidaInvoice;

    try {
      millidaInvoice = await createMillidaInvoice({
        externalId: invoiceId,
        amountKopecks: amount * 100,
        description: `Покупка ${tokenAmount} токенов для ${username.trim()}`,
        username: username.trim(),
        email: safeMail
      });
    } catch (error) {
      console.error('Ошибка создания счёта Millida:', error);

      await dbPool.query(
        `
        UPDATE revizemc_api.orders
        SET last_error = ?
        WHERE invoice_id = ?
        `,
        [
          String(error.message || error),
          invoiceId
        ]
      );

      return res.status(502).json({
        error: 'Платёжная система временно недоступна',
        code: 'PAYMENT_UNAVAILABLE'
      });
    }

    /*
     * id счёта нужен для сверки в вебхуке, но его отсутствие в БД
     * не критично: вебхук находит заказ по externalId и сам запишет id.
     */
    try {
      await dbPool.query(
        `
        UPDATE revizemc_api.orders
        SET millida_invoice_id = ?
        WHERE invoice_id = ?
        `,
        [String(millidaInvoice.id), invoiceId]
      );
    } catch (error) {
      console.error('Не удалось сохранить millida_invoice_id:', error);
    }

    return res.json({
      success: true,
      invoiceId,
      tokenAmount,
      amount: amount.toFixed(2),
      discount,
      paymentUrl: millidaInvoice.paymentUrl
    });
  } catch (error) {
    console.error('Ошибка создания заказа:', error);

    return res.status(500).json({
      error: 'Не удалось создать заказ'
    });
  }
});

export default ordersRouter;
