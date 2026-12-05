import { useEffect } from "react";
import { ChakraProvider, Container, Box, Flex } from "@chakra-ui/react";

import { Navbar } from "./components/Navbar";
import { TokenBlock } from "./modules/TokenBlock/TokenBlock";
import { LatestBlock } from "./modules/LatestBlock/LatestBlock";
import { SocialBlock } from "./modules/SocialBlock/SocialBlock";
import { MediaBlock } from "./modules/MediaBlock/MediaBlock";
import { ServerBlock } from "./modules/ServerBlock/ServerBlock";
import { Footer } from "./components/Footer";
import { Credits } from "./components/Credits";

import theme from "./theme";
import { unlockSounds } from "./utils/playSound";
import "./assets/dayssansblack.css";
import "./assets/background.css";

const BG_DARK = "#000d1a";
const BG_LIGHT = "#003060";

function App() {
  /*
   * iOS/Safari проигрывает звук только после действия пользователя.
   * Первый pointerdown разблокирует аудио, чтобы отложенные звуки
   * проверок (ответ сервера приходит позже) тоже были слышны.
   *
   * Слушатель постоянный: браузер может приостановить AudioContext
   * при уходе со вкладки, и следующий жест должен его разбудить.
   */
  useEffect(() => {
    const handleGesture = () => unlockSounds();

    window.addEventListener("pointerdown", handleGesture);

    return () => {
      window.removeEventListener("pointerdown", handleGesture);
    };
  }, []);

  return (
    <ChakraProvider theme={theme}>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        zIndex={-1}
        overflow="hidden"
        background={`linear-gradient(120deg, ${BG_DARK} 0%, ${BG_LIGHT} 25%, ${BG_DARK} 50%, ${BG_LIGHT} 75%, ${BG_DARK} 100%)`}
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
          background={`radial-gradient(circle, ${BG_LIGHT} 0%, transparent 70%)`}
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
          background={`radial-gradient(circle, ${BG_LIGHT} 0%, transparent 70%)`}
          filter="blur(50px)"
          opacity={0.7}
          animation="bgBlobDriftB 30s ease-in-out infinite"
        />
      </Box>

      <Container
        minW="100%"
        minH="100dvh"
        centerContent
        p={0}
        position="relative"
        zIndex={1}
      >
        <Navbar />

        <Flex
          w="full"
          maxW={{ base: "370px", xl: "1300px" }}
          direction="column"
        >
          <Box w="full" order={{ xl: "1", base: "1" }}>
            <ServerBlock />
          </Box>

          <Flex
            w="full"
            direction={{ base: "column", xl: "row" }}
            justifyContent="space-between"
            transition="all 0.45s ease-out"
            order={{ xl: "1", base: "2" }}
          >
            <Box
              flex="1"
              display="flex"
              w="full"
              maxW={{ base: "370px", xl: "635px" }}
            >
              <TokenBlock />
            </Box>

            <Box display={{ base: "none", xl: "flex" }} w="full" maxW="635px">
              <LatestBlock />
            </Box>
          </Flex>
        </Flex>
        <Flex
          w="full"
          maxW={{ base: "370px", xl: "1300px" }}
          direction={{ base: "column", xl: "row" }}
          gap={{ base: "0px", xl: "30px" }}
          transition="all 0.45s ease-out"
        >
          <SocialBlock />
          <MediaBlock />
        </Flex>
        <Footer />
        <Box mb={{ xl: "30px", base: "15px" }}>
          {/* <Credits/> */}
        </Box>
      </Container>
    </ChakraProvider>
  );
}

export default App;
