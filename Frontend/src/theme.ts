import { extendTheme } from '@chakra-ui/react';

const theme = extendTheme({
  /*
   * Планшетная вёрстка держится на lg (992–1369), десктопная включается
   * на xl. Дефолтный xl у Chakra — 1280px, из-за чего ПК-раскладка
   * появлялась раньше времени; поднимаем его до 1370px.
   * Значения в em считаются от корневых 16px.
   */
  breakpoints: {
    base: '0em',
    sm: '30em',      // 480
    md: '48em',      // 768
    lg: '62em',      // 992  — планшет
    xl: '85.625em', // 1370 — десктоп
    '2xl': '96em',   // 1536
  },
  fonts: {
    heading: `'DaysSansBlackDesign', sans-serif`,
    body: `'DaysSansBlackDesign', sans-serif`,
  },
  styles: {
    global: {
      'html': {
        // Устанавливаем базовый цвет для самого верха и низа окна (убирает белые полосы при скролле)
        backgroundColor: '#00142c', 
      },
      'body': {
        // Делаем фон прозрачным, так как основной градиент находится в App.tsx
        backgroundColor: 'transparent',
      },
      
      // Браузер будет применять Caps ТОЛЬКО к вводимому тексту
      'input.chakra-input, textarea.chakra-textarea': {
        fontFamily: `'DaysSansBlackCaps', sans-serif !important`,
      },

      // Браузер принудительно переключит шрифт на Design, ТОЛЬКО когда виден placeholder
      'input.chakra-input::placeholder, textarea.chakra-textarea::placeholder': {
        fontFamily: `'DaysSansBlackDesign', sans-serif !important`,
      },
      
      // Дублируем для Webkit-движков (Safari, мобильный Chrome)
      'input.chakra-input::-webkit-input-placeholder, textarea.chakra-textarea::-webkit-input-placeholder': {
        fontFamily: `'DaysSansBlackDesign', sans-serif !important`,
      }
    },
  },
});

export default theme;