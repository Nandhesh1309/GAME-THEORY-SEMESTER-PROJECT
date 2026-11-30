const CONFIG = {
  unit: "₹ lakh",
  pHigh: 0.6,
  pLow: 0.4,
  probabilityReason: "Market research suggests the product category is growing, so high demand is somewhat more likely than low demand, but it is not certain.",
  payoffs: {
    noLaunch:         { startup: 0,   incumbent: 60 },
    highWar:          { startup: 20,  incumbent: 25 },
    highAccommodate:  { startup: 60,  incumbent: 45 },
    lowWar:           { startup: -40, incumbent: 35 },
    lowAccommodate:   { startup: 10,  incumbent: 20 }
  },
  spne: {
    startup: "Launch",
    incumbentIfHigh: "Accommodate",
    incumbentIfLow: "Price War",
    expectedLaunch: 20,
    expectedNoLaunch: 0,
    incumbentExpected: 41
  },
  breakEvenPHigh: 0.4,
  paretoOutcome: "High demand with Accommodate (60, 45), the highest joint payoff of 105",
   explanations: {
    noLaunch: {
      why: "The startup chose to stay out, so Nature and the incumbent never moved. The game ended with certain payoffs of 0 for the startup and 60 for the incumbent.",
      rational: "Not rational in expectation. Launching gives the startup an expected utility of 20, which is higher than the 0 it gets by staying out. Staying out is only sensible if the startup is very risk-averse.",
      vsSPNE: "This deviates from the SPNE, where the startup launches. It is the outcome the incumbent likes best (60), which is why the incumbent would like the startup to fear a price war."
    },
    highWar: {
      why: "Nature produced High demand, and the incumbent still chose a price war. Both firms lost margin, so the startup earned 20 and the incumbent earned 25.",
      rational: "The startup's launch was rational. The incumbent's price war was not, because Accommodate pays it 45 against 25 for a war when demand is High.",
      vsSPNE: "The startup matches the SPNE (Launch). The incumbent deviates, since the SPNE says Accommodate under High demand. This is the non-credible threat: it sounds tough but it costs the incumbent 20."
    },
    highAccommodate: {
      why: "Nature produced High demand and the incumbent chose to share the market. The big market let both firms earn well: 60 for the startup and 45 for the incumbent.",
      rational: "Both choices were rational. Launch has the higher expected utility (20 vs 0), and Accommodate is the incumbent's best response under High demand (45 > 25).",
      vsSPNE: "This path follows the SPNE exactly. It is also the efficient outcome, with the highest joint payoff of 105."
    },
    lowWar: {
      why: "Nature produced Low demand and the incumbent fought a price war. The small market could not support both firms, so the startup lost 40 while the incumbent earned 35.",
      rational: "Both choices were rational. The war is credible here because it pays the incumbent 35 against 20 for Accommodate. The startup's launch was rational in expectation (20 > 0), even though this draw went badly.",
      vsSPNE: "This path follows the SPNE: Launch, then Price War under Low demand. The startup's loss is bad luck, not a bad decision, because the expected utility of Launch is still 20."
    },
    lowAccommodate: {
      why: "Nature produced Low demand and the incumbent chose to accommodate. The small market was split, so the startup earned 10 and the incumbent earned 20.",
      rational: "The startup's launch was rational. The incumbent's choice was not, because a price war would have paid it 35 against 20 for Accommodate when demand is Low.",
      vsSPNE: "The startup matches the SPNE. The incumbent deviates, since the SPNE says Price War under Low demand. The startup benefits from this mistake."
    }
  }
};