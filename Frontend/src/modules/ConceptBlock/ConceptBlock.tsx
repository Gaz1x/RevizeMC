import { Flex, Image, Text } from "@chakra-ui/react";

import designImage from "./images/design.png";

const MAIN_COLOR = "#80BFFF";
const BLOCK_WIDTH = { base: "370px", xl: "1300px" };

const HeroTitle = () => (
  <Flex
    direction="column"
    align={{ base: "center", xl: "flex-start" }}
    textAlign={{ base: "center", xl: "left" }}
    w="fit-content"
  >
    <Text
      color="white"
      fontFamily="heading"
      fontSize={{ base: "xl", xl: "3xl" }}
      lineHeight="1.2"
      textShadow="0 0 20px rgba(255, 255, 255, 0.5)"
    >
      Minecraft
    </Text>
  </Flex>
);

const getCardGlow = (rgb: string, blur: number) =>
  `0 0 ${blur}px rgba(${rgb}, 0.5), inset 0 0 ${blur}px rgba(${rgb}, 0.5)`;

const MAIN_RGB = "128, 191, 255";

export const ConceptBlock = () => (
  <Flex
    direction={{ base: "column", xl: "row" }}
    align="center"
    justify={{ base: "center", xl: "space-between" }}
    gap={{ base: "20px", xl: "30px" }}
    w="full"
    maxW="1300px"
    mx="auto"
  >
    <Flex
      order={{ base: -1, xl: 0 }}
      w="full"
      maxW={BLOCK_WIDTH}
      direction="column"
      justify="center"
      align="center"
      textAlign="center"
    >
      <HeroTitle />
    </Flex>
  </Flex>
);
