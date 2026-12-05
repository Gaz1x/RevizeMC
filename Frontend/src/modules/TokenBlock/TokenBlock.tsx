import {
  Box,
  Grid,
  Flex,
  Text,
  VStack,
  HStack,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  Button,
  Input,
  Image,
  Checkbox,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import {
  playClickSound,
  playErrorSound,
  playSliderTick,
  playSuccessSound,
} from "../../utils/playSound";

import TokenLogo from "./images/token.png";

const TOKEN_OPTIONS = [
  1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 90000, 100000, 200000,
];

const PROMO_PATTERN = /^[A-Z0-9]{4,32}$/;
const PROMO_MAX_LENGTH = 32;

/*
 * Та же проверка формата, что и на бэке (Backend/lib/validators.js).
 * Границы обязаны совпадать, иначе поле будет красным на фронте при
 * валидном адресе или наоборот.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMAIL_MAX_LENGTH = 254;

const CHECK_DELAY = 1000;
const BLUE = "#80bfff";
const RED = "#FF8080";

/*
 * Свечение строится от цвета состояния поля: синее в норме, красное
 * при ошибке, белое на фокусе. Так рамка и подсветка всегда совпадают.
 */
const glowFor = (rgb: string) => ({
  base: `0 0 5px rgba(${rgb}, 0.5), inset 0 0 5px rgba(${rgb}, 0.5)`,
  lg: `0 0 8px rgba(${rgb}, 0.5), inset 0 0 8px rgba(${rgb}, 0.5)`,
  xl: `0 0 10px rgba(${rgb}, 0.5), inset 0 0 10px rgba(${rgb}, 0.5)`,
});

const BLUE_RGB = "128, 191, 255";
const RED_RGB = "255, 128, 128";
const WHITE_RGB = "255, 255, 255";

const GLOW_BLUE = glowFor(BLUE_RGB);
const GLOW_RED = glowFor(RED_RGB);
const GLOW_WHITE = glowFor(WHITE_RGB);

const glowShadow = GLOW_BLUE;

const noOutline = {
  boxShadow: "none !important",
  outline: "none !important",
};

const fieldStyles = (hasError: boolean) => ({
  bg: hasError ? "#592828" : "transparent",
  color: "white",
  h: "50px",
  borderRadius: "15px",
  border: "solid",
  borderColor: hasError ? RED : BLUE,
  borderWidth: { xl: "6px", lg: "5px", base: "4px" },
  boxShadow: hasError ? GLOW_RED : GLOW_BLUE,
  fontSize: { xl: "lg", lg: "md", base: "15px" },
  _placeholder: {
    color: hasError ? RED : BLUE,
    transition: "color 0.3s ease-in-out",
  },
  _hover: { borderColor: hasError ? RED : BLUE },
  _focus: { borderColor: "white", boxShadow: GLOW_WHITE },
});

const getCheckboxStyles = (hasError: boolean) => {
  const rgb = hasError ? RED_RGB : BLUE_RGB;
  const glow = `0 0 5px rgba(${rgb}, 0.5), inset 0 0 5px rgba(${rgb}, 0.5)`;
  const glowOn = `0 0 8px rgba(${BLUE_RGB}, 0.5), inset 0 0 8px rgba(${BLUE_RGB}, 0.5)`;

  return {
    ".chakra-checkbox__control": {
      bg: hasError ? "#592828" : "transparent",
      border: "3px solid",
      borderColor: hasError ? RED : BLUE,
      borderRadius: "5px",
      boxShadow: glow,
      transition: "all 0.3s ease-in-out",
      svg: { display: "none" },
      _checked: { bg: BLUE, borderColor: BLUE, color: "transparent", boxShadow: glowOn },
      _focus: { boxShadow: "none" },
      "@media (hover: hover) and (pointer: fine)": {
        "&:hover": { borderColor: hasError ? RED : "#FFFFFF" },
        "&[data-checked]:hover": { borderColor: BLUE, bg: BLUE },
        "&:active": { bg: "transparent" },
      },
    },
  };
};

const DOCUMENT_LINKS = [
  {
    url: "https://www.revizemc.net/terms-of-service.pdf",
    label: "ПОЛЬЗОВАТЕЛЬСКОЕ СОГЛАШЕНИЕ",
    fontSize: { xl: "11.31px", lg: "16px", base: "12.64px" },
  },
  {
    url: "https://www.revizemc.net/privacy-policy.pdf",
    label: "ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ",
    fontSize: { xl: "11.12px", lg: "15.65px", base: "12.36px" },
  },
];

type PromoCheck =
  | { status: "valid"; discount: number | null; alreadyUsed: boolean; notOwned: boolean }
  | { status: "invalid" }
  | { status: "unavailable" };

type ErrorState = { username: boolean; email: boolean; promocode: boolean; documents: boolean };

type Verdict = { key: string; ok: boolean } | null;

type EmailCheck = "valid" | "invalid" | "unavailable";

const promoConfirmationKey = (code: string, username: string) =>
  `${username.trim().toLowerCase()}|${code}`;

const clearTimer = (ref: MutableRefObject<ReturnType<typeof setTimeout> | null>) => {
  if (ref.current !== null) {
    clearTimeout(ref.current);
    ref.current = null;
  }
};

/*
 * Запоминает последний вердикт поля, но НЕ играет звук: ответы
 * /player, /promocode и /email приходят во время ввода, и звук на
 * каждый из них раздражает. Звук ошибки остаётся только у клика
 * по «Оплатить» (flashError), звук успеха — у успешного заказа.
 */
const announceVerdict = (ref: MutableRefObject<Verdict>, key: string, ok: boolean) => {
  ref.current = { key, ok };
};

const checkPromocode = async (code: string, username?: string): Promise<PromoCheck> => {
  try {
    const res = await fetch("https://api.revizemc.net/promocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promocode: code, username }),
    });
    if (!res.ok) return { status: "unavailable" };

    const data = await res.json();
    if (!data.valid) return { status: "invalid" };

    const value = Number(data.discount);
    return {
      status: "valid",
      discount: Number.isFinite(value) && value >= 0 && value <= 100 ? value : null,
      alreadyUsed: data.alreadyUsed === true,
      notOwned: data.notOwned === true,
    };
  } catch (error) {
    console.error("Ошибка проверки промокода:", error);
    return { status: "unavailable" };
  }
};

const checkPlayerExists = async (name: string): Promise<boolean | null> => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`https://api.revizemc.net/player/${encodeURIComponent(name)}`);

      if (res.status === 429 && attempt === 0) {
        const retryAfter = Number(res.headers.get("Retry-After"));
        const waitMs = Math.min(retryAfter > 0 ? retryAfter * 1000 + 250 : 1000, 3000);
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }

      if (!res.ok) return null;

      const data = await res.json();
      return data.exists === true;
    } catch (error) {
      console.error("Ошибка проверки ника:", error);
      return null;
    }
  }
  return null;
};

/*
 * Проверка почты на бэке: формат, MX-запись домена и одноразовые
 * домены. Любая недоступность API трактуется как «не проверили»,
 * чтобы из-за сети человек не остался без покупки.
 */
const checkEmail = async (value: string): Promise<EmailCheck> => {
  try {
    const res = await fetch("https://api.revizemc.net/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: value }),
    });

    if (!res.ok) return "unavailable";

    const data = await res.json();
    return data.valid === true ? "valid" : "invalid";
  } catch (error) {
    console.error("Ошибка проверки почты:", error);
    return "unavailable";
  }
};

export const TokenBlock = () => {
  const [tokens, setTokens] = useState<number>(5000);
  const [smoothValue, setSmoothValue] = useState<number>(TOKEN_OPTIONS.indexOf(5000));
  const [isDragging, setIsDragging] = useState(false);
  const [documentsAccepted, setDocumentsAccepted] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [promocode, setPromo] = useState("");
  const [discount, setDiscount] = useState<number | null>(null);
  const [checkedPromo, setCheckedPromo] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [submitErrors, setSubmitErrors] = useState<ErrorState>({
    username: false,
    email: false,
    promocode: false,
    documents: false,
  });

  const promoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const promoRequestRef = useRef(0);
  const usernameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const usernameRequestRef = useRef(0);
  const emailTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emailRequestRef = useRef(0);
  const emailCheckedRef = useRef("");
  const sliderSnapRef = useRef(Math.round(smoothValue));
  const sliderTickedRef = useRef(false);
  const usernameVerdictRef = useRef<Verdict>(null);
  const emailVerdictRef = useRef<Verdict>(null);
  const promoVerdictRef = useRef<Verdict>(null);

  useEffect(() => {
    return () => {
      clearTimer(promoTimerRef);
      clearTimer(usernameTimerRef);
      clearTimer(emailTimerRef);
    };
  }, []);

  const rubles = Math.max(0, tokens / 10 - 10);
  const discountedRubles = discount ? Math.round((rubles * (100 - discount)) / 100) : rubles;

  const setErr = (field: keyof ErrorState, value: boolean) =>
    setSubmitErrors((prev) => ({ ...prev, [field]: value }));

  const flashError = () => {
    playErrorSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 600);
  };

  const clearPromo = () => {
    setDiscount(null);
    setCheckedPromo("");
  };

  const runPromoCheck = async (code: string, name: string, requestNumber: number) => {
    if (name.trim() === "") {
      clearPromo();
      setErr("promocode", true);
      return;
    }

    const result = await checkPromocode(code, name);
    if (requestNumber !== promoRequestRef.current) return;
    if (result.status === "unavailable") return;

    const key = promoConfirmationKey(code, name);

    if (result.status !== "valid" || result.alreadyUsed || result.notOwned) {
      clearPromo();
      setErr("promocode", true);
      announceVerdict(promoVerdictRef, key, false);
      return;
    }

    setDiscount(result.discount);
    setCheckedPromo(key);
    setErr("promocode", false);
    announceVerdict(promoVerdictRef, key, true);
  };

  const markPromoFormatError = (code: string) => {
    setErr("promocode", !PROMO_PATTERN.test(code));
  };

  const schedulePromoCheck = (code: string, name: string) => {
    clearTimer(promoTimerRef);
    const requestNumber = ++promoRequestRef.current;

    if (code === "") {
      setErr("promocode", false);
      promoVerdictRef.current = null;
      return;
    }

    if (!PROMO_PATTERN.test(code)) {
      markPromoFormatError(code);
      return;
    }

    if (name.trim() === "") {
      clearPromo();
      setErr("promocode", true);
      return;
    }

    promoTimerRef.current = setTimeout(() => {
      promoTimerRef.current = null;
      void runPromoCheck(code, name, requestNumber);
    }, CHECK_DELAY);
  };

  const handlePromoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.trim().toUpperCase();
    if (!/^[A-Z0-9]*$/.test(value) || value.length > PROMO_MAX_LENGTH) return;

    setPromo(value);
    clearPromo();
    schedulePromoCheck(value, username);
  };

  const handlePromoBlur = () => {
    const code = promocode.trim();
    clearTimer(promoTimerRef);

    if (code === "") return;
    if (!PROMO_PATTERN.test(code)) {
      markPromoFormatError(code);
      return;
    }
    if (checkedPromo === promoConfirmationKey(code, username)) return;

    void runPromoCheck(code, username, ++promoRequestRef.current);
  };

  const runUsernameCheck = async (name: string, requestNumber: number) => {
    const exists = await checkPlayerExists(name);
    if (requestNumber !== usernameRequestRef.current) return;
    if (exists === null) return;

    setErr("username", !exists);
    announceVerdict(usernameVerdictRef, name.toLowerCase(), exists);
  };

  const scheduleUsernameCheck = (name: string) => {
    clearTimer(usernameTimerRef);
    const requestNumber = ++usernameRequestRef.current;

    if (name === "") {
      setErr("username", false);
      usernameVerdictRef.current = null;
      return;
    }

    if (name.length < 3) {
      setErr("username", true);
      return;
    }

    usernameTimerRef.current = setTimeout(() => {
      usernameTimerRef.current = null;
      void runUsernameCheck(name, requestNumber);
    }, CHECK_DELAY);
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (/^[a-zA-Z0-9_]*$/.test(value) && value.length <= 16) {
      setUsername(value);
      scheduleUsernameCheck(value);
      schedulePromoCheck(promocode, value);
    }
  };

  const runEmailCheck = async (value: string, requestNumber: number) => {
    const result = await checkEmail(value);
    if (requestNumber !== emailRequestRef.current) return;

    /*
     * Бэк не ответил (CORS, 404, таймаут, 5xx) — адрес не подтверждён,
     * поэтому поле остаётся красным. Синий цвет означает только
     * успешный вердикт сервера, а не «ошибки не видно».
     */
    if (result === "unavailable") {
      setErr("email", true);
      return;
    }

    const key = value.toLowerCase();
    emailCheckedRef.current = key;
    setErr("email", result === "invalid");
    announceVerdict(emailVerdictRef, key, result === "valid");
  };

  const scheduleEmailCheck = (value: string) => {
    clearTimer(emailTimerRef);
    const requestNumber = ++emailRequestRef.current;

    if (value === "") {
      setErr("email", false);
      emailVerdictRef.current = null;
      return;
    }

    if (!EMAIL_PATTERN.test(value)) {
      setErr("email", true);
      emailVerdictRef.current = null;
      return;
    }

    /*
     * Красным до ответа сервера: пока адрес не подтверждён, поле
     * считается непроверенным. Если этот же адрес уже подтверждён
     * (emailCheckedRef), повторно краснеть не должен.
     */
    if (emailCheckedRef.current !== value.toLowerCase()) {
      setErr("email", true);
    }

    emailTimerRef.current = setTimeout(() => {
      emailTimerRef.current = null;
      void runEmailCheck(value, requestNumber);
    }, CHECK_DELAY);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.trim();
    if (value.length > EMAIL_MAX_LENGTH) return;

    /*
     * Ввод нового адреса сбрасывает вердикт прошлого: ошибка не должна
     * висеть, пока сервер проверяет уже другую строку.
     */
    setEmail(value);
    emailCheckedRef.current = "";
    emailVerdictRef.current = null;
    scheduleEmailCheck(value);
  };

  const handleEmailBlur = () => {
    const value = email.trim();
    clearTimer(emailTimerRef);

    if (value === "") return;

    if (!EMAIL_PATTERN.test(value)) {
      setErr("email", true);
      return;
    }

    if (emailCheckedRef.current === value.toLowerCase()) return;

    void runEmailCheck(value, ++emailRequestRef.current);
  };

  const resetForm = () => {
    setUsername("");
    setEmail("");
    setPromo("");
    setPaymentError("");
    clearPromo();
    clearTimer(emailTimerRef);
    emailRequestRef.current += 1;
    emailCheckedRef.current = "";
    emailVerdictRef.current = null;
    setDocumentsAccepted(false);
    setTokens(1000);
    setSmoothValue(TOKEN_OPTIONS.indexOf(1000));
    sliderSnapRef.current = TOKEN_OPTIONS.indexOf(1000);
  };

  const handlePayClick = async () => {
    if (isFlashing || isProcessing) return;
    setIsProcessing(true);
    setPaymentError("");

    let isRedirecting = false;
    const promoRequestNumber = ++promoRequestRef.current;
    clearTimer(usernameTimerRef);
    clearTimer(emailTimerRef);
    usernameRequestRef.current += 1;
    emailRequestRef.current += 1;

    const emailValue = email.trim();
    const isUsernameLocalError = username.length < 3;
    const isEmailLocalError = !EMAIL_PATTERN.test(emailValue);
    const promoValue = promocode.trim();
    const isPromoLocalError = promoValue !== "" && !PROMO_PATTERN.test(promoValue);
    const isDocumentsError = !documentsAccepted;

    let isUsernameServerError = false;
    let isEmailServerError = false;
    let isPromoServerError = false;

    if (!isUsernameLocalError) {
      isUsernameServerError = (await checkPlayerExists(username)) !== true;
    }

    if (!isEmailLocalError) {
      /*
       * Неподтверждённый адрес считаем ошибкой: и явный invalid,
       * и недоступность API. Иначе поле горело бы красным, а оплата
       * при этом проходила бы.
       */
      isEmailServerError = (await checkEmail(emailValue)) !== "valid";
    }

    if (!isEmailLocalError && !isEmailServerError) {
      emailCheckedRef.current = emailValue.toLowerCase();
    }

    if (!isPromoLocalError && promoValue !== "") {
      clearTimer(promoTimerRef);

      if (isUsernameLocalError) {
        isPromoServerError = true;
      } else {
        const result = await checkPromocode(promoValue, username);

        if (promoRequestNumber === promoRequestRef.current) {
          if (result.status === "invalid" || (result.status === "valid" && (result.alreadyUsed || result.notOwned))) {
            isPromoServerError = true;
          } else if (result.status === "valid") {
            setDiscount(result.discount);
            setCheckedPromo(promoConfirmationKey(promoValue, username));
          }
        }
      }
    }

    const finalUsernameError = isUsernameLocalError || isUsernameServerError;
    const finalEmailError = isEmailLocalError || isEmailServerError;
    const finalPromoError = isPromoLocalError || isPromoServerError;

    if (finalUsernameError || finalEmailError || finalPromoError || isDocumentsError) {
      setSubmitErrors({
        username: finalUsernameError,
        email: finalEmailError,
        promocode: finalPromoError,
        documents: isDocumentsError,
      });
      flashError();
      setIsProcessing(false);
      return;
    }

    try {
      const purchaseRes = await fetch("https://api.revizemc.net/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          tokens: Number(tokens),
          email: emailValue,
          promocode: promocode.trim(),
        }),
      });

      const purchaseData = await purchaseRes.json();

      if (purchaseRes.ok && purchaseData.paymentUrl) {
        console.log("Оплата успешно инициирована");
        resetForm();
        isRedirecting = true;
        playSuccessSound();
        window.setTimeout(() => {
          window.location.href = purchaseData.paymentUrl;
        }, 250);
      } else {
        console.error(purchaseData);
        const isPromoFailure =
          purchaseData?.code === "PROMO_NOT_OWNED" || purchaseData?.code === "PROMO_INVALID";
        const isEmailFailure = purchaseData?.code === "EMAIL_INVALID";
        const isUsernameFailure = purchaseData?.code === "USERNAME_INVALID";

        if (purchaseData?.code === "AMOUNT_TOO_LOW") {
          setPaymentError("Сумма заказа слишком мала. Выберите больше токенов.");
        } else if (purchaseData?.code === "PAYMENT_UNAVAILABLE") {
          setPaymentError("Платёжная система временно недоступна. Попробуйте позже.");
        } else if (!isPromoFailure && !isEmailFailure && !isUsernameFailure) {
          setPaymentError(purchaseData?.error || "Не удалось создать заказ. Попробуйте позже.");
        }

        setSubmitErrors({
          username: isUsernameFailure,
          email: isEmailFailure,
          promocode: isPromoFailure,
          documents: false,
        });
        flashError();
      }
    } catch (error) {
      console.error("Сбой оплаты:", error);
      setPaymentError("Не удалось связаться с сервером. Попробуйте позже.");
      flashError();
    } finally {
      if (!isRedirecting) setIsProcessing(false);
    }
  };

  const handleSliderChange = (val: number) => {
    const snappedIdx = Math.round(val);

    if (snappedIdx !== sliderSnapRef.current) {
      sliderSnapRef.current = snappedIdx;
      sliderTickedRef.current = true;
      playSliderTick(snappedIdx / (TOKEN_OPTIONS.length - 1));
    }

    setSmoothValue(val);
    setTokens(TOKEN_OPTIONS[snappedIdx]);
  };

  const handleSliderChangeEnd = (val: number) => {
    const snappedIdx = Math.round(val);
    sliderSnapRef.current = snappedIdx;

    if (!sliderTickedRef.current) playClickSound();

    sliderTickedRef.current = false;
    setSmoothValue(snappedIdx);
    setIsDragging(false);
  };

  const promoInputProps = {
    ...fieldStyles(submitErrors.promocode),
    value: promocode,
    onChange: handlePromoChange,
    onBlur: handlePromoBlur,
  };

  return (
    <VStack
      w="full"
      maxW={{ base: "370px", lg: "440px", xl: "635px" }}
      border={`solid ${BLUE}`}
      borderWidth={{ xl: "6px", lg: "5px", base: "4px" }}
      borderRadius="25px"
      bg="rgba(0, 0, 0, 0.5)"
      boxShadow={{
        base: "0 0 10px rgba(128, 191, 255, 0.5), inset 0 0 10px rgba(128, 191, 255, 0.5)",
        lg: "0 0 16px rgba(128, 191, 255, 0.5), inset 0 0 16px rgba(128, 191, 255, 0.5)",
        xl: "0 0 20px rgba(128, 191, 255, 0.5), inset 0 0 20px rgba(128, 191, 255, 0.5)",
      }}
      p={{ base: 6, lg: 5, xl: 6 }}
      mt={{ xl: "30px", lg: "22px", base: "15px" }}
      spacing={4}
      align="stretch"
      sx={{ WebkitTapHighlightColor: "transparent" }}
    >
      <HStack alignItems="center" p="0px" spacing={3}>
        <Box w={{ xl: "36px", lg: "32px", base: "27px" }} h={{ xl: "36px", lg: "32px", base: "27px" }}>
          <Image src={TokenLogo} alt="Покупка токенов" fit="fill" draggable={false} userSelect="none" />
        </Box>
        <Text fontSize={{ base: "xl", lg: "2xl", xl: "3xl" }} fontFamily="heading" color={BLUE} lineHeight="1">
          {TOKEN_OPTIONS[Math.round(smoothValue)].toLocaleString("ru-RU")} токенов
        </Text>
      </HStack>

      <Grid
        templateColumns={{ base: "1fr", lg: "repeat(6, 1fr)" }}
        columnGap={3}
        rowGap={3}
        w="full"
        alignItems="stretch"
      >
        <Input
          {...fieldStyles(submitErrors.username)}
          gridColumn={{ lg: "1 / span 6" }}
          gridRow={{ lg: "1" }}
          placeholder="ПСЕВДОНИМ"
          value={username}
          onChange={handleUsernameChange}
        />

        <Input
          {...fieldStyles(submitErrors.email)}
          gridColumn={{ lg: "1 / span 3" }}
          gridRow={{ lg: "2" }}
          placeholder="ПОЧТА"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={EMAIL_MAX_LENGTH}
          value={email}
          onChange={handleEmailChange}
          onBlur={handleEmailBlur}
        />

        <Input
          {...promoInputProps}
          gridColumn={{ lg: "4 / span 3" }}
          gridRow={{ lg: "2" }}
          placeholder="ПРОМОКОД"
        />

        <Box
          order={{ base: 2, lg: 0 }}
          gridColumn={{ lg: "1 / span 6" }}
          gridRow={{ lg: "3" }}
          w="full"
          h={{ xl: "50px", lg: "44px", base: "35px" }}
          border={`solid ${BLUE}`}
          borderWidth={{ xl: "6px", lg: "5px", base: "4px" }}
          boxShadow={glowShadow}
          borderRadius={{ base: "10px", lg: "12px", xl: "15px" }}
          px={{ base: "14px", lg: "17px", xl: "20px" }}
          display="flex"
          alignItems="center"
          overflow="hidden"
        >
          <Slider
            aria-label="token-slider"
            value={smoothValue}
            min={0}
            max={TOKEN_OPTIONS.length - 1}
            step={0.01}
            focusThumbOnChange={false}
            w="full"
            role="group"
            onChange={handleSliderChange}
            onChangeStart={() => setIsDragging(true)}
            onChangeEnd={handleSliderChangeEnd}
            sx={{
              WebkitTapHighlightColor: "transparent !important",
              WebkitUserSelect: "none !important",
              userSelect: "none !important",
              ...noOutline,
              ".chakra-slider__track": {
                overflow: "visible !important",
                bg: "transparent !important",
              },
            }}
          >
            <SliderTrack bg="transparent" h={{ base: "8px", lg: "10px", xl: "12px" }}>
              <SliderFilledTrack
                ml={{ base: "-5px", lg: "-8px", xl: "-10px" }}
                bg="white"
                borderLeftRadius="4px"
                borderRightRadius="0px"
                transition={isDragging ? "none" : "width 0.3s ease-in-out"}
              />
            </SliderTrack>
            <SliderThumb
              w={{ base: "20px", lg: "25px", xl: "30px" }}
              h={{ base: "20px", lg: "25px", xl: "30px" }}
              bg="transparent"
              border="none"
              {...noOutline}
              transition={isDragging ? "none" : "left 0.3s ease-in-out"}
              _focus={noOutline}
              _focusVisible={noOutline}
              _active={noOutline}
              sx={{ WebkitTapHighlightColor: "transparent !important", outline: "none !important" }}
            >
              <Box
                w="100%"
                h="100%"
                borderRadius="5px"
                bg={BLUE}
                transition="all 0.3s ease-in-out"
                {...noOutline}
                _groupHover={{ bg: "white", transform: "scale(0.85)" }}
                _groupActive={{ bg: "white", transform: "scale(0.75)" }}
              />
            </SliderThumb>
          </Slider>
        </Box>

        <VStack
          order={{ base: 1, lg: 0 }}
          gridColumn={{ lg: "1 / span 6", xl: "1 / span 3" }}
          gridRow={{ lg: "4", xl: "4" }}
          spacing={1}
          w="full"
          align="stretch"
        >
          <Button
            bg={BLUE}
            h="50px"
            borderRadius="15px"
            border="solid"
            borderColor={BLUE}
            borderWidth={{ xl: "6px", lg: "5px", base: "4px" }}
            boxShadow={glowShadow}
            fontFamily="heading"
            fontSize="lg"
            color="#003060"
            w="full"
            isLoading={isProcessing}
            onClick={handlePayClick}
            transition="all 0.3s ease-in-out"
            _hover={{
              transform: "scale(0.95)",
              bg: "white",
              borderColor: "white",
              boxShadow: "0 0 20px rgba(255, 255, 255, 0.3), inset 0 0 20px rgba(255, 255, 255, 0.3)",
            }}
            _active={{ transform: "scale(0.9)" }}
          >
            {discountedRubles.toLocaleString("ru-RU")} рублей
          </Button>

          {paymentError && (
            <Text
              color={RED}
              fontFamily="body"
              fontSize={{ base: "xs", lg: "sm", xl: "sm" }}
              textAlign="center"
              lineHeight="1.2"
            >
              {paymentError}
            </Text>
          )}
        </VStack>

        <VStack
          order={{ base: 3, lg: 0 }}
          gridColumn={{ lg: "1 / span 6", xl: "4 / span 3" }}
          gridRow={{ lg: "5", xl: "4" }}
          alignSelf={{ lg: "center", xl: "center" }}
          justifySelf={{ lg: "start", xl: "start" }}
          spacing={{ xl: "5.5px", base: "10px" }}
          alignItems="flex-start"
          w={{ base: "full", lg: "auto" }}
        >
          <HStack spacing={3}>
            <Flex w="18px" justify="center" align="center">
              <Checkbox
                id="documents-check"
                isChecked={documentsAccepted}
                sx={getCheckboxStyles(submitErrors.documents)}
                onChange={(e) => {
                  playSuccessSound();
                  setDocumentsAccepted(e.target.checked);
                  setErr("documents", false);
                }}
              />
            </Flex>
            <Text
              as="label"
              htmlFor="documents-check"
              whiteSpace="nowrap"
              color="white"
              fontSize={{ xl: "11px", lg: "15.5px", base: "12.21px" }}
              fontFamily="body"
              cursor="pointer"
            >
              ПРИНИМАЮ УСЛОВИЯ ДОКУМЕНТОВ:
            </Text>
          </HStack>

          <VStack alignItems="flex-start" spacing={{xl: 2, lg: 2, base: 1}} mt={{ xl: "-1px", lg: "-7px", base: "-5px" }}>
            {DOCUMENT_LINKS.map(({ url, label, fontSize }) => (
              <HStack key={url} spacing={3}>
                <Box w="18px" />
                <Text
                  as="span"
                  bgColor={submitErrors.documents ? RED : BLUE}
                  bgClip="text"
                  fontSize={fontSize}
                  fontFamily="body"
                  lineHeight="1"
                  textAlign="justify"
                  transition="all 0.3s ease-out"
                  cursor="pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSuccessSound();
                    window.open(url, "_blank");
                  }}
                  sx={{
                    "@media (hover: hover) and (pointer: fine)": {
                      "&:hover": { bgColor: "#FFFFFF" },
                    },
                  }}
                >
                  {label}
                </Text>
              </HStack>
            ))}
          </VStack>
        </VStack>
      </Grid>
    </VStack>
  );
};