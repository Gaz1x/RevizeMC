import { Box, Flex, Text } from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";

const TRANSITION_MS = 500;
const AUTOPLAY_MS = 5000;
const BLOCK_WIDTH = { base: "370px", lg: "430px", xl: "472px" };

const glow = (rgb: string, blur: number) =>
  `0 0 ${blur}px rgba(${rgb}, 0.5), inset 0 0 ${blur}px rgba(${rgb}, 0.5)`;
const tr = (props: string) => `${props} ${TRANSITION_MS}ms ease-in-out`;

const SERVERS = [
  {
    id: "sunset",
    name: "SUNSET",
    desc: <>Реалистичное выживание <br /> с природными явлениями</>,
    color: "255, 128, 255",
  },
  {
    id: "modest",
    name: "MODEST",
    desc: <>Выживание в свободном<br />мире без лишних правил</>,
    color: "255, 191, 64",
  },
  {
    id: "oceans",
    name: "OCEANS",
    desc: <>Выживание в бесконечном<br />океане с битвами за плоты</>,
    color: "64, 217, 217",
  },
  {
    id: "classic",
    name: "CLASSIC",
    desc: <>Выживание в бесконечном<br />океане с битвами за плоты</>,
    color: "77, 255, 77",
  },
];

const getPlayersWord = (count: number) => {
  const m10 = count % 10;
  const m100 = count % 100;
  if (m100 >= 11 && m100 <= 14) return "игроков";
  if (m10 === 1) return "игрок";
  if (m10 >= 2 && m10 <= 4) return "игрока";
  return "игроков";
};

type OnlineResponse = {
  servers?: { id: string; players: number }[];
};

export const ServerBlock = () => {
  const [players, setPlayers] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const pageRef = useRef(0);
  const busyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let isMounted = true;

    const fetchOnline = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch("https://api.revizemc.net/online", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Ошибка сервера");

        const data: OnlineResponse = await response.json();
        if (isMounted && Array.isArray(data.servers)) {
          setPlayers(
            Object.fromEntries(data.servers.map((s) => [s.id.toLowerCase(), s.players])),
          );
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

  const goToPage = useCallback((next: number) => {
    if (busyRef.current || next === pageRef.current) return;

    busyRef.current = true;
    setIsVisible(false);

    timerRef.current = setTimeout(() => {
      pageRef.current = next;
      setPage(next);
      setIsVisible(true);
      timerRef.current = setTimeout(() => {
        busyRef.current = false;
      }, TRANSITION_MS);
    }, TRANSITION_MS);
  }, []);

  // Таймер перезапускается при каждой смене страницы, поэтому ручное переключение тоже сбрасывает отсчёт
  useEffect(() => {
    const id = setTimeout(() => goToPage((page + 1) % SERVERS.length), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [page, goToPage]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const server = SERVERS[page];
  const color = `rgb(${server.color})`;
  const count = players[server.id] ?? 0;

  return (
    <Flex
      direction={{ base: "column", lg: "row" }}
      align="center"
      justify={{ base: "center", lg: "space-between", xl: "space-between" }}
      gap={{ base: "20px", lg: "24px", xl: "30px" }}
      w="full"
      maxW="1136px"
      mt={{ base: "15px", lg: "22px", xl: "30px" }}
      mx="auto"
    >
      <Flex w="full" maxW={BLOCK_WIDTH} direction="column" justify="center" align="center" textAlign="center">
        <Flex direction="column" align={{ base: "center", lg: "flex-start" }} textAlign="left" w="fit-content">
          <Text
            color="#80bfff"
            fontFamily="heading"
            fontSize={{ base: "5xl", lg: "6xl", xl: "7xl" }}
            lineHeight="1"
            mb={{ base: 2, lg: 3, xl: 4 }}
            textShadow="0 0 20px rgba(128, 191, 255, 0.5)"
          >
            RevizeMC
          </Text>
          <Text
            color="white"
            fontFamily="heading"
            fontSize={{ base: "2xl", lg: "2xl", xl: "3xl" }}
            lineHeight="1.2"
            textShadow="0 0 20px rgba(255, 255, 255, 0.5)"
          >
            Играй по-новому!
          </Text>
        </Flex>
      </Flex>

      <Flex
        position="relative"
        overflow="hidden"
        direction="column"
        justifyContent="space-between"
        w="full"
        mt={{base: "20px", lg: 0}}
        maxW={BLOCK_WIDTH}
        border="solid"
        borderColor={color}
        borderWidth={{ base: "4px", lg: "5px", xl: "6px" }}
        borderRadius="20px"
        bg="rgba(0, 0, 0, 0.5)"
        boxShadow={{ base: glow(server.color, 10), lg: glow(server.color, 16), xl: glow(server.color, 20) }}
        p={{ base: 4, lg: 5, xl: 6 }}
        transition={tr("border-color") + ", " + tr("box-shadow")}
      >
        <Flex position="absolute" top={{ base: "12px", xl: "16px" }} right={{ base: "12px", xl: "16px" }} zIndex={2} gap="8px" align="center" h="8px">
          {SERVERS.map((s, i) => (
            <Box
              key={s.id}
              aria-label={`Режим ${s.name}`}
              w="8px"
              h="8px"
              borderRadius="50%"
              bg={i === page ? color : "white"}
              transition={tr("background-color")}
            />
          ))}
        </Flex>

        <Box position="relative" zIndex={1} opacity={isVisible ? 1 : 0} transition={tr("opacity")}>
          <Text
            color={color}
            fontFamily="heading"
            fontSize={{ base: "xl", lg: "2xl", xl: "3xl" }}
            lineHeight="1.2"
            mb={3}
            pr={{ base: "48px", xl: "64px" }}
            transition={tr("color")}
          >
            {server.name}
          </Text>
          <Text w="full" color="white" fontFamily="heading" fontSize={{ base: "16px", lg: "lg", xl: "xl" }} textAlign="left" lineHeight="1.2" mb={4}>
            {server.desc}
          </Text>
        </Box>

        <Text
          position="relative"
          zIndex={1}
          w="full"
          color={color}
          fontFamily="heading"
          fontSize={{ base: "16px", lg: "lg", xl: "xl" }}
          lineHeight="1"
          textAlign="right"
          opacity={isVisible ? 1 : 0}
          transition={tr("opacity") + ", " + tr("color")}
        >
          {count} {getPlayersWord(count)}
        </Text>
      </Flex>
    </Flex>
  );
};
