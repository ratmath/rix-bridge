/**
id: ratmath-logic
description: Propositional and predicate logic, proofs, circuits, automata and grammars, from @ratmath/logic.
kind: host
mount: shelfLogic
exports: [Adders, And, Atom, Automaton, AutomatonClass, BinaryIncrement, Calculi, Calculus, Categorical, CategoricalText, CheckDerivation, CheckFOProof, CheckProof, CheckResolution, CheckTableau, Circuit, CircuitClass, CircuitFrom, CircuitsEquivalent, Classify, Clause, Clauses, Cnf, Complement, Complete, CountModels, Countermodel, Derivation, Dnf, Entails, Equivalent, EquivalentAutomata, Evaluate, FALSE, FFALSE, FOFormula, FTRUE, FindModel, Fo, FoEntails, FoList, FoNnf, FoRules, FoTableau, FoldConstants, Forces, Formula, FormulaClass, Formulas, FromMaxterms, FromMinterms, Grammar, GrammarClass, Help, Hint, Iff, Implies, IsCnf, IsDnf, IsNnf, IsVariableName, Karnaugh, Kripke, KripkeClass, Literal, LogicError, Maxterms, Minimize, MinimizeAutomaton, Minterms, Modal, ModalFormula, ModalValid, Models, Nnf, Not, Or, PDAClass, Parse, ParseDerivation, ParseFO, ParseFOProof, ParseModal, ParseProof, ParseRegex, ParseResolution, ParseTerm, Pda, Plan, Prenex, PrimeImplicants, Product, Proof, Prove, ProveSequent, Recursive, RegexToNFA, ResolutionProof, Resolve, RuleSet, Rules, SYSTEMS, Satisfiable, SatisfiableClauses, Sequent, SequentClass, ShowModalTree, ShowTableau, ShowTree, Simplify, Skolemize, Structure, StructureClass, Syllogism, TRUE, TableBits, Tableau, TableauClass, TableauProof, TableauRules, Term, ToDFA, ToRegex, TruthTable, Tseitin, Turing, TuringMachine, Valid, ValidOnFrame, ValidSyllogisms, Xor]
groups: [Logic, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/logic";
import manifest from "../../src/manifest/logic.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "logic", library, manifest, curated: curated.logic });
