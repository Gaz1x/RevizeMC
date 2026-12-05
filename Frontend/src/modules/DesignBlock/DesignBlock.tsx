import { Flex, Image, Text } from "@chakra-ui/react";
import designImage from "./images/design.png";

const MAIN_COLOR = "#4dff4d";
const MAIN_RGB = "77, 255, 77";
const BLOCK_WIDTH = { base: "370px", lg: "500px", xl: "635px" };
const glow = (blur: number) =>
  `0 0 ${blur}px rgba(${MAIN_RGB}, 0.5), inset 0 0 ${blur}px rgba(${MAIN_RGB}, 0.5)`;

export const DesignBlock = () => (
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
      order={{ base: -1, lg: 0 }}
      w="full"
      maxW={BLOCK_WIDTH}
      direction="column"
      justify="center"
      align="center"
      textAlign="center"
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
          Удобство
        </Text>
        <Text
          color="white"
          fontFamily="heading"
          fontSize={{ base: "xl", lg: "2xl", xl: "3xl" }}
          lineHeight="1.2"
          textShadow="0 0 20px rgba(255, 255, 255, 0.5)"
        >
          Приятное оформление
        </Text>
      </Flex>
    </Flex>

    <Flex
      w="full"
      maxW={BLOCK_WIDTH}
      justify="center"
      align="center"
      borderRadius="20px"
      border="solid"
      borderColor={MAIN_COLOR}
      borderWidth={{ base: "4px", lg: "5px", xl: "6px" }}
      bg="rgba(0, 0, 0, 0.5)"
      boxShadow={{ base: glow(10), lg: glow(16), xl: glow(20) }}
      p={{ base: 4, lg: 5, xl: 6 }}
      transition="box-shadow 500ms ease-in-out"
    >
      <Image
        src={designImage}
        alt=""
        w="full"
        objectFit="contain"
        draggable={false}
        userSelect="none"
        sx={{ imageRendering: "pixelated" }}
      />
    </Flex>
  </Flex>
);