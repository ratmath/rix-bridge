/**
id: ratmath-geo
description: Exact plane, spherical, hyperbolic, projective and finite geometry, with theorem proving, from @ratmath/geo.
kind: host
mount: shelfGeo
aliases: [geo]
exports: [Affine, AffinePlane, AllTopologies, Angle, AngleBisector, AngleClass, AngleOfCos, AngleOfTurns, AnglePI, AngleRIGHT, AngleSum, AngleZERO, AntipodalMap, Box, Brianchon, Circle, CircleClass, CircleFromEquation, Circumcircle, ClassifySurface, ClosestPair, Collinear, CollinearP, Concurrent, ConcurrentP, Concyclic, Cone, Configuration, ConfigurationClass, Conic, ConicCoefficients, ConicFromCoefficients, ConicProperties, ConicThrough, Construction, ConstructionClass, ConstructionFrames, ConvexHull, CountTopologies, Cross, CrossRatio, Cylinder, Delaunay, Desargues, Dilation, Distance, Distance2, Dot, Equator, ExteriorAngle, Fano, FigureASCII, FigurePDF, FigurePNG, FigureSVG, FigureSymmetry, FigureTikZ, FiniteAffinePlane, FiniteProjectivePlane, FiniteSpace, FiniteSpaceClass, FiniteSpaces, Foot, FormatEdgeWord, FramesPNG, FramesSVG, FriezeGroup, Friezes, FromBasis, FromGraphics, FromHalfPlane, FromHyperboloid, FromKlein, FromPreorder, FromStereographic, GeoError, GeoExpr, GeoFigure, GeoPoint, Glide, GreatCircle, GreatCircleClass, HCircleClass, HIdeal, HIsometry, HLineClass, HPointClass, HTriangleClass, HarmonicConjugate, Hbisector, Hcircle, Help, HhalfTurn, Hline, Hmidpoint, Horigin, Horocycle, Hpoint, Hreflection, Hrotation, Htranslation, Htriangle, HyperbolicFigure, HyperbolicTiling, HyperbolicTilingFigure, Ideal, Identity, InCircle, Incidence, IncidenceClass, IncidenceFigure, InteriorAngle, Inversion, IsVisible, Join, LatLon, LatticePointsOn, Length, LengthOfCosh, LengthOfExp, LengthOfSinh, Line, Line3, Line3Class, LineAtInfinity, LineClass, Lune, Meet, MeetLines, Metric, Midpoint, N, NorthPole, Num, OnSegment, Orientation, PLineClass, PPointClass, Pappus, Parallel, ParallelPostulate, ParallelThrough, ParseEdgeWord, Pascal, Perpendicular, PerpendicularBisector, PerpendicularThrough, PiTimes, Pick, Plan, Plane, PlaneClass, Pline, Point, PointClass, PointSlope, Polygon, PolygonAngle, PolygonClass, Polyhedron, PolyhedronClass, Ppoint, Prism, ProjectivePlane, Projectivity, ProjectivityClass, ProjectivityFrom, Proof, Proofs, Provable, Reflect, Reflection, RegularPolygon, RegularTilings, Rotation, SCircleClass, SIsometry, SPointClass, STriangleClass, Schlafli, Scircle, SegmentIntersection, Similar, Simplicial, SimplicialComplex, SimplicialComplexClass, SlopeIntercept, SolidPicture, Solids, Sphere, Spoint, Srotation, Striangle, Surface, SurfaceClass, TangentLength, Tangents, Theorems, TilingFigure, TilingPatch, ToGraphics, ToSurd, Transform, Translation, Triangle, TriangleClass, TripleProduct, TurnsOfCos, UniformTiling, Vector, VectorClass, VertexTypes, VisiblePoints, Voronoi, Wallpaper, WallpaperFigure, WallpaperGroup]
groups: [Geometry, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/geo";
import manifest from "../../src/manifest/geo.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "geo", library, manifest, curated: curated.geo });
