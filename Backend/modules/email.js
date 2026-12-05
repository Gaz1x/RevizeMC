import { Router } from 'express';
import { promises as dns } from 'node:dns';
import { domainToASCII } from 'node:url';
import { EMAIL_FORMAT, EMAIL_MAX_LENGTH } from '../lib/validators.js';

const emailRouter = Router();

/*
 * Проверка почты для формы покупки.
 *
 * Контракт: POST /email { email } -> 200 { valid: boolean }.
 * Клиент вызывает эндпоинт с debounce при вводе и ещё раз перед
 * оплатой, поэтому ответ обязан быть быстрым. Дорогая часть —
 * DNS-запрос MX-записи — кэшируется на 10 минут по домену.
 */
const DNS_TIMEOUT_MS = 2500;
const CACHE_TTL_MS = 10 * 60 * 1000;

/*
 * Популярные сервисы одноразовой почты. Список встроенный, чтобы
 * не тянуть зависимость и не обновлять её на каждом деплое.
 * Домены сравниваются в нижнем регистре.
 */
const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  'burnermail.io',
  'cool.fr.nf',
  'dispostable.com',
  'emailondeck.com',
  'fakeinbox.com',
  'fakemailgenerator.com',
  'getnada.com',
  'grr.la',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'inboxkitten.com',
  'jetable.com',
  'jetable.fr.nf',
  'jetable.net',
  'jetable.org',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailinator.org',
  'mailinator2.com',
  'mailnesia.com',
  'mailsac.com',
  'mintemail.com',
  'moakt.com',
  'mohmal.com',
  'nada.email',
  'notmailinator.com',
  'reallymymail.com',
  'sharklasers.com',
  'spam4.me',
  'spambox.us',
  'spamgourmet.com',
  'temp-mail.de',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempemail.net',
  'tempinbox.com',
  'tempmail.com',
  'tempmail.net',
  'tempmailo.com',
  'throwawaymail.com',
  'throwawaymail.net',
  'trashmail.com',
  'trashmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

const mxCache = new Map();

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error('DNS timeout');
      error.code = 'ETIMEOUT';
      reject(error);
    }, ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

/*
 * Проверяет, что у домена есть MX-запись и он в принципе может
 * принимать почту.
 *
 * Политика ошибок — fail-open: если DNS недоступен или ответил
 * таймаутом, считаем адрес валидным. Иначе сбой резолвера или
 * сети блокировал бы покупки. Жёсткий отказ только на NXDOMAIN
 * (домена не существует) — это осознанно неверный адрес.
 */
async function hasDeliverableDomain(domain) {
  const now = Date.now();
  const cached = mxCache.get(domain);

  if (cached && cached.expiresAt > now) {
    return cached.valid;
  }

  let valid = true;

  try {
    const records = await withTimeout(dns.resolveMx(domain), DNS_TIMEOUT_MS);

    /*
     * Пустой exchange или "." — это null MX (RFC 7505): домен явно
     * объявил, что почту не принимает (так отвечает, например,
     * example.com). Такие записи валидным адресом не считаем.
     */
    valid = Array.isArray(records) &&
      records.some((record) => record.exchange && record.exchange !== '.');
  } catch (error) {
    if (error && error.code === 'ENOTFOUND') {
      valid = false;
    } else if (error && error.code !== 'ENODATA') {
      console.warn(
        `Проверка MX для "${domain}" не удалась, пропускаем:`,
        error.code || error.message
      );
    }
  }

  mxCache.set(domain, { valid, expiresAt: now + CACHE_TTL_MS });

  return valid;
}

emailRouter.post('/', async (req, res) => {
  const { email } = req.body ?? {};

  if (typeof email !== 'string') {
    return res.json({ valid: false });
  }

  const value = email.trim();

  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_FORMAT.test(value)) {
    return res.json({ valid: false });
  }

  const at = value.lastIndexOf('@');
  const rawDomain = value.slice(at + 1).toLowerCase();
  const domain = domainToASCII(rawDomain);

  if (domain === '') {
    return res.json({ valid: false });
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return res.json({ valid: false });
  }

  const valid = await hasDeliverableDomain(domain);

  return res.json({ valid });
});

export default emailRouter;
