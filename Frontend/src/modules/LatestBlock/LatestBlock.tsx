import { Box, Text, VStack, HStack, Flex, Spinner, Center } from "@chakra-ui/react";
import { useState, useEffect } from "react";

interface Latest {
  player: string;
  token: number;
}

const MAIN_COLOR = "#80bfff";
const MAIN_RGB = "128, 191, 255";
const glow = (blur: number) =>
  `0 0 ${blur}px rgba(${MAIN_RGB}, 0.5), inset 0 0 ${blur}px rgba(${MAIN_RGB}, 0.5)`;

export const LatestBlock = () => {
  const [latests, setLatests] = useState<Latest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const fetchLatest = () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      fetch("https://api.revizemc.net/latest", { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error("Сервер вернул ошибку");
          return res.json();
        })
        .then((data) => {
          setLatests(data);
          setHasError(false);
        })
        .catch((error) => {
          if (error.name !== "AbortError") {
            console.error("Сбой при загрузке спонсоров:", error);
            setHasError(true);
          }
        })
        .finally(() => {
          clearTimeout(timeoutId);
          setIsLoading(false);
        });
    };

    fetchLatest();
    const intervalId = setInterval(fetchLatest, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const renderBody = () => {
    if (isLoading) {
      return (
        <Center w="full" h="150px">
          <Spinner color={MAIN_COLOR} size="xl" thickness="4px" />
        </Center>
      );
    }

    return (
      <VStack align="stretch" spacing={1} w="full">
        {latests.map((latest, index) => (
          <Flex
            key={index}
            justify="space-between"
            align="center"
            py={0}
            pl="13px"
            opacity={1 - index * 0.0}
            borderBottom={index === latests.length - 1 ? "none" : "1px solid rgba(128, 191, 255, 0.2)"}
          >
            <HStack spacing={4}>
              <Box w="10px" h="10px" borderRadius="3px" bg={MAIN_COLOR} />
              <Text
                color="white"
                fontFamily="'DaysSansBlackCaps', sans-serif !important"
                lineHeight="0.65"
                fontSize={{ base: "md", xl: "16.2px" }}
              >
                {latest.player}
              </Text>
            </HStack>
            <Text color={MAIN_COLOR} fontFamily="heading" fontSize={{ base: "md", xl: "16.2px" }}>
              {latest.token} ТОКЕНОВ
            </Text>
          </Flex>
        ))}
      </VStack>
    );
  };

  return (
    <VStack
      w="full"
      maxW={{ xl: "800px", base: "370px" }}
      border="solid"
      borderColor={MAIN_COLOR}
      borderWidth={{ xl: "6px", base: "4px" }}
      borderRadius="25px"
      bg="rgba(0, 0, 0, 0.5)"
      boxShadow={{ base: glow(10), xl: glow(20) }}
      p={6}
      mt={{ xl: "30px", base: "15px" }}
      align="stretch"
    >
      {renderBody()}
    </VStack>
  );
};
