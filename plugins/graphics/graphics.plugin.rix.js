/**
id: ratmath-graphics
description: Certified plots, regions and curves as SVG, TikZ, PGFPlots or text, from @ratmath/graphics.
kind: host
mount: shelfGraphics
aliases: [graphics]
exports: [AmortisationChart, Animate, AnimationPNG, AnimationSVG, Area, AreaBetween, AreaUnder, Arrow, Arrow3d, AsciiElements, AsciiText, Atoms, Attractor3d, AutomatonFigure, AxesPrimitives, BalanceChart, Bars, BifurcationFigure, BipartiteLayout, Bisector, BoxPlot, CATEGORY, CONSTANTS, Call, Camera, Centroid, CertifyGraph, CertifyParametric, Circle, CircleClass, CircleLayout, Circumcircle, Classify, CobwebFigure, ColumnRationals, CompileExact, CompileFloat, CompileInterval, ConicAtoms, ConicType, Contours, ConvergenceFigure, ConvexHull, CountCrossings, CurvatureSurface, Curve, CurveOnSurface, Denominators, DensityFigure, Derive, Describe, DescribeFeatures, Dist2, Distance, DivergingColor, Dnf, DomainArguments, Dot, DrawAsymptotes, DrawCanvas, DrawGraph, DrawMarkers, DrawScene, EncodePNG, EndpointsGenerator, EqualBox, EscapeFigure, ExactConicRegion, ExactLinearRegion, ExtentOf, ExtremaGenerator, FUNCTIONS, FanChart, FeatureLabels, Features, FeaturesGenerator, Figure, FigureASCII, FigurePDF, FigurePNG, FigureSVG, FigureSize, FigureTikZ, FigureViewport, FindEndpoints, FindExtrema, FindHoles, FindInflections, FindIntersections, FindPoles, FindZeros, FiveNumbers, FloatFeatures, FloatZeros, Format, FrameAlongCurve, FrameFrames, FramesPNG, FramesSVG, FreeVariables, GradientAt, GradientField, Graph, GraphData, GridLayout, Help, Histogram, HistogramFigure, Image, Implicit, InflectionsGenerator, InterpolationFigure, Intersect, Intersections, IntersectionsGenerator, Interval, IsRationalOnly, IsSimple, KripkeFigure, Label, LayeredLayout, Legend, LifeFigure, Line, LineChart, LineClass, LinearForm, LinearPieces, Live, Locate, LogScale, MarkerList, Midpoint, MountLabels, NegationFree, NewtonFigure, NiceStep, NotConic, Num, Op, Orbit, OrbitFigure, Orientation, PALETTE, Paint, Parallel, ParameterFrames, ParameterSteps, Parametric, ParametricSurface, Parse, ParseCondition, Path, PayoffFigure, PdfContent, PdfTextRuns, Perpendicular, PhasePortrait, Plot, Point, PointClass, PointCloudFigure, Points3d, Polar, PolesGenerator, Polygon, PolygonClass, PolygonsFigure, PowerCurve, PrecisionFor, Primitives, Project, Project3d, ProofTreeFigure, QqPlot, QuadratureFigure, RadicalTeX, RampColor, Rasterize, RationalForm, Ray, Refinement, Reflect, Region, RegionRaw, ReturnMapFigure, RiemannSum, SampleFloat, SampleParametric, SamplingBuildUp, Scatter, ScatterFit, SceneASCII, ScenePDF, ScenePGFPlots, ScenePNG, SceneSVG, SceneTikZ, Secant, Segment, Segment3d, SegmentsFigure, Shade, Shapes, SignedArea, SimplestBetween, SimplifyPolyline, SketchImplicit, SketchRegion, SlopeField, SolidFigure, SolutionCurve, SolutionFrames, SpaceCurve, SpaceViewport, SpacetimeFigure, SpringLayout, Sqrt, SquareFree, StabilityRegion, StepsFigures, Surd, SurdClass, SurdFrom, SurdSqrt, Surface, SvgElements, Tangent, TangentPlane, TaylorPolynomial, TexToText, Text, TikzAxes, TikzElements, ToAst, ToNumber, ToRational, ToSVG, TreeLayout, TreeLayoutOf, TruthTreeFigure, TutteLayout, V, VectorField, VennFigure, Viewport, WithAlgebraicForms, YieldCurveFigure, ZeroContour, Zeros, ZerosGenerator]
groups: [Graphics, Certified]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/graphics";
import manifest from "../../src/manifest/graphics.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "graphics", library, manifest, curated: curated.graphics });
