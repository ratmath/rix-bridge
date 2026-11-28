/**
id: ratmath-finance
description: Exact interest, annuities, bonds, loans, portfolios and scenario building blocks, from @ratmath/finance.
kind: host
mount: shelfFinance
aliases: [finance]
exports: [Allocate, Amount, Annuity, BinomialTree, BlackScholes, Bond, BondClass, Bootstrap, CalendarDate, Capm, Compare, CompareLoans, Compound, DAY_COUNTS, DEPRECIATIONValue, Date, DayCount, DaysBetween, DeMoivre, Depreciation, DiscountFactor, Dual, EffectiveRate, Endowment, EquivalentRate, Exp, FinanceError, Format, FutureValue, Help, Immunise, ImpliedVolatility, Irr, IsLeap, LevelPayment, LifeAnnuity, LifeInsurance, LifeTable, LifeTableClass, Ln, Loan, LoanAPR, MONEY_ROUNDING, Mirr, MoneyRounder, NetPremium, NominalRate, NominalValue, NormalCdf, NormalPdf, Npv, Parity, Payback, Perpetuity, Plan, Portfolio, PortfolioClass, Power, PresentValue, Process, Processes, PureEndowment, Rate, RateRoots, RealRate, RealValue, Refinance, Reserve, ReturnsFrom, Revolving, Round, Scenario, ScenarioClass, Sensitivity, SequenceRisk, Show, SimpleInterest, Simulate, Simulation, SolveExact, Strategy, TaxSchedule, Tvm, Xirr, Xnpv, YieldCurve, YieldCurveClass]
groups: [Finance, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/finance";
import manifest from "../../src/manifest/finance.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "finance", library, manifest, curated: curated.finance });
