import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM } from "../src/tolerances.ts";

type Point = [number, number];

type Segment =
  | { type: "line"; to: Point }
  | { type: "quadratic"; control: Point; to: Point }
  | { type: "cubic"; control1: Point; control2: Point; to: Point };

interface Contour {
  id: string;
  role: "outer" | "hole";
  start: Point;
  segments: Segment[];
  closed: true;
}

interface ShapeFixture {
  id: string;
  units: "mm";
  contours: Contour[];
}

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturesRoot = path.join(repositoryRoot, "fixtures");
const referencesRoot = path.join(repositoryRoot, "reference");
const dirtyOPath = path.join(fixturesRoot, "normalization", "input", "letter-o.json");
const expectedOPath = path.join(fixturesRoot, "normalization", "expected", "letter-o.json");

async function discoverFiles(directory: string, extension: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return discoverFiles(entryPath, extension);
      return entry.isFile() && entry.name.endsWith(extension) ? [entryPath] : [];
    }),
  );
  return nested.flat().sort();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPoint(value: unknown): value is Point {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))
  );
}

function assertPoint(value: unknown, label: string): asserts value is Point {
  assert.ok(isPoint(value), `${label} must be a pair of finite numbers`);
}

function assertFixtureStructure(value: unknown, filePath: string): asserts value is ShapeFixture {
  const label = path.relative(repositoryRoot, filePath);
  assert.ok(isRecord(value), `${label}: fixture must be an object`);
  assert.equal(typeof value.id, "string", `${label}: top-level id is required`);
  assert.equal(value.units, "mm", `${label}: units must be mm`);
  assert.ok(Array.isArray(value.contours), `${label}: top-level contours array is required`);
  assert.ok(value.contours.length > 0, `${label}: at least one contour is required`);

  value.contours.forEach((candidate, contourIndex) => {
    const contourLabel = `${label}: contour ${contourIndex}`;
    assert.ok(isRecord(candidate), `${contourLabel} must be an object`);
    assert.equal(typeof candidate.id, "string", `${contourLabel} id is required`);
    assert.ok(candidate.role === "outer" || candidate.role === "hole", `${contourLabel} has an invalid role`);
    assertPoint(candidate.start, `${contourLabel} start`);
    assert.equal(candidate.closed, true, `${contourLabel} must declare closed: true`);
    assert.ok(Array.isArray(candidate.segments), `${contourLabel} segments must be an array`);
    assert.ok(candidate.segments.length > 0, `${contourLabel} must contain at least one segment`);

    candidate.segments.forEach((segment, segmentIndex) => {
      const segmentLabel = `${contourLabel}, segment ${segmentIndex}`;
      assert.ok(isRecord(segment), `${segmentLabel} must be an object`);
      assert.ok(
        segment.type === "line" || segment.type === "quadratic" || segment.type === "cubic",
        `${segmentLabel} has an invalid type`,
      );
      assertPoint(segment.to, `${segmentLabel} endpoint`);
      if (segment.type === "quadratic") assertPoint(segment.control, `${segmentLabel} control`);
      if (segment.type === "cubic") {
        assertPoint(segment.control1, `${segmentLabel} control1`);
        assertPoint(segment.control2, `${segmentLabel} control2`);
      }
    });
  });
}

async function parseJson(filePath: string): Promise<unknown> {
  return JSON.parse(await readFile(filePath, "utf8")) as unknown;
}

async function loadShapeFixture(filePath: string): Promise<ShapeFixture> {
  const value = await parseJson(filePath);
  assertFixtureStructure(value, filePath);
  return value;
}

function endpointDistance(contour: Contour): number {
  const lastSegment = contour.segments.at(-1);
  assert.ok(lastSegment, `${contour.id}: contour must have a final segment`);
  return Math.hypot(lastSegment.to[0] - contour.start[0], lastSegment.to[1] - contour.start[1]);
}

function interpolateSegment(from: Point, segment: Segment, t: number): Point {
  const inverse = 1 - t;
  if (segment.type === "line") {
    return [inverse * from[0] + t * segment.to[0], inverse * from[1] + t * segment.to[1]];
  }
  if (segment.type === "quadratic") {
    return [
      inverse ** 2 * from[0] + 2 * inverse * t * segment.control[0] + t ** 2 * segment.to[0],
      inverse ** 2 * from[1] + 2 * inverse * t * segment.control[1] + t ** 2 * segment.to[1],
    ];
  }
  return [
    inverse ** 3 * from[0] +
      3 * inverse ** 2 * t * segment.control1[0] +
      3 * inverse * t ** 2 * segment.control2[0] +
      t ** 3 * segment.to[0],
    inverse ** 3 * from[1] +
      3 * inverse ** 2 * t * segment.control1[1] +
      3 * inverse * t ** 2 * segment.control2[1] +
      t ** 3 * segment.to[1],
  ];
}

export function contourWindingSign(contour: Contour): -1 | 0 | 1 {
  const points: Point[] = [contour.start];
  let segmentStart = contour.start;
  for (const segment of contour.segments) {
    const samples = segment.type === "line" ? 1 : 32;
    for (let sample = 1; sample <= samples; sample += 1) {
      points.push(interpolateSegment(segmentStart, segment, sample / samples));
    }
    segmentStart = segment.to;
  }

  let twiceArea = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index]!;
    const next = points[index + 1]!;
    twiceArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.sign(twiceArea) as -1 | 0 | 1;
}

function contourByRole(fixture: ShapeFixture, role: Contour["role"]): Contour {
  const contour = fixture.contours.find((candidate) => candidate.role === role);
  assert.ok(contour, `${fixture.id}: missing ${role} contour`);
  return contour;
}

async function svgDocuments(): Promise<Array<{ filePath: string; xml: string; document: Record<string, unknown> }>> {
  const parser = new XMLParser({ ignoreAttributes: false });
  const files = await discoverFiles(referencesRoot, ".svg");
  assert.equal(files.length, 2, "reference/ must contain exactly the two Phase 0 SVG references");
  return Promise.all(
    files.map(async (filePath) => {
      const xml = await readFile(filePath, "utf8");
      const validation = XMLValidator.validate(xml);
      assert.equal(validation, true, `${path.basename(filePath)} must be valid XML`);
      const parsed = parser.parse(xml) as unknown;
      assert.ok(isRecord(parsed), `${path.basename(filePath)} must parse to an XML document`);
      return { filePath, xml, document: parsed };
    }),
  );
}

function svgRoot(document: Record<string, unknown>, filePath: string): Record<string, unknown> {
  const root = document.svg;
  assert.ok(isRecord(root), `${path.basename(filePath)} must have an svg root element`);
  return root;
}

function collectNamedElements(node: unknown, elementName: string): unknown[] {
  if (Array.isArray(node)) return node.flatMap((item) => collectNamedElements(item, elementName));
  if (!isRecord(node)) return [];
  const found: unknown[] = [];
  for (const [name, value] of Object.entries(node)) {
    if (name === elementName) found.push(...(Array.isArray(value) ? value : [value]));
    found.push(...collectNamedElements(value, elementName));
  }
  return found;
}

function visibleXmlText(xml: string): string {
  return xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

export async function checkFixtureJsonParsing(): Promise<void> {
  const files = await discoverFiles(fixturesRoot, ".json");
  assert.ok(files.length > 0, "at least one JSON fixture is required");
  await Promise.all(files.map((filePath) => parseJson(filePath)));
}

export async function checkFixtureShapeStructure(): Promise<void> {
  const files = await discoverFiles(fixturesRoot, ".json");
  await Promise.all(files.map((filePath) => loadShapeFixture(filePath)));
}

export async function checkDigitalContourClosure(): Promise<void> {
  const files = await discoverFiles(fixturesRoot, ".json");
  for (const filePath of files) {
    const fixture = await loadShapeFixture(filePath);
    for (const contour of fixture.contours) {
      const distance = endpointDistance(contour);
      assert.ok(
        distance <= DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM,
        `${path.relative(repositoryRoot, filePath)}:${contour.id} closure distance ${distance} mm exceeds ` +
          `DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM (${DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM} mm)`,
      );
    }
  }
}

export async function checkDirtyOWinding(): Promise<void> {
  const fixture = await loadShapeFixture(dirtyOPath);
  const outerSign = contourWindingSign(contourByRole(fixture, "outer"));
  const holeSign = contourWindingSign(contourByRole(fixture, "hole"));
  assert.notEqual(outerSign, 0, "dirty O outer winding must be non-zero");
  assert.equal(holeSign, outerSign, "dirty O outer and hole must intentionally retain the same winding sign");
}

export async function checkExpectedOWinding(): Promise<void> {
  const fixture = await loadShapeFixture(expectedOPath);
  const outerSign = contourWindingSign(contourByRole(fixture, "outer"));
  const holeSign = contourWindingSign(contourByRole(fixture, "hole"));
  assert.equal(outerSign, 1, "canonical outer winding is counterclockwise/positive in Cartesian y-up coordinates");
  assert.equal(holeSign, -1, "canonical hole winding is clockwise/negative in Cartesian y-up coordinates");
}

export async function checkSvgXmlParsing(): Promise<void> {
  await svgDocuments();
}

export async function checkSvgDeclarations(): Promise<void> {
  for (const { filePath, document } of await svgDocuments()) {
    const root = svgRoot(document, filePath);
    assert.equal(typeof root["@_width"], "string", `${path.basename(filePath)} must declare width`);
    assert.equal(typeof root["@_height"], "string", `${path.basename(filePath)} must declare height`);
    assert.equal(typeof root["@_viewBox"], "string", `${path.basename(filePath)} must declare viewBox`);
  }
}

export async function checkSvgCalibrationGeometry(): Promise<void> {
  for (const { filePath, document } of await svgDocuments()) {
    const calibrationRects = collectNamedElements(document, "rect").filter(
      (candidate) =>
        isRecord(candidate) &&
        Math.abs(Number(candidate["@_width"]) - 50) <= DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM &&
        Math.abs(Number(candidate["@_height"]) - 50) <= DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM &&
        Number(candidate["@_stroke-width"]) === 0.1,
    );
    assert.equal(
      calibrationRects.length,
      1,
      `${path.basename(filePath)} must contain one 50 × 50 mm centerline calibration rectangle`,
    );
  }
}

export async function checkSvgPrintWarnings(): Promise<void> {
  for (const { filePath, xml } of await svgDocuments()) {
    const text = visibleXmlText(xml);
    const label = path.basename(filePath);
    assert.match(text, /PRINT AT 100% \/ ACTUAL SIZE/i, `${label} must require actual-size printing`);
    assert.match(text, /DISABLE FIT-TO-PAGE/i, `${label} must warn against fit-to-page`);
    assert.match(text, /Measure the calibration mark/i, `${label} must require calibration measurement`);
    assert.match(text, /centerlines/i, `${label} must explain centerline measurement`);
    assert.match(text, /sufficiently large paper/i, `${label} must explain the large-paper limitation`);
  }
}

export async function checkSvgUnsupportedExportClaims(): Promise<void> {
  const unsupportedClaim =
    /\b(?:native|supports?|provides?|includes?)\s+(?:A4|US Letter|PDF|tiled(?:-page)? export|page tiling)\b|\b(?:A4|US Letter|PDF|tiled(?:-page)? export)\s+(?:is\s+)?supported\b/i;
  for (const { filePath, xml } of await svgDocuments()) {
    assert.doesNotMatch(
      visibleXmlText(xml),
      unsupportedClaim,
      `${path.basename(filePath)} must not claim native A4, Letter, PDF, or tiled export support`,
    );
  }
}

export const repositoryChecks: ReadonlyArray<readonly [string, () => Promise<void>]> = [
  ["fixtures parse as JSON", checkFixtureJsonParsing],
  ["fixtures follow canonical shape structure", checkFixtureShapeStructure],
  ["fixture contours close within digital tolerance", checkDigitalContourClosure],
  ["dirty O preserves same-sign winding", checkDirtyOWinding],
  ["expected O uses canonical opposite-sign winding", checkExpectedOWinding],
  ["reference SVGs parse as XML", checkSvgXmlParsing],
  ["reference SVGs declare dimensions and viewBox", checkSvgDeclarations],
  ["reference SVGs contain 50 × 50 mm calibration geometry", checkSvgCalibrationGeometry],
  ["reference SVGs retain required print warnings", checkSvgPrintWarnings],
  ["reference SVGs make no unsupported export claims", checkSvgUnsupportedExportClaims],
];
