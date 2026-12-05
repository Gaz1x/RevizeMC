import { useEffect } from "react";
import { ChakraProvider, Container, Box, Flex } from "@chakra-ui/react";

import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ServerBlock } from "./modules/ServerBlock/ServerBlock";
import { TokenBlock } from "./modules/TokenBlock/TokenBlock";
import { LatestBlock } from "./modules/LatestBlock/LatestBlock";
import { CustomBlock } from "./modules/CustomBlock/CustomBlock";
import { DesignBlock } from "./modules/DesignBlock/DesignBlock";
import { VoiceBlock } from "./modules/VoiceBlock/VoiceBlock";
import theme from "./theme";
import { unlockSounds } from "./utils/playSound";

import "./assets/dayssansblack.css";
import "./assets/background.css";
import "./assets/scrollbar.css";

const BG_DARK = "#000000";
const BG_LIGHT = "#002040";
const GRADIENT = `linear-gradient(120deg, ${BG_DARK} 0%, ${BG_LIGHT} 25%, ${BG_DARK} 50%, ${BG_LIGHT} 75%, ${BG_DARK} 100%)`;
const BLOB = `radial-gradient(circle, ${BG_LIGHT} 0%, transparent 70%)`;

const Spacer = ({ xl, lg, base }: { xl?: string; lg?: string; base?: string }) => (
  <Box mb={{ xl, lg, base }} />
);

function App() {
  useEffect(() => {
    const handleGesture = () => unlockSounds();
    window.addEventListener("pointerdown", handleGesture);
    return () => window.removeEventListener("pointerdown", handleGesture);
  }, []);

  return (
    <ChakraProvider theme={theme}>
      <Box
        position="fixed"
        inset={0}
        zIndex={-1}
        overflow="hidden"
        background={GRADIENT}
        backgroundSize="300% 300%"
        animation="bgGradientShift 22s ease-in-out infinite"
      >
        <Box
          position="absolute"
          top="-20vmax"
          left="-20vmax"
          w="70vmax"
          h="70vmax"
          borderRadius="50%"
          background={BLOB}
          filter="blur(40px)"
          opacity={0.9}
          animation="bgBlobDriftA 26s ease-in-out infinite"
        />
        <Box
          position="absolute"
          bottom="-25vmax"
          right="-15vmax"
          w="80vmax"
          h="80vmax"
          borderRadius="50%"
          background={BLOB}
          filter="blur(50px)"
          opacity={0.7}
          animation="bgBlobDriftB 30s ease-in-out infinite"
        />
      </Box>

      {/*
       * Вуаль у нижней кромки вьюпорта.
       *
       * Safari и Firefox при «резиновом» скролле показывают за футером
       * пустой фон. Фиксированный слой плавно уводит этот край в цвет
       * страницы, поэтому переход выглядит как затухание, а не обрыв.
       */}
      <Box
        position="fixed"
        left={0}
        right={0}
        bottom={0}
        h="clamp(72px, 11vh, 140px)"
        zIndex={0}
        pointerEvents="none"
        background="linear-gradient(to top, #00142c 0%, rgba(0, 20, 44, 0.85) 30%, rgba(0, 20, 44, 0) 100%)"
      />

      <Container minW="100%" minH="100dvh" centerContent p={0} position="relative" zIndex={1}>
        <Navbar />

        <Flex
          w="full"
          maxW={{ base: "370px", lg: "900px", xl: "1300px" }}
          direction="column"
        >
          <Spacer xl="60px" lg="42px" base="25px" />
          <Box w="full">
            <ServerBlock />
          </Box>

          <Spacer xl="60px" lg="42px" base="30px" />
          <Flex
            w="full"
            direction={{ base: "column", lg: "row" }}
            justifyContent="space-between"
            transition="all 0.45s ease-out"
          >
            <Box
              flex="1"
              display="flex"
              w="full"
              maxW={{ base: "370px", lg: "440px", xl: "635px" }}
            >
              <TokenBlock />
            </Box>
            <Box
              display={{ base: "none", lg: "flex" }}
              w="full"
              maxW={{ lg: "420px", xl: "635px" }}
            >
              <LatestBlock />
            </Box>
          </Flex>

          <Spacer xl="95px" lg="60px" base="30px" />
          <Box w="full">
            <CustomBlock />
          </Box>

          <Spacer xl="95px" lg="60px" base="30px" />
          <Box w="full">
            <DesignBlock />
          </Box>

          <Spacer xl="95px" lg="60px" base="30px" />
          <Box w="full">
            <VoiceBlock />
          </Box>
        </Flex>

        <Spacer xl="60px" lg="42px" base="25px" />
        <Footer />
      </Container>
    </ChakraProvider>
  );
}

export default App;