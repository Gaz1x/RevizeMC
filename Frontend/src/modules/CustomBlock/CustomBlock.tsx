import { Flex, Image, Text } from "@chakra-ui/react";
import custom1 from "./images/1.png";
import custom2 from "./images/2.png";
import custom3 from "./images/3.png";
import custom4 from "./images/4.png";
import custom5 from "./images/5.png";

const MAIN_COLOR = "#ff80ff";
const MAIN_RGB = "255, 128, 255";
const BLOCK_WIDTH = { base: "370px", lg: "500px", xl: "635px" };
const CUSTOM_IMAGES = [custom1, custom2, custom3, custom4, custom5];

const glow = (blur: number) =>
  `0 0 ${blur}px rgba(${MAIN_RGB}, 0.5), inset 0 0 ${blur}px rgba(${MAIN_RGB}, 0.5)`;

export const CustomBlock = () => (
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
      justify="center"
      align="center"
      gap={{ base: 2, lg: 2, xl: 3 }}
      w="full"
      maxW={BLOCK_WIDTH}
      borderRadius="20px"
      border="solid"
      borderColor={MAIN_COLOR}
      borderWidth={{ base: "4px", lg: "5px", xl: "6px" }}
      bg="rgba(0, 0, 0, 0.5)"
      boxShadow={{ base: glow(10), lg: glow(16), xl: glow(20) }}
      p={{ base: 4, lg: 5, xl: 6 }}
      transition="box-shadow 500ms ease-in-out"
    >
      {CUSTOM_IMAGES.map((src, index) => (
        <Image
          key={index}
          src={src}
          alt=""
          w="full"
          maxW={{ base: "75px", lg: "88px", xl: "100px" }}
          objectFit="contain"
          draggable={false}
          userSelect="none"
          sx={{ imageRendering: "pixelated" }}
        />
      ))}
    </Flex>

    <Flex
      order={{ base: -1, lg: 0 }}
      w="full"
      maxW={BLOCK_WIDTH}
      direction="column"
      justify="center"
      align="center"
      textAlign="left"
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
          Косметика
        </Text>
        <Text
          color="white"
          fontFamily="heading"
          fontSize={{ base: "xl", lg: "2xl", xl: "3xl" }}
          lineHeight="1.2"
          textShadow="0 0 20px rgba(255, 255, 255, 0.5)"
        >
          Вместо преимуществ
        </Text>
      </Flex>
    </Flex>
  </Flex>
);
