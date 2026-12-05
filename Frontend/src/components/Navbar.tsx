import { Image, Box, Text, Flex, Container, Link, useClipboard, useBreakpointValue } from "@chakra-ui/react";
import { useState, useEffect } from "react";
import logo from "./images/logo.png";
import { playSuccessSound } from "../utils/playSound";

const BRAND = "#80BFFF";
const GLOW_BRAND = "0 0 10px rgba(128, 191, 255, 0.5), inset 0 0 10px rgba(128, 191, 255, 0.5)";
const GLOW_WHITE = "0 0 20px rgba(255, 255, 255, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.5)";

const NAV_LINKS = [
  { label: "TELEGRAM", href: "https://telegram.revizemc.net" },
  { label: "DISCORD", href: "https://discord.revizemc.net" },
  { label: "ОБЩЕНИЕ", href: "https://chat.revizemc.net" },
];

const frame = {
  border: "solid",
  borderColor: BRAND,
  borderWidth: { xl: "6px", base: "4px" },
  borderRadius: { xl: "14px", base: "12px" },
  boxShadow: GLOW_BRAND,
};

const getPlayersWord = (count: number) => {
  const m10 = count % 10;
  const m100 = count % 100;
  if (m100 >= 11 && m100 <= 14) return "игроков";
  if (m10 === 1) return "игрок";
  if (m10 >= 2 && m10 <= 4) return "игрока";
  return "игроков";
};

interface NavbarProps {
  recordBoxWidth?: { base?: string; xl?: string };
}

export const Navbar = ({ recordBoxWidth = { base: "140px", xl: "396px" } }: NavbarProps) => {
  const { onCopy } = useClipboard("revizemc.net");
  const [isAnimating, setIsAnimating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const isDesktop = useBreakpointValue({ base: false, xl: true });

  useEffect(() => {
    let isMounted = true;

    const fetchOnline = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch("https://api.revizemc.net/online", { signal: controller.signal });
        if (!response.ok) throw new Error("Ошибка сервера");
        const data: { total?: number } = await response.json();
        if (isMounted && typeof data.total === "number" && Number.isFinite(data.total)) {
          setTotalPlayers(data.total);
        }
      } catch (error) {
        if (isMounted && !(error instanceof Error && error.name === "AbortError")) {
          console.error("Ошибка при получении онлайна:", error);
        }
      } finally {
        clearTimeout(timeoutId);
      }
    };

    void fetchOnline();
    const intervalId = setInterval(() => void fetchOnline(), 10_000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const handleCopy = () => {
    if (!isDesktop || isAnimating) return;
    onCopy();
    playSuccessSound();
    setIsAnimating(true);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    setTimeout(() => setIsAnimating(false), 1800);
  };

  return (
    <Flex
      as="header"
      direction={{ base: "column", xl: "row" }}
      alignItems="center"
      justifyContent="space-between"
      gap={{ base: 3, xl: 4 }}
      w="full"
      maxW={{ xl: "1300px", base: "370px" }}
      mt={{ base: "15px", xl: "30px" }}
    >
      <Flex
        display={{ base: "none", xl: "flex" }}
        alignItems="center"
        gap={{ base: "15px", xl: 3 }}
        justify={{ base: "center", xl: "flex-start" }}
        w={{ base: "full", xl: "auto" }}
        flexShrink={0}
      >
        <Box
          w={{ xl: "64px", base: "45px" }}
          h={{ xl: "64px", base: "45px" }}
          flexShrink={0}
          filter="drop-shadow(0 0 10px rgba(128, 191, 255, 0.5))"
        >
          <Image src={logo} alt="Логотип" fit="fill" draggable={false} userSelect="none" />
        </Box>

        <Container
          as="nav"
          role="group"
          display="flex"
          {...frame}
          w={{ xl: "320px", base: "310px" }}
          h={{ xl: "64px", base: "45px" }}
          m={0}
          p={0}
          alignItems="center"
          justifyContent="center"
          position="relative"
          cursor={isDesktop ? "pointer" : "default"}
          pointerEvents={isDesktop ? "auto" : "none"}
          onClick={handleCopy}
          transition="all 0.3s ease-in-out"
          sx={{
            "@media (hover: hover) and (pointer: fine)": {
              "&:hover": {
                transform: "scale(0.95)",
                borderColor: copied ? BRAND : "white",
                boxShadow: copied ? GLOW_BRAND : GLOW_WHITE,
              },
              "&:active": { transform: "scale(0.9)" },
            },
          }}
        >
          <Text
            position="absolute"
            transform={copied ? "scale(0.7)" : "scale(1)"}
            opacity={copied ? 0 : 1}
            transition="all 0.3s ease-in-out"
            fontSize={{ xl: "30px", base: "28px" }}
            bgColor={{ xl: "#FFFFFF", base: BRAND }}
            bgClip="text"
            fontFamily="heading"
            lineHeight="1"
            _groupHover={{ bgColor: "#FFFFFF" }}
          >
            REVIZEMC.NET
          </Text>
          <Text
            position="absolute"
            transform={copied ? "scale(1)" : "scale(0.7)"}
            opacity={copied ? 1 : 0}
            transition="all 0.3s ease-in-out"
            fontSize={{ xl: "28px", base: "24px" }}
            bgColor={BRAND}
            bgClip="text"
            fontFamily="heading"
            lineHeight="1"
          >
            СКОПИРОВАНО
          </Text>
        </Container>
      </Flex>

      <Flex
        flex={{ xl: 1 }}
        alignItems="center"
        justifyContent="space-evenly"
        {...frame}
        w={{ base: "full", xl: "auto" }}
        h={{ xl: "64px", base: "45px" }}
      >
        {NAV_LINKS.map(({ label, href }) => (
          <Link
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSuccessSound()}
            fontFamily="heading"
            fontSize={{ base: "14px", xl: "18px" }}
            letterSpacing="wide"
            lineHeight="1"
            color={BRAND}
            whiteSpace="nowrap"
            transition="color 0.3s ease-in-out"
            _hover={{ color: "white", textDecoration: "none" }}
          >
            {label}
          </Link>
        ))}
      </Flex>

      <Box
        display={{ base: "none", xl: "flex" }}
        border="solid"
        borderColor={BRAND}
        borderWidth="6px"
        borderRadius="14px"
        boxShadow={GLOW_BRAND}
        w={recordBoxWidth}
        h="64px"
        alignItems="center"
        justifyContent="center"
        cursor="default"
        flexShrink={0}
      >
        <Text color="white" fontFamily="heading" fontSize="24px" lineHeight="1">
          {totalPlayers} {getPlayersWord(totalPlayers)}
        </Text>
      </Box>
    </Flex>
  );
};