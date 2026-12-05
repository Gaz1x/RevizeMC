import { Flex, Image, Link, Text } from "@chakra-ui/react";
import simplevoice from "./images/simplevoice.png";
import plasmovoice from "./images/plasmovoice.png";
import { playSuccessSound } from "../../utils/playSound";

const MAIN_COLOR = "#ffbf40";
const MAIN_RGB = "255, 191, 64";
const BLOCK_WIDTH = { base: "370px", lg: "500px", xl: "635px" };
const glow = (blur: number) =>
  `0 0 ${blur}px rgba(${MAIN_RGB}, 0.5), inset 0 0 ${blur}px rgba(${MAIN_RGB}, 0.5)`;

const PLUGINS = [
  {
    name: "Simple",
    src: simplevoice,
    url: "https://modrinth.com/plugin/simple-voice-chat",
    imageOffset: "-20px",
    labelOffset: "52px",
    rendering: "pixelated" as const,
  },
  {
    name: "Plasmo",
    src: plasmovoice,
    url: "https://modrinth.com/plugin/plasmo-voice",
    imageOffset: "20px",
    labelOffset: "-52px",
    rendering: "auto" as const,
  },
];

export const VoiceBlock = () => (
  <Flex
    direction={{ base: "column", lg: "row" }}
    align="center"
    justify={{ base: "center", lg: "space-between" }}
    gap={{ base: "20px", lg: "24px", xl: "30px" }}
    w="full"
    maxW="1300px"
    mx="auto"
  >
    <Flex
      w="full"
      maxW={BLOCK_WIDTH}
      justify="center"
      align="center"
      gap="25px"
      borderRadius="20px"
      border="solid"
      borderColor={MAIN_COLOR}
      borderWidth={{ base: "4px", lg: "5px", xl: "6px" }}
      bg="rgba(0, 0, 0, 0.5)"
      boxShadow={{ base: glow(10), lg: glow(16), xl: glow(20) }}
      p={{ base: 4, lg: 5, xl: 6 }}
      transition="box-shadow 500ms ease-in-out"
    >
      {PLUGINS.map((plugin) => (
        <Flex key={plugin.name} position="relative" align="center" justify="center">
          <Image
            src={plugin.src}
            alt={plugin.name}
            w="128px"
            objectFit="contain"
            draggable={false}
            userSelect="none"
            transform={`translateY(${plugin.imageOffset})`}
            sx={{ imageRendering: plugin.rendering }}
          />
          <Link
            href={plugin.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSuccessSound()}
            position="absolute"
            left="50%"
            transform={`translate(-50%, ${plugin.labelOffset})`}
            fontFamily="heading"
            fontSize={{ base: "xl", lg: "xl", xl: "2xl" }}
            letterSpacing="wide"
            lineHeight="1"
            color={MAIN_COLOR}
            whiteSpace="nowrap"
            transition="color 0.3s ease-in-out"
            _hover={{ color: "white", textDecoration: "none" }}
          >
            {plugin.name}
          </Link>
        </Flex>
      ))}
    </Flex>

    <Flex
      order={{ base: -1, lg: 0 }}
      w="full"
      maxW={BLOCK_WIDTH}
      direction="column"
      justify="center"
      align="center"
    >
      <Flex
        direction="column"
        align={{ base: "center", lg: "flex-start" }}
        textAlign={{ base: "center", lg: "left" }}
        w="fit-content"
      >
        <Text
          color={MAIN_COLOR}
          fontFamily="heading"
          fontSize={{ base: "4xl", lg: "5xl", xl: "7xl" }}
          lineHeight="1"
          mb={{ base: 2, lg: 3, xl: 4 }}
          textShadow={`0 0 20px rgba(${MAIN_RGB}, 0.5)`}
        >
          Общение
        </Text>
        <Text
          color="white"
          fontFamily="heading"
          fontSize={{ base: "xl", lg: "2xl", xl: "3xl" }}
          lineHeight="1"
          textShadow="0 0 20px rgba(255, 255, 255, 0.5)"
        >
          Пользуйтесь любым
          <br />
          голосовым чатом
        </Text>
      </Flex>
    </Flex>
  </Flex>
);