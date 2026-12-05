export const MIN_TOKENS = 100;
export const MAX_TOKENS = 500000;

/*
 * Формат промокода: латиница обоих регистров и цифры, от 4 до 32 символов.
 *
 * Минимум 4: всё короче фронт отсекает ещё на вводе и на сервер не
 * отправляет, поэтому здесь это страховка на случай прямого вызова API.
 *
 * Максимум 32 — по ширине колонки в revizemc_api.codes. Без него
 * в запрос можно отправить строку любой длины.
 *
 * Границы обязаны совпадать с PROMO_PATTERN в TokenBlock.tsx.
 */
export const PROMOCODE_FORMAT = /^[a-zA-Z0-9]{4,32}$/;

export function safeUsername(value) {
  return typeof value === 'string' &&
    /^[a-zA-Z0-9_]{3,16}$/.test(value);
}

export function safeTokenAmount(value) {
  const amount = Number(value);

  return Number.isInteger(amount) &&
    amount >= MIN_TOKENS &&
    amount <= MAX_TOKENS;
}

/*
 * Формат почты и предел длины — те же, что EMAIL_PATTERN и
 * EMAIL_MAX_LENGTH в TokenBlock.tsx. Границы обязаны совпадать:
 * иначе фронт подсветит поле красным при валидном адресе, либо
 * сервер откажет там, где клиент ошибки не показал.
 *
 * 254 — практический предел адреса по RFC 5321.
 */
export const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMAIL_MAX_LENGTH = 254;

/*
 * Приводит адрес к виду, в котором его можно хранить и сравнивать:
 * убирает пробелы по краям и опускает домен в нижний регистр.
 * Локальную часть не трогаем — по RFC она регистрозависима.
 * Возвращает null, если значение не строка или не проходит проверки.
 */
export function safeEmail(value) {
  if (typeof value !== 'string') return null;

  const email = value.trim();

  if (email === '' || email.length > EMAIL_MAX_LENGTH) return null;
  if (!EMAIL_FORMAT.test(email)) return null;

  const at = email.lastIndexOf('@');
  const local = email.slice(0, at);

  if (local.length > 64) return null;

  return `${local}@${email.slice(at + 1).toLowerCase()}`;
}

export function normalizeAmount(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return number.toFixed(2);
}
