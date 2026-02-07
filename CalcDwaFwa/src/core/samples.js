export const SAMPLE_CASES = [
  {
    id: "sample-1",
    name: "Sample — Dock water to seawater",
    data: {
      Df: 7.10,
      Da: 7.50,
      LBP: 180,
      xLCF: 90,      // midships
      rhoFrom: 1.000,
      rhoTo: 1.025,
      TPC: 25,       // t/cm
      disp: 30000,   // t
    },
  },
  {
    id: "sample-2",
    name: "Sample — Seawater to lighter water",
    data: {
      Df: 8.20,
      Da: 8.10,
      LBP: 200,
      xLCF: 110,
      rhoFrom: 1.025,
      rhoTo: 0.998,
      TPC: 28,
      disp: 42000,
    },
  },
];
