import type { ReactNode } from "react";
import { Box, Flex, Grid, Image, Link, Text } from "@chakra-ui/react";
import logo from "./images/logo.png";
import { playSuccessSound } from "../utils/playSound";

const BRAND = "#80BFFF";
const MUTED = "rgba(255, 255, 255, 0.5)";
const GLOW_BRAND = "0 0 10px rgba(128, 191, 255, 0.5), inset 0 0 10px rgba(128, 191, 255, 0.5)";

const base = { fontFamily: "heading", letterSpacing: "wide", lineHeight: "1.4" };
const heading = { ...base, fontSize: { base: "12px", xl: "14px" }, color: "white", textTransform: "uppercase" as const };
const muted = { ...base, fontSize: "10px", color: MUTED };
const link = {
  ...base,
  fontSize: "10px",
  color: BRAND,
  transition: "color 0.3s ease-in-out",
  _hover: { color: "white", textDecoration: "none" },
};

const FOOTER_LINKS = [
  { label: "Пользовательское соглашение", href: "https://www.revizemc.net/terms-of-service.pdf" },
  { label: "Политика конфиденциальности", href: "https://www.revizemc.net/privacy-policy.pdf" },
];

// Позиция в сетке для десктопа, на мобильных элементы идут друг за другом
const at = (col: string, row: string) => ({
  gridColumn: { base: "auto", xl: col },
  gridRow: { base: "auto", xl: row },
});

// На десктопе display: contents делает детей элементами общей сетки
const Group = ({ gap, children }: { gap: number; children: ReactNode }) => (
  <Box
    display={{ base: "flex", xl: "contents" }}
    flexDirection="column"
    alignItems="center"
    gap={gap}
  >
    {children}
  </Box>
);

export const Footer = () => (
  <Flex
    as="footer"
    w="100vw"
    maxW="100vw"
    position="relative"
    left="50%"
    transform="translateX(-50%)"
    direction="column"
    bg="rgba(0, 0, 0, 0.5)"
    px={{ base: 4, xl: 6 }}
    pt={{ base: 6, xl: 8 }}
    pb={{ base: 4, xl: 5 }}
    mt={{ base: "15px", xl: "30px" }}
    gap={{ base: 3, xl: 8 }}
    _before={{
      content: '""',
      position: "absolute",
      left: 0,
      right: 0,
      top: "-40px",
      height: "40px",
      background: "linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.5))",
      pointerEvents: "none",
      animation: "footerFadeIn 1.2s ease-out both",
    }}
    sx={{ "@keyframes footerFadeIn": { from: { opacity: 0 }, to: { opacity: 1 } } }}
  >
    <Grid
      w="full"
      maxW="1300px"
      mx="auto"
      templateColumns={{ base: "1fr", xl: "repeat(3, max-content)" }}
      justifyContent={{ base: "center", xl: "space-between" }}
      justifyItems={{ base: "center", xl: "start" }}
      alignItems="baseline"
      columnGap={{ base: 0, xl: 6 }}
      rowGap={{ base: 6, xl: 3 }}
    >
      <Group gap={3}>
        <Flex flexDirection="row-reverse" alignItems="baseline" gap={3} {...at("1", "1")}>
          <Text {...base} fontSize={{ base: "24px", xl: "28px" }} color="white">
            RevizeMC.net
          </Text>
          <Box w={{ base: "32px", xl: "40px" }} h={{ base: "32px", xl: "40px" }} flexShrink={0} alignSelf="center">
            <Image
              src={logo}
              alt="RevizeMC"
              fit="contain"
              w="full"
              h="full"
              draggable={false}
              userSelect="none"
              filter="brightness(0) invert(1)"
            />
          </Box>
        </Flex>
        <Text {...muted} textAlign={{ base: "center", xl: "left" }} {...at("1", "2")}>
          © {new Date().getFullYear()} RevizeMC. Все права защищены
          <br />
          RevizeMC не связан с Mojang Studios
        </Text>
      </Group>

      <Group gap={1}>
        <Text {...heading} textAlign={{ base: "center", xl: "left" }} {...at("2", "1")}>
          Документы
        </Text>
        <Flex direction="column" alignItems={{ base: "center", xl: "flex-start" }} gap={1} {...at("2", "2")}>
          {FOOTER_LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSuccessSound()}
              {...link}
            >
              {label}
            </Link>
          ))}
        </Flex>
      </Group>

      <Group gap={1}>
        <Text {...heading} textAlign={{ base: "center", xl: "left" }} {...at("3", "1")}>
          Контакты
        </Text>
        <Flex direction="column" alignItems={{ base: "center", xl: "flex-start" }} gap={1} {...at("3", "2")}>
          <Text {...muted}>Самозанятый Ляпунов Алексей Александрович</Text>
          <Flex
            alignItems="center"
            w="full"
            justifyContent={{ base: "center", xl: "space-between" }}
            wrap="wrap"
            columnGap={3}
            rowGap={1}
          >
            <Text {...muted}>ИНН: 272200094602</Text>
            <Link
              href="mailto:admin@revizemc.net"
              onClick={() => playSuccessSound()}
              {...link}
            >
              admin@revizemc.net
            </Link>
          </Flex>
        </Flex>
      </Group>
    </Grid>
  </Flex>
);