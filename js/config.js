(() => {
  "use strict";

  const config = {
    privateJokes: {
      relationship: true,
      finance: true,
    },
    giftUrl: "https://drive.google.com/drive/folders/1ap5JDj8fN59kEpmzf6LIkZ8t2Lb6ENec?usp=sharing",
  };

  const teams = [
    { name: "FC Šalina Brno", short: "ŠAL", color: "#77d8dc", symbol: "↯" },
    { name: "Atlético Passenger", short: "ATL", color: "#c5acf0", symbol: "♛" },
    { name: "FK Nočný Autobus", short: "BUS", color: "#a9de59", symbol: "▣" },
    { name: "VAC United", short: "VAC", color: "#ffad69", symbol: "⊘" },
    { name: "KFC Athletic", short: "KFC", color: "#f7e6cf", symbol: "≋" },
    { name: "Singleplayer FC", short: "SPF", color: "#94a9ff", symbol: "▶" },
    { name: "Indiáni Brno", short: "IND", color: "#d7a170", symbol: "☀" },
    { name: "Deportivo Frfloš", short: "FRF", color: "#f69bca", symbol: "ϟ" },
    { name: "Honda Racing Club", short: "HRC", color: "#b8d5e0", symbol: "◈" },
    { name: "Lamborghini Legends", short: "LAM", color: "#ffc950", symbol: "★" },
  ];

  globalThis.SadoXIII = { config, teams };
})();
